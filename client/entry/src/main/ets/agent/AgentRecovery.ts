// T29 Agent 循环上限与失败恢复：纯逻辑，无网络/模型依赖。
//
// 落实 T02 状态机边界：每次输入最多 8 次模型/工具步骤；连续 2 次相同且无新增结果的查询终止；
// 结构修复最多 1 次；断网/超时/工具失败均可恢复（保留输入与草案，不在无反馈状态无限重试）。

export const MAX_AGENT_STEPS: number = 8;            // 每次输入最多 8 次模型/工具步骤
export const MAX_STRUCTURE_REPAIRS: number = 1;      // 返回格式不合法时最多修复 1 次
export const MAX_CONSECUTIVE_DUPLICATES: number = 2; // 连续相同查询超过该次数即终止
export const MAX_NETWORK_RETRIES: number = 1;        // 断网/超时的有限重试次数

export type FailureKind = 'network' | 'timeout' | 'model_error' | 'invalid_response' |
  'cancelled' | 'auth_config' | 'version_conflict' | 'storage_failed' | 'storage_recovery' | 'tool_failure';

export type RecoveryAction = 'retry' | 'clarify' | 'manual_entry' | 'stop';

/** 把网关/工具错误码归类为失败类型。取消/后台/上限、授权/配置、版本冲突、存储失败等分别处理，不一律当工具失败。 */
export function classifyFailure(errorCode: string): FailureKind {
  switch (errorCode) {
    case 'TIMEOUT': return 'timeout';
    case 'NETWORK': return 'network';
    case 'MODEL_ERROR': return 'model_error';
    case 'INVALID_RESPONSE': return 'invalid_response';
    case 'CANCELLED':
    case 'BACKGROUND':
    case 'AGENT_LIMIT': return 'cancelled';
    case 'UNAUTHORIZED':
    case 'RATE_LIMITED':
    case 'CONFIG_ERROR': return 'auth_config';
    case 'VERSION_CONFLICT': return 'version_conflict';
    case 'STORAGE_FAILED': return 'storage_failed';
    case 'CORRUPT_DATA':
    case 'RECOVERY_REQUIRED':
    case 'UNSUPPORTED_SCHEMA': return 'storage_recovery';
    default: return 'tool_failure';
  }
}

/** 根据失败类型与已重试次数，决定恢复动作。 */
export function decideRecovery(kind: FailureKind, retries: number): RecoveryAction {
  switch (kind) {
    case 'network':
    case 'timeout':
      // 断网/超时：保留输入与草案，允许有限重试，不无限重试
      return retries < MAX_NETWORK_RETRIES ? 'retry' : 'stop';
    case 'model_error':
      return retries < 1 ? 'retry' : 'stop';
    case 'invalid_response':
      // 结构修复已由循环控制（最多 1 次），修复失败转人工录入
      return 'manual_entry';
    case 'cancelled':
      // 用户取消/后台/达到上限：直接终止，不再发请求
      return 'stop';
    case 'auth_config':
      // 未授权/限流/配置错误：停止并提示，不重试
      return 'stop';
    case 'version_conflict':
      // 版本冲突：重读实际数据与差异，由用户再确认，不直接改 expectedRevision 重试
      return 'clarify';
    case 'storage_failed':
      // 写入未确认：核对实际回执后用原 request 重试（T16 apply 已幂等）
      return 'retry';
    case 'storage_recovery':
      // 文件损坏/需恢复/版本不支持：停止写入并提供恢复说明，不当普通缺字段追问
      return 'stop';
    case 'tool_failure':
      // 其它工具失败：重试一次，仍失败则提示补充信息
      return retries < 1 ? 'retry' : 'clarify';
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
