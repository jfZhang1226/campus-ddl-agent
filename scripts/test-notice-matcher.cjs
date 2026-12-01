/* T20 补充通知匹配与追问主机检查（无真实模型/设备调用）。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const tsPath = process.env.TYPESCRIPT_PATH ||
  'D:/DevEco Studio/tools/hvigor/hvigor/node_modules/typescript';
const ts = require(tsPath);
const ets = path.join(root, 'client/entry/src/main/ets');
const sources = [
  path.join(ets, 'agent/NoticeMatcher.ts'),
  path.join(ets, 'domain/StorageModels.ts'),
  path.join(ets, 'domain/TaskContracts.ts'),
  path.join(ets, 'domain/CommitModels.ts')
];
const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS,
  lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'], skipLibCheck: true, types: [] };
const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(sources, options));
if (diagnostics.length) {
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => '\n'
  }));
  process.exit(1);
}
console.log('PASS strict TypeScript check (NoticeMatcher + domain types)');
const compile = (module, filename) => {
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS }
  }).outputText;
  module._compile(code, filename);
};
require.extensions['.ts'] = compile;
const { matchSupplementNotice, buildUpdateProposal } = require(path.join(ets, 'agent/NoticeMatcher.ts'));

const tests = [];
function test(name, run) { tests.push({ name, run }); }

const task = (id, title, course, version = 1, noticeIds = [], extra = {}) => Object.assign({
  id, title, course, kind: null, deadlinePrecision: 'unknown', deadlineDate: null, dueAt: null,
  timezone: 'Asia/Shanghai', priority: null, status: 'todo', remainingMinutes: null,
  submissionChannel: null, noticeIds, version, createdAt: '2026-11-01T00:00:00+08:00',
  updatedAt: '2026-11-01T00:00:00+08:00'
}, extra);
const notice = (id, rawText = '原文') => ({ id, rawText, sourceLabel: null, publishedAt: null,
  importedAt: '2026-11-01T00:00:00+08:00', timezone: 'Asia/Shanghai', contentHash: 'a'.repeat(64) });
const supplement = (over = {}) => Object.assign({ course: null, title: '', kind: null,
  deadlinePrecision: 'unknown', deadlineDate: null, dueAt: null, submissionChannel: null, materials: [] }, over);

test('课程一致 → unique', () => {
  const m = matchSupplementNotice(supplement({ course: '数据库', title: '阶段考核' }),
    [task('t1', '数据库实验报告', '数据库'), task('t2', '高等数学作业', '高等数学')]);
  assert.equal(m.kind, 'unique');
  assert.equal(m.candidates[0].task.id, 't1');
  assert.deepEqual(m.candidates[0].reasons, ['课程一致']);
});

test('多个课程一致 → ambiguous', () => {
  const m = matchSupplementNotice(supplement({ course: '数据库', title: '实验报告' }),
    [task('t1', '数据库实验报告', '数据库'), task('t2', '数据库课程设计', '数据库')]);
  assert.equal(m.kind, 'ambiguous');
  assert.equal(m.candidates.length, 2);
  assert.ok(m.reason.includes('需要用户选择'));
});

test('无匹配 → none', () => {
  const m = matchSupplementNotice(supplement({ course: '英语', title: '论文' }),
    [task('t1', '数据库实验报告', '数据库')]);
  assert.equal(m.kind, 'none');
  assert.equal(m.candidates.length, 0);
});

test('无课程、标题相近 → unique', () => {
  const m = matchSupplementNotice(supplement({ course: null, title: '数据库实验报告' }),
    [task('t1', '数据库实验报告', '数据库')]);
  assert.equal(m.kind, 'unique');
  assert.ok(m.candidates[0].reasons.includes('标题相近'));
});

test('课程冲突：标题相近但课程不同 → 不当作候选', () => {
  const m = matchSupplementNotice(supplement({ course: '数据库', title: '课程报告' }),
    [task('t1', '课程报告', '英语')]);
  assert.equal(m.kind, 'none');
  assert.equal(m.candidates.length, 0);
});

test('buildUpdateProposal：更新而非新建、追加来源、保留用户确认字段、不带材料', () => {
  const selected = task('t1', '数据库实验报告', '数据库', 3, ['n0'], {
    deadlinePrecision: 'exact', dueAt: '2026-11-20T23:59:00+08:00',
    priority: 'high', remainingMinutes: 60, status: 'in_progress', submissionChannel: '学习通'
  });
  const p = buildUpdateProposal(selected,
    supplement({ course: '数据库', title: '数据库实验报告', deadlinePrecision: 'unknown',
      deadlineDate: null, dueAt: null, submissionChannel: null, materials: [] }),
    notice('n1', '补充：截止提前'), 'session-1', 7);
  assert.ok(p !== null);
  assert.equal(p.sessionId, 'session-1');
  assert.equal(p.expectedRevision, 7);
  assert.equal(p.changes.length, 1);
  const change = p.changes[0];
  assert.equal(change.action, 'update');
  assert.equal(change.taskId, 't1');
  assert.equal(change.expectedVersion, 3);
  assert.equal(change.draft.title, '数据库实验报告');
  // 补充通知没给新截止 → 保留原截止
  assert.equal(change.draft.deadlinePrecision, 'exact');
  assert.equal(change.draft.dueAt, '2026-11-20T23:59:00+08:00');
  // 用户确认字段保留，不被模型臆测
  assert.equal(change.draft.priority, 'high');
  assert.equal(change.draft.remainingMinutes, 60);
  assert.equal(change.draft.status, 'in_progress');
  // 来源追加（去重）
  assert.deepEqual(change.draft.noticeIds, ['n0', 'n1']);
  // 不带材料（update 不追加 checklistCreates）
  assert.deepEqual(change.checklistCreates, []);
  // 只携带新的补充通知
  assert.deepEqual(p.notices.map(n => n.id), ['n1']);
});

test('buildUpdateProposal：update 带新材料 → 返回 null（材料追加走 T22）', () => {
  const selected = task('t1', '数据库实验报告', '数据库', 1, ['n0']);
  const p = buildUpdateProposal(selected,
    supplement({ course: '数据库', title: '数据库实验报告', materials: ['补充材料A'] }),
    notice('n1'), 's', 1);
  assert.equal(p, null);
});

test('buildUpdateProposal：补充通知给了新截止 → 用新截止', () => {
  const selected = task('t1', '数据库实验报告', '数据库', 1, ['n0'],
    { deadlinePrecision: 'date_only', deadlineDate: '2026-11-20' });
  const p = buildUpdateProposal(selected,
    supplement({ course: '数据库', title: '数据库实验报告', deadlinePrecision: 'exact',
      deadlineDate: null, dueAt: '2026-11-22T18:00:00+08:00' }),
    notice('n1'), 's', 1);
  const draft = p.changes[0].draft;
  assert.equal(draft.deadlinePrecision, 'exact');
  assert.equal(draft.dueAt, '2026-11-22T18:00:00+08:00');
  assert.equal(draft.deadlineDate, null);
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
