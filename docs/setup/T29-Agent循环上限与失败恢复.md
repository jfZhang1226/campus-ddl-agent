# B-Agent 循环上限与失败恢复

> 角色：B（模型与Agent）｜任务：T29 Agent 循环上限与失败恢复
> 依据：总纲 14.1 的 T29、第 12 节；T02 状态机边界与风险清单
> 评审人：A、C｜分支：`feat/b-t29-recovery`
> 状态：主机自测通过；真实模型/设备接入待联调，未伪造为已验证

## 1. 完成内容

- 新增 `client/entry/src/main/ets/agent/AgentRecovery.ts`：循环上限常量、失败归类、恢复决策、单次运行预算。
- 新增 `scripts/test-agent-recovery.cjs`：严格 TS 检查 + 5 项逻辑检查全部通过。

## 2. 规则

常量：`MAX_AGENT_STEPS=8`、`MAX_STRUCTURE_REPAIRS=1`、`MAX_CONSECUTIVE_DUPLICATES=2`、`MAX_NETWORK_RETRIES=1`。

- `classifyFailure(errorCode)`：细分为 `network/timeout/model_error/invalid_response/cancelled/auth_config/version_conflict/storage_failed/storage_recovery/tool_failure`。取消/后台/上限→cancelled；未授权/限流/配置错→auth_config；版本冲突→version_conflict；写入未确认→storage_failed；损坏/需恢复/版本不支持→storage_recovery。
- `decideRecovery(kind, retries)`：取消/后台/上限→直接停；授权/配置→停并提示；版本冲突→重读差异后用户再确认（不直接改 expectedRevision 重试）；写入未确认→核对回执后用原 request 重试；存储恢复→停并提示；断网/超时→有限重试后停；工具失败→重试一次后转追问；模型错误→重试一次后停；非法回包→人工录入。
- `RunBudget`：记录步骤/修复/连续重复查询，超过上限返回 true。

## 3. 边界（不是本 PR 做的）

- 真实循环接入：T17 的 AgentLoop 与 D 的任务对话已含步数上限与结构修复；本模块是统一的上限与恢复决策契约，供循环调用。
- 断网/超时的真实重试 UI：客户端（A）负责，本模块只给决策。

## 4. 主机自测

`node scripts/test-agent-recovery.cjs`：5 项（归类、断网/超时有限重试、工具失败/模型错误/非法回包决策、取消/后台/上限/授权/配置/版本冲突/存储失败/存储恢复决策、步数/修复/重复预算）。

## 5. 待 A/C 对齐（已同步到 PR）

1. 【A】断网/超时重试与「人工录入」入口的 UI 呈现。
2. 【C】确认错误码（`TIMEOUT/NETWORK/MODEL_ERROR/INVALID_RESPONSE` 及工具错误码）与网关/存储实际返回一致。
