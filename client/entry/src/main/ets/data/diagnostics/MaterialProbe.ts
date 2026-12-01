import { FilePort } from '../../adapters/storage/FilePort';
import { CommitProposal, CommitReceipt, ConfirmedCommitRequest } from '../../domain/CommitModels';
import { TaskDraft } from '../../domain/TaskContracts';
import { BusinessSnapshot } from '../../domain/StorageModels';
import { CommitServices } from '../CommitServices';
import { LocalStore } from '../LocalStore';
import { TaskRepository } from '../TaskRepository';
import { StorageCoordinator } from '../storage/StorageCoordinator';
import { StorageFailure, StorageResult } from '../storage/StorageTypes';
import { sha256Hex } from '../storage/Sha256';
import { MissingPathPort } from './FailureProbe';

const REPORT: string = 'material-probe.json';
export class MaterialProbeReport {
  phase: string = 'pending';
  taskId: string = '';
  materialIds: string[] = [];
  proposalId: string = '';
  revision: number = 0;
  request: ConfirmedCommitRequest | null = null;
  primaryBefore: string = '';
  receipt: CommitReceipt | null = null;
  checks: string[] = [];
}
function check(ok: boolean, text: string): void {
  if (!ok) throw new StorageFailure('CHECK_FAILED', text);
}
function value<T>(result: StorageResult<T>): T {
  if (!result.success || result.data === null) throw new StorageFailure(result.errorCode || 'CHECK_FAILED', result.message);
  return result.data;
}
function owner(files: FilePort): LocalStore { return new LocalStore(new StorageCoordinator(files)); }
function assertState(snapshot: BusinessSnapshot, report: MaterialProbeReport): void {
  const applied: boolean = report.phase === 'applied';
  const conflicted: boolean = report.phase === 'conflict';
  const task = snapshot.tasks.find(item => item.id === report.taskId);
  const items = snapshot.checklistItems;
  const proposal = snapshot.proposals.find(item => (item as CommitProposal).id === report.proposalId) as CommitProposal;
  check(snapshot.tasks.length === 1 && snapshot.notices.length === 1 && items.length === 2 &&
    snapshot.operations.length === (applied ? 2 : 1) && snapshot.revision === report.revision &&
    task !== undefined && task.version === (applied || conflicted ? 2 : 1) && task.status === (applied ? 'ready' : 'todo') &&
    JSON.stringify(items.map(item => item.id)) === JSON.stringify(report.materialIds) &&
    items.every(item => item.taskId === report.taskId && item.state === (applied ? 'prepared' : 'pending') &&
      item.confirmedAt === (applied ? report.receipt?.confirmedAt : null)) &&
    items[0].sourceNoticeId === snapshot.notices[0].id && items[1].sourceNoticeId === null &&
    proposal.state === (applied ? 'applied' : 'pending'), '合成任务、材料、来源或回执不一致。');
}
/** Caller supplies a fresh isolated namespace. Never pass the formal application store. */
export async function stageMaterialProbe(files: FilePort): Promise<MaterialProbeReport> {
  const store = owner(files), commits = new CommitServices(store);
  check(value(await store.read()).revision === 0, '必须使用全新合成人工目录。');
  const raw = 'T22 synthetic notice: report and appendix';
  const draft = new TaskDraft(); draft.title = 'T22 合成材料任务'; draft.noticeIds = ['notice-t22-synthetic'];
  const seed = value(await commits.proposals.stage({ sessionId: 't22-synthetic', expectedRevision: 0,
    notices: [{ id: draft.noticeIds[0], rawText: raw, sourceLabel: 'T22 合成来源', publishedAt: null,
      importedAt: new Date().toISOString(), timezone: 'Asia/Shanghai', contentHash: sha256Hex(raw) }],
    changes: [{ action: 'create', taskId: null, expectedVersion: null, draft: draft,
      checklistCreates: [{ label: '合成报告', sourceNoticeId: draft.noticeIds[0] }, { label: '合成人工附件', sourceNoticeId: null }] }] }));
  const created = value(await commits.confirmation.apply(value(await commits.confirmation.confirm(seed.id, seed.expectedRevision))));
  const task = created.tasks[0]; draft.status = 'ready';
  const proposal = value(await commits.proposals.stage({ sessionId: 't22-synthetic', expectedRevision: created.committedRevision,
    notices: [], changes: [{ action: 'update', taskId: task.id, expectedVersion: task.version, draft: draft,
      checklistCreates: [], checklistUpdates: (created.checklistItems || []).map(item => ({ itemId: item.id, state: 'prepared' })) }] }));
  const report = new MaterialProbeReport(); report.taskId = task.id;
  report.materialIds = (created.checklistItems || []).map(item => item.id); report.proposalId = proposal.id;
  report.revision = proposal.expectedRevision; report.primaryBefore = await files.readText('task-store.json');
  assertState(value(await store.read()), report);
  report.checks.push('v3材料方案已暂存，正式任务todo/v1、两材料pending，来源绑定保持');
  await files.writeText(REPORT, JSON.stringify(report)); return report;
}
/** Explicit screen action: grant then force a real missing-source rename failure, with no automatic retry. */
export async function failMaterialProbe(files: FilePort): Promise<MaterialProbeReport> {
  const report = JSON.parse(await files.readText(REPORT)) as MaterialProbeReport;
  check(report.phase === 'pending', '请先建立新的合成材料方案。');
  const port = new MissingPathPort(files), store = owner(port), commits = new CommitServices(store);
  report.request = value(await commits.confirmation.confirm(report.proposalId, report.revision));
  port.arm('replace', 'task-store.json');
  const failed = await commits.confirmation.apply(report.request);
  check(port.triggered && !failed.success && failed.errorCode === 'STORAGE_FAILED' && failed.data === null &&
    await files.readText('task-store.json') === report.primaryBefore, '未取得保持主文件的真实替换失败。');
  report.phase = 'failed'; assertState(value(await store.read()), report);
  report.checks.push('真实缺失源替换失败，未报成功，任务/材料/历史与主文件保持');
  await files.writeText(REPORT, JSON.stringify(report)); return report;
}
/** A fresh owner has no grant. Only this new explicit screen confirmation may retry the original operation. */
export async function retryMaterialProbe(files: FilePort): Promise<MaterialProbeReport> {
  const report = JSON.parse(await files.readText(REPORT)) as MaterialProbeReport;
  check(report.phase === 'failed' && report.request !== null, '请先完成合成写失败验证。');
  const store = owner(files), commits = new CommitServices(store);
  const unauthorized = await commits.confirmation.apply(report.request as ConfirmedCommitRequest);
  check(unauthorized.errorCode === 'CONFIRMATION_REQUIRED' && await files.readText('task-store.json') === report.primaryBefore,
    '重建服务自动恢复了未提交授权。');
  const request = value(await commits.confirmation.confirm(report.proposalId, report.revision));
  check(request.operationId === report.request?.operationId, '重新确认未复用原操作标识。');
  report.receipt = value(await commits.confirmation.apply(request)); report.phase = 'applied';
  report.revision = report.receipt.committedRevision; assertState(value(await store.read()), report);
  report.checks.push('新实例先拒无授权，明确重新确认后原operationId只提交一次，材料prepared、任务ready/v2');
  await files.writeText(REPORT, JSON.stringify(report)); return report;
}
export async function readMaterialProbe(files: FilePort): Promise<MaterialProbeReport> {
  const report = JSON.parse(await files.readText(REPORT)) as MaterialProbeReport;
  const store = owner(files), commits = new CommitServices(store);
  const before = await files.readText('task-store.json'); assertState(value(await store.read()), report);
  if (report.phase === 'applied') {
    const receipt = value(await commits.confirmation.apply(report.request as ConfirmedCommitRequest));
    check(JSON.stringify(receipt) === JSON.stringify(report.receipt), '重启重放未返回原回执。');
  }
  check(before === await files.readText('task-store.json'), '只读恢复改变业务文件。');
  report.checks.push('冷读不执行待确认或失败方案，已应用原请求仅回放回执，主文件保持');
  return report;
}

/** Only synthetic data: a real independent T14 update must invalidate the earlier v3 confirmation. */
export async function conflictMaterialProbe(files: FilePort): Promise<MaterialProbeReport> {
  const report = JSON.parse(await files.readText(REPORT)) as MaterialProbeReport;
  check(report.phase === 'pending', '请先建立新的合成材料方案。');
  const store = owner(files), commits = new CommitServices(store), tasks = new TaskRepository(store);
  const request = value(await commits.confirmation.confirm(report.proposalId, report.revision));
  const detail = value(await tasks.get(report.taskId)), draft = new TaskDraft();
  draft.title = detail.task.title + '（独立合成修改）'; draft.noticeIds = detail.task.noticeIds.slice();
  const changed = value(await tasks.update(report.taskId, draft, detail.revision, detail.task.version));
  const before = await files.readText('task-store.json');
  const conflict = await commits.confirmation.apply(request);
  check(!conflict.success && conflict.errorCode === 'VERSION_CONFLICT' && conflict.data === null &&
    await files.readText('task-store.json') === before, '旧确认未阻断独立版本变化。');
  report.phase = 'conflict'; report.revision = changed.revision;
  assertState(value(await store.read()), report);
  report.checks.push('真实独立更新推进版本，旧确认VERSION_CONFLICT且文件保持，材料仍pending');
  await files.writeText(REPORT, JSON.stringify(report)); return report;
}
