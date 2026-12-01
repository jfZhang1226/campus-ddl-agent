// T26 进度反馈与重排流程：纯逻辑，无网络/模型依赖。
//
// 用户反馈进度变化（如「今晚没做完」）时：追问缺项 → 生成重排方案（前后差异 + 理由）→
// 确认后更新安排。约束：正式 DDL 不变；已完成/锁定时间块保留；只替换未完成且未锁定的块。
// 确定性排程算法（T25）与可用时间数据结构（T24）为 C 的任务，本模块定义流程与约束，不实现排程算法。

import { Task } from '../domain/StorageModels';

/** 计划时间块（草案结构，待与 C 的 T24/T25 对齐后细化）。 */
export interface PlanBlock {
  id: string;
  taskId: string;
  start: string;
  end: string;
  locked: boolean;    // 锁定块（用户手动锁定）
  completed: boolean; // 已完成块
}

/** 进度反馈的输入：用户说「哪些任务没做完、还剩多少、有没有可用时间」。 */
export interface ProgressReportInput {
  affectedTaskIds: string[];
  remainingMinutes: number | null;
  availabilityProvided: boolean;
}

/** 缺项追问：返回需要用户补充的项。 */
export function identifyMissingInfo(report: ProgressReportInput): string[] {
  const missing: string[] = [];
  if (report.affectedTaskIds.length === 0) missing.push('哪些任务受影响');
  if (report.remainingMinutes === null) missing.push('剩余工时');
  if (!report.availabilityProvided) missing.push('未来可用时间');
  return missing;
}

/** 重排方案：调整前后 + 简短理由，允许用户修改后再确认。 */
export interface RescheduleProposal {
  before: PlanBlock[];
  after: PlanBlock[];
  reasons: string[];
}

function findBlock(plan: PlanBlock[], id: string): PlanBlock | undefined {
  return plan.find((block: PlanBlock) => block.id === id);
}

/** UTC 与 Etc/UTC 等价；其它时区原样。 */
function tzKey(tz: string): string {
  return tz === 'Etc/UTC' ? 'UTC' : tz;
}

/**
 * 校验重排方案是否满足 T26 的硬约束，返回违规项（空数组=通过）。
 * 1) 正式 DDL 不变（含时区）；2) 已完成/锁定块的标志与时间均保留；3) 只替换未完成且未锁定的块。
 */
export function validateRescheduleConstraints(beforeTasks: Task[], afterTasks: Task[],
  beforePlan: PlanBlock[], afterPlan: PlanBlock[]): string[] {
  const errors: string[] = [];
  // 1) 正式 DDL 不变：截止字段与时区不得被重排改写
  for (const before of beforeTasks) {
    const after: Task | undefined = afterTasks.find((task: Task) => task.id === before.id);
    if (after === undefined) {
      errors.push('任务 ' + before.id + ' 在重排后缺失');
      continue;
    }
    if (after.deadlinePrecision !== before.deadlinePrecision ||
      after.deadlineDate !== before.deadlineDate || after.dueAt !== before.dueAt ||
      tzKey(after.timezone) !== tzKey(before.timezone)) {
      errors.push('任务 ' + before.id + ' 的正式 DDL 被改动');
    }
  }
  // 2) 已完成/锁定块保留：时间、任务归属、以及 locked/completed 标志都必须不变
  for (const block of beforePlan) {
    if (block.locked || block.completed) {
      const after: PlanBlock | undefined = findBlock(afterPlan, block.id);
      if (after === undefined || after.start !== block.start || after.end !== block.end ||
        after.taskId !== block.taskId || after.locked !== block.locked || after.completed !== block.completed) {
        errors.push('已完成/锁定块 ' + block.id + ' 被改动');
      }
    }
  }
  // 3) 被移除的块必须是未完成且未锁定
  for (const block of beforePlan) {
    if (findBlock(afterPlan, block.id) === undefined && (block.locked || block.completed)) {
      errors.push('移除的块 ' + block.id + ' 是已完成/锁定块');
    }
  }
  return errors;
}
