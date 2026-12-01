// T20 补充通知匹配与追问：纯逻辑，无网络/模型依赖。
//
// 把一条「补充通知」匹配到已有任务：按课程/标题打分，判定候选是唯一/歧义/无候选；
// 明确目标后生成「更新原任务」的变更草案（追加来源与新材料，保留用户确认字段），
// 避免因补充通知无故创建第二条重复任务。正式写入仍走 T16 确认，不在本模块。

import { Notice, Task } from '../domain/StorageModels';
import { TaskDraft } from '../domain/TaskContracts';
import { ChecklistCreateDraft, ProposalDraft, TaskChangeDraft } from '../domain/CommitModels';

/** 补充通知的已提取字段（来自 T12 提取 / T13 导入器准备）。 */
export interface SupplementNoticeInput {
  course: string | null;
  title: string;
  kind: string | null;
  deadlinePrecision: string;
  deadlineDate: string | null;
  dueAt: string | null;
  submissionChannel: string | null;
  materials: string[];
}

export interface MatchCandidate {
  task: Task;
  score: number;
  reasons: string[];
}

export type MatchKind = 'none' | 'unique' | 'ambiguous';

export interface NoticeMatch {
  kind: MatchKind;
  candidates: MatchCandidate[];
  reason: string;
}

function text(value: string | null): string {
  return value === null ? '' : value.trim();
}

function optionalText(value: string | null): string | null {
  return value === null ? null : (value.trim().length > 0 ? value.trim() : null);
}

/** 标题「同一件事」的粗略判断：去掉常见动词后互为子串。 */
function titleOverlap(a: string, b: string): boolean {
  const na = a.replace(/提交|交|完成|上传|截止|请/g, '').trim();
  const nb = b.replace(/提交|交|完成|上传|截止|请/g, '').trim();
  if (na.length === 0 || nb.length === 0) return false;
  return na.includes(nb) || nb.includes(na);
}

export function matchSupplementNotice(notice: SupplementNoticeInput, tasks: Task[]): NoticeMatch {
  const candidates: MatchCandidate[] = [];
  const course: string = text(notice.course);
  const title: string = text(notice.title);
  for (const task of tasks) {
    const reasons: string[] = [];
    let score: number = 0;
    const taskCourse: string = text(task.course);
    const titleHit: boolean = title.length > 0 && titleOverlap(title, text(task.title));
    if (course.length > 0) {
      // 通知有课程：只匹配课程一致的；课程不同即冲突，不当作候选（标题相近也不能直接更新）
      if (taskCourse === course) {
        score += 3;
        reasons.push('课程一致');
        if (titleHit) {
          score += 2;
          reasons.push('标题相近');
        }
      }
    } else if (titleHit) {
      // 通知无课程：靠标题相近判断
      score += 2;
      reasons.push('标题相近');
    }
    if (score > 0) candidates.push({ task, score, reasons });
  }
  candidates.sort((a, b) => b.score - a.score);
  const kind: MatchKind = candidates.length === 0 ? 'none' : candidates.length === 1 ? 'unique' : 'ambiguous';
  const reason: string = kind === 'none' ? '未找到匹配的已有任务' :
    kind === 'unique' ? '匹配到唯一任务：' + candidates[0].task.title :
      '匹配到多个候选，需要用户选择：' + candidates.map((c: MatchCandidate) => c.task.title).join('、');
  return { kind, candidates, reason };
}

function dedupe(ids: string[]): string[] {
  return ids.filter((id: string, index: number) => ids.indexOf(id) === index);
}

function mergedDeadline(selected: Task, notice: SupplementNoticeInput): { precision: string, date: string | null, due: string | null } {
  if (notice.deadlinePrecision === 'exact') return { precision: 'exact', date: null, due: notice.dueAt };
  if (notice.deadlinePrecision === 'date_only') return { precision: 'date_only', date: notice.deadlineDate, due: null };
  return { precision: selected.deadlinePrecision, date: selected.deadlineDate, due: selected.dueAt };
}

/** 生成「更新原任务」的变更草案：追加来源、保留优先级/工时/状态等用户确认字段。
 * 补充通知带新材料时返回 null：update 追加材料是 T22，当前 T16 只允许「新建任务」携带 checklistCreates。 */
export function buildUpdateProposal(selected: Task, notice: SupplementNoticeInput, newNotice: Notice,
  sessionId: string, expectedRevision: number): ProposalDraft | null {
  if (notice.materials.length > 0) {
    return null;
  }
  const draft: TaskDraft = new TaskDraft();
  draft.title = text(notice.title).length > 0 ? text(notice.title) : selected.title;
  draft.course = notice.course !== null ? optionalText(notice.course) : selected.course;
  draft.kind = notice.kind !== null ? notice.kind : selected.kind;
  const deadline: { precision: string, date: string | null, due: string | null } = mergedDeadline(selected, notice);
  draft.deadlinePrecision = deadline.precision;
  draft.deadlineDate = deadline.date;
  draft.dueAt = deadline.due;
  draft.timezone = selected.timezone;
  draft.priority = selected.priority;
  draft.status = selected.status;
  draft.remainingMinutes = selected.remainingMinutes;
  draft.submissionChannel = notice.submissionChannel !== null ? optionalText(notice.submissionChannel) : selected.submissionChannel;
  draft.noticeIds = dedupe(selected.noticeIds.concat([newNotice.id]));

  const change: TaskChangeDraft = new TaskChangeDraft();
  change.action = 'update';
  change.taskId = selected.id;
  change.expectedVersion = selected.version;
  change.draft = draft;
  change.checklistCreates = [];

  const proposal: ProposalDraft = new ProposalDraft();
  proposal.sessionId = sessionId;
  proposal.expectedRevision = expectedRevision;
  proposal.notices = [newNotice];
  proposal.changes = [change];
  return proposal;
}
