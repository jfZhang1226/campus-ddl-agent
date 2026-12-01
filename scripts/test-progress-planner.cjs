/* T26 进度反馈与重排流程主机检查（无真实模型/设备调用）。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const tsPath = process.env.TYPESCRIPT_PATH ||
  'D:/DevEco Studio/tools/hvigor/hvigor/node_modules/typescript';
const ts = require(tsPath);
const ets = path.join(root, 'client/entry/src/main/ets');
const sources = [path.join(ets, 'agent/ProgressPlanner.ts'), path.join(ets, 'domain/StorageModels.ts')];
const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS,
  lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], skipLibCheck: true, types: [] };
const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(sources, options));
if (diagnostics.length) {
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => '\n'
  }));
  process.exit(1);
}
console.log('PASS strict TypeScript check (ProgressPlanner + Task type)');
const compile = (module, filename) => {
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS }
  }).outputText;
  module._compile(code, filename);
};
require.extensions['.ts'] = compile;
const { identifyMissingInfo, validateRescheduleConstraints } = require(path.join(ets, 'agent/ProgressPlanner.ts'));

const tests = [];
function test(name, run) { tests.push({ name, run }); }

const task = (id, extra = {}) => Object.assign({ id, title: id, course: null, kind: null,
  deadlinePrecision: 'exact', deadlineDate: null, dueAt: '2026-11-20T23:59:00+08:00', timezone: 'Asia/Shanghai',
  priority: null, status: 'todo', remainingMinutes: null, submissionChannel: null, noticeIds: [], version: 1,
  createdAt: '2026-11-01T00:00:00+08:00', updatedAt: '2026-11-01T00:00:00+08:00' }, extra);
const block = (id, taskId, extra = {}) => Object.assign({ id, taskId, start: '2026-11-10T09:00:00+08:00',
  end: '2026-11-10T11:00:00+08:00', locked: false, completed: false }, extra);

test('缺项追问：全部缺', () => {
  const m = identifyMissingInfo({ affectedTaskIds: [], remainingMinutes: null, availabilityProvided: false });
  assert.deepEqual(m, ['哪些任务受影响', '剩余工时', '未来可用时间']);
});

test('缺项追问：信息齐全则空', () => {
  const m = identifyMissingInfo({ affectedTaskIds: ['t1'], remainingMinutes: 60, availabilityProvided: true });
  assert.deepEqual(m, []);
});

test('约束校验：合规重排通过', () => {
  const beforePlan = [block('b1', 't1', { locked: true }), block('b2', 't1', { completed: true }), block('b3', 't1')];
  const afterPlan = [block('b1', 't1', { locked: true }), block('b2', 't1', { completed: true }),
    block('b3', 't1', { start: '2026-11-11T09:00:00+08:00', end: '2026-11-11T11:00:00+08:00' })];
  const errs = validateRescheduleConstraints([task('t1')], [task('t1')], beforePlan, afterPlan);
  assert.deepEqual(errs, []);
});

test('约束校验：正式 DDL 被改 → 违规', () => {
  const errs = validateRescheduleConstraints([task('t1', { dueAt: '2026-11-20T23:59:00+08:00' })],
    [task('t1', { dueAt: '2026-11-25T23:59:00+08:00' })], [], []);
  assert.ok(errs.some(e => e.includes('正式 DDL 被改动')));
});

test('约束校验：锁定块被改 → 违规', () => {
  const beforePlan = [block('b1', 't1', { locked: true })];
  const afterPlan = [block('b1', 't1', { locked: true, start: '2026-11-12T09:00:00+08:00' })];
  const errs = validateRescheduleConstraints([task('t1')], [task('t1')], beforePlan, afterPlan);
  assert.ok(errs.some(e => e.includes('已完成/锁定块')));
});

test('约束校验：移除已完成块 → 违规', () => {
  const beforePlan = [block('b1', 't1', { completed: true })];
  const errs = validateRescheduleConstraints([task('t1')], [task('t1')], beforePlan, []);
  assert.ok(errs.some(e => e.includes('移除的块')));
});

test('约束校验：锁定/完成标志被清除 → 违规', () => {
  const lockedCleared = validateRescheduleConstraints([task('t1')], [task('t1')],
    [block('b1', 't1', { locked: true })], [block('b1', 't1', { locked: false })]);
  assert.ok(lockedCleared.some(e => e.includes('已完成/锁定块')));
  const completedCleared = validateRescheduleConstraints([task('t1')], [task('t1')],
    [block('b1', 't1', { completed: true })], [block('b1', 't1', { completed: false })]);
  assert.ok(completedCleared.some(e => e.includes('已完成/锁定块')));
});

test('约束校验：时区被改 → 违规；UTC/Etc/UTC 等价 → 通过', () => {
  const tzChanged = validateRescheduleConstraints([task('t1', { timezone: 'Asia/Shanghai' })],
    [task('t1', { timezone: 'UTC' })], [], []);
  assert.ok(tzChanged.some(e => e.includes('正式 DDL 被改动')));
  const tzEquivalent = validateRescheduleConstraints([task('t1', { timezone: 'UTC' })],
    [task('t1', { timezone: 'Etc/UTC' })], [], []);
  assert.deepEqual(tzEquivalent, []);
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
