/* T29 Agent 循环上限与失败恢复主机检查（无真实模型/设备调用）。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const tsPath = process.env.TYPESCRIPT_PATH ||
  'D:/DevEco Studio/tools/hvigor/hvigor/node_modules/typescript';
const ts = require(tsPath);
const ets = path.join(root, 'client/entry/src/main/ets');
const sources = [path.join(ets, 'agent/AgentRecovery.ts')];
const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS,
  lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], skipLibCheck: true, types: [] };
const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(sources, options));
if (diagnostics.length) {
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => '\n'
  }));
  process.exit(1);
}
console.log('PASS strict TypeScript check (AgentRecovery)');
const compile = (module, filename) => {
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS }
  }).outputText;
  module._compile(code, filename);
};
require.extensions['.ts'] = compile;
const { classifyFailure, decideRecovery, RunBudget, MAX_AGENT_STEPS, MAX_STRUCTURE_REPAIRS, MAX_CONSECUTIVE_DUPLICATES, MAX_NETWORK_RETRIES } = require(path.join(ets, 'agent/AgentRecovery.ts'));

const tests = [];
function test(name, run) { tests.push({ name, run }); }

test('classifyFailure 归类', () => {
  assert.equal(classifyFailure('TIMEOUT'), 'timeout');
  assert.equal(classifyFailure('NETWORK'), 'network');
  assert.equal(classifyFailure('MODEL_ERROR'), 'model_error');
  assert.equal(classifyFailure('INVALID_RESPONSE'), 'invalid_response');
  assert.equal(classifyFailure('CANCELLED'), 'cancelled');
  assert.equal(classifyFailure('BACKGROUND'), 'cancelled');
  assert.equal(classifyFailure('AGENT_LIMIT'), 'cancelled');
  assert.equal(classifyFailure('UNAUTHORIZED'), 'auth_config');
  assert.equal(classifyFailure('CONFIG_ERROR'), 'auth_config');
  assert.equal(classifyFailure('VERSION_CONFLICT'), 'version_conflict');
  assert.equal(classifyFailure('STORAGE_FAILED'), 'storage_failed');
  assert.equal(classifyFailure('CORRUPT_DATA'), 'storage_recovery');
  assert.equal(classifyFailure('RECOVERY_REQUIRED'), 'storage_recovery');
  assert.equal(classifyFailure('UNSUPPORTED_SCHEMA'), 'storage_recovery');
  assert.equal(classifyFailure('NOT_FOUND'), 'tool_failure');
});

test('断网/超时：有限重试，不无限重试', () => {
  assert.equal(decideRecovery('network', 0), 'retry');
  assert.equal(decideRecovery('network', MAX_NETWORK_RETRIES), 'stop');
  assert.equal(decideRecovery('timeout', 0), 'retry');
  assert.equal(decideRecovery('timeout', MAX_NETWORK_RETRIES), 'stop');
});

test('工具失败：重试一次后转追问；模型错误：重试一次后停；非法回包转人工', () => {
  assert.equal(decideRecovery('tool_failure', 0), 'retry');
  assert.equal(decideRecovery('tool_failure', 1), 'clarify');
  assert.equal(decideRecovery('model_error', 0), 'retry');
  assert.equal(decideRecovery('model_error', 1), 'stop');
  assert.equal(decideRecovery('invalid_response', 0), 'manual_entry');
});

test('取消/后台/上限 → 直接停；授权/配置 → 停；版本冲突 → 追问；存储失败 → 重试；存储恢复 → 停', () => {
  assert.equal(decideRecovery('cancelled', 0), 'stop');
  assert.equal(decideRecovery('auth_config', 0), 'stop');
  assert.equal(decideRecovery('version_conflict', 0), 'clarify');
  assert.equal(decideRecovery('storage_failed', 0), 'retry');
  assert.equal(decideRecovery('storage_recovery', 0), 'stop');
});

test('RunBudget：步数/修复/重复查询上限', () => {
  const b = new RunBudget();
  let hit = false;
  for (let i = 0; i < MAX_AGENT_STEPS; i++) hit = b.step();
  assert.equal(hit, false);
  assert.equal(b.step(), true); // 第 9 步超限
  const r = new RunBudget();
  assert.equal(r.repair(), false);
  assert.equal(r.repair(), true); // 第 2 次修复超限
  const d = new RunBudget();
  assert.equal(d.duplicate(), false);
  assert.equal(d.duplicate(), true); // 连续 2 次重复触发终止
  d.resetDuplicates();
  assert.equal(d.duplicate(), false);
});

(async () => {
  let passed = 0;
  for (const t of tests) {
    await t.run();
    passed++;
    console.log('[PASS]', t.name);
  }
  console.log(`\n共 ${tests.length} 项，通过 ${passed}，失败 ${tests.length - passed}`);
  if (passed !== tests.length) process.exit(1);
})();
