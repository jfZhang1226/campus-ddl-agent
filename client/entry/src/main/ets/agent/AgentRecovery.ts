// T29 Agent 循环上限与失败恢复：纯逻辑，无网络/模型依赖。
//
// 落实 T02 状态机边界：每次输入最多 8 次模型/工具步骤；连续 2 次相同且无新增结果的查询终止；
// 结构修复最多 1 次；断网/超时/工具失败均可恢复（保留输入与草案，不在无反馈状态无限重试）。

export const MAX_AGENT_STEPS: number = 8;            // 每次输入最多 8 次模型/工具步骤
export const MAX_STRUCTURE_REPAIRS: number = 1;      // 返回格式不合法时最多修复 1 次
export const MAX_CONSECUTIVE_DUPLICATES: number = 2; // 连续相同查询超过该次数即终止
export const MAX_NETWORK_RETRIES: number = 1;        // 断网/超时的有限重试次数

export type FailureKind = 'network' | 'timeout' | 'tool_failure' | 'model_error' | 'invalid_response';

export type RecoveryAction = 'retry' | 'clarify' | 'manual_entry' | 'stop';

/** 把网关/工具错误码归类为失败类型。 */
export function classifyFailure(errorCode: string): FailureKind {
  if (errorCode === 'TIMEOUT') return 'timeout';
  if (errorCode === 'NETWORK') return 'network';
  if (errorCode === 'MODEL_ERROR') return 'model_error';
  if (errorCode === 'INVALID_RESPONSE') return 'invalid_response';
  return 'tool_failure'; // NOT_FOUND / VERSION_CONFLICT / STORAGE_FAILED / ... 都算工具失败
}

/** 根据失败类型与已重试次数，决定恢复动作。 */
export function decideRecovery(kind: FailureKind, retries: number): RecoveryAction {
  switch (kind) {
    case 'network':
    case 'timeout':
      // 断网/超时：保留输入与草案，允许有限重试，不无限重试
      return retries < MAX_NETWORK_RETRIES ? 'retry' : 'stop';
    case 'tool_failure':
      // 工具失败：重试一次，仍失败则提示补充信息
      return retries < 1 ? 'retry' : 'clarify';
    case 'model_error':
      return retries < 1 ? 'retry' : 'stop';
    case 'invalid_response':
      // 结构修复已由循环控制（最多 1 次），修复失败转人工录入
      return 'manual_entry';
  }
}

/** 单次输入运行的预算：记录步骤、修复与连续重复查询，超过上限返回 true。 */
export class RunBudget {
  steps: number = 0;
  repairs: number = 0;
  consecutiveDuplicates: number = 0;

  step(): boolean {
    this.steps++;
    return this.steps > MAX_AGENT_STEPS;
  }

  repair(): boolean {
    this.repairs++;
    return this.repairs > MAX_STRUCTURE_REPAIRS;
  }

  duplicate(): boolean {
    this.consecutiveDuplicates++;
    return this.consecutiveDuplicates >= MAX_CONSECUTIVE_DUPLICATES;
  }

  resetDuplicates(): void {
    this.consecutiveDuplicates = 0;
  }
}
