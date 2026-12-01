# 项目文档索引

当前鸿蒙用户版：[使用说明与本轮验证](setup/USER_APP_GUIDE.md)（2026-11-25）。

老师演示优先：[课事清操作单与模型连接恢复](setup/DEMO_APP_GUIDE.md)（2026-11-18，鸿蒙同包演示版）。

本目录存放当前使用的项目文档。项目范围、任务编号与验收以总纲为准，分工和数据说明按总纲细化。此前按周安排的历史文档未纳入本次现行文档整理。

## 现行项目依据

| 文档 | 用途 |
|---|---|
| [命题要求](创新实践_开放式命题_基于鸿蒙arkui-x的跨端ai_agent应用.md) | 课程跨端交付、Agent、模型、语音与本地历史基线 |
| [项目设计与开发总纲](校园通知与DDL管理Agent_项目设计与开发总纲.md) | 当前主设计，包含 T01～T45、架构、功能与验收 |
| [四人分工与交付清单](校园通知与DDL管理Agent_四人分工与交付清单.md) | 按 A、B、C、D 查看具体工作、交付物和协作对象 |
| [GitHub 四人协作方案](校园通知与DDL管理Agent_GitHub四人协作方案.md) | 仓库、任务分支、PR、评审和同步步骤 |

## A 的 T01 环境与工程准备

| 交付 | 内容 | 状态 |
|---|---|---|
| [环境与工程笔记](setup/A-环境与工程笔记.md) | 首轮工具、设备核查、共享目录草图与创建步骤 | 保留首轮快照，最新状态见安装复核 |
| [环境安装与复核](setup/T01-环境安装与复核.md) | Studio 26 配套候选、ArkUI-X/Android/JDK 安装、OHPM 原因与检查结果 | 四个目标环境项识别通过；两端模板构建与真机结果见 T06 最新记录 |

本机绝对路径保留在仓库外。记录的已安装版本不代表两端兼容组合通过；其他成员设备条件仍待汇总。

## A 的 T06 共享工程

| 交付 | 内容 | 状态 |
|---|---|---|
| [共享客户端](../client/README.md) | ArkUI-X 共享 ArkTS、Android 宿主与模板配置 | T06 为模板历史；当前入口为已合入 main 的 T10，并保留 T08 存储诊断 |
| [双端验证记录](setup/T06-共享工程与双端验证.md) | 实际版本、构建、证据与验收清单 | 双端模板验证与 C 复查通过，PR #4 已合入 main |
| [鸿蒙构建](build-harmony.md) / [Android 构建](build-android.md) | 构建、签名、安装及设备要求 | 已记录实际通过的构建、设备登记、签名和运行步骤 |
| [鸿蒙真机交接](setup/T06-鸿蒙真机交接.md) / [回传模板](setup/templates/T06-鸿蒙验证回传模板.md) | 给其他设备持有者的独立复核步骤 | 保留历史交接；本机已于 2026-10-26 补齐 Pura 70 真实验证，其他设备仍需独立核对 |

T06 已于 2026-10-27 通过 [PR #4](https://github.com/jfZhang1226/campus-ddl-agent/pull/4) Squash 合入 `main`，提交 `9f08105`；原 `feat/a-t06-arkui-x` 分支保留。组员取用方法见 [仓库入口](../README.md#组员先行使用)。T06 结果不替代 T08 文件读写或后续业务验证。

## A 的 T10 文本接入

| 交付 | 内容 | 状态 |
|---|---|---|
| [文本页面与网关接入](setup/T10-文本对话与网关接入.md) | 同一套 ArkTS 页面、HTTP 适配、运行时配置、加载/超时/错误及人工重试 | 已由PR #9合入main@f34865a；既有双端真实模型与人工失败恢复证据按原提交保留 |
| [共享逻辑检查](../scripts/test-chat.cjs) | 协议、防重复、草稿保护、取消/迟到结果、模拟原生边界 | 主机检查不能替代手机真实模型结果；本次不自动对接T08持久化 |

## A 的 T32 Android 兼容回归

| 交付 | 内容 | 状态 |
|---|---|---|
| [T32 Android 与 HarmonyOS 真机回归](setup/T32-Android兼容回归.md) | PR18 候选的文本模型、确认保存、任务、详情、安排、历史及冷启动/离线回读 | 2026-12-01 两端核心闭环通过；HarmonyOS 同包更新、签名恢复和离线回读通过 |
| [Android 证据](setup/evidence/t32-android-pr18-20261201.json) / [HarmonyOS 证据](setup/evidence/t32-harmony-pr18-20261201.json) | 设备条件、签名处理、场景结果、产物与截图哈希 | 未验证语音、提醒到点、release 签名或 iOS |

## A 的 T41 干净环境复现

| 交付 | 内容 | 状态 |
|---|---|---|
| [T41 干净环境复现](setup/T41-干净环境复现.md) | 当前候选的全新 Git 克隆、23 个脚本 762 项检查、专用鸿蒙 HAP 与 Android APK 重构建 | 2026-12-01 本机干净克隆复现通过；不等于第二台电脑或正式发布验收 |
| [T41 机读证据](setup/evidence/t41-clean-reproduction-20261201.json) | 干净克隆条件、检查分组、两端产物、警告和评审阻塞 | 业务源码与两端真机证据同源；release 签名、iOS 和最终合并仍待 |

## A 的 T13 通知输入与创建确认卡

| 交付 | 内容 | 状态 |
|---|---|---|
| [实现与协议](setup/T13-通知输入与创建确认卡.md) | 通知输入、T12 草案解析、可编辑确认卡、T19 确认保存与 T16 回执 | 已集成 T16/T17/T19 最新 main；双端构建和通知/提交/Agent 回归通过，待集成 head 复查 |
| [专项检查](../scripts/test-notice-import.cjs) | 40 个共享 TS 严格检查；19 项草案、时区、冲突恢复、原子保存与原生 HTTP 边界检查 | 2026-11-18 合并最新 main 后再次通过 |
| [共享页面](../client/entry/src/main/ets/pages/NoticeImport.ets) | 原文、来源/发布时间、任务字段、截止精度、工时、材料及确认结果 | 鸿蒙签名安装、Android 验证安装及两端真实模型保存通过 |

T13 的成功页只证明本次通知确认导入结果；正式保存复用 T16/T19，但不替代 T18 任务列表/详情、完整 T17 Agent 流程、系统提醒或 T21/T24 后续界面。

C 对 T13 提出的两项 P2 已修正，见 [复查修正证据](setup/evidence/t13-review-fixes-20261105.json)。B 未发现阻塞项；正式保存现接入 T16/T19，材料和专用导入会话边界已落实，见 [2026-11-18 集成证据](setup/evidence/t13-main-integration-20261118.json)。

## C 的 T03 资料

| 交付 | 内容 | 状态 |
|---|---|---|
| [核心数据字段说明](data-contract.md) | 三类实体的字段、空值、关联、日期与状态规则 | 资料初稿完成，待 A、B 评审 |
| [示例数据](../fixtures/task-samples.json) | 两条独立通知及其任务、清单关联数据 | 人工构造，非真实调用结果 |
| [本地保存思路](local-storage-plan.md) | 本地文件组织、读取、串行写入、恢复和验证清单 | 方案完成，设备验证属于 T08 等后续任务 |

T03 中的 `kind`、`priority` 取值和个别字段的空值约定是接口细化草案。A 检查页面是否能使用，B 检查模型及工具协议是否能对接，D 参考相同字段制作卡片和样例；需要调整时同步修改字段说明与 JSON 示例。

## B 的 T07 最小模型网关

main 的 [T07 网关与接口](setup/T07-B最小模型网关与接口约定.md)和 [server 源码](../server/main.py)已同步到本分支，包括认证、限流、上下文与工具续轮结果。客户端实际接入属于 A 的 T10；网关存在不等于本存储开发页已经调用模型。

## B 的 T12 通知提取与多轮补齐

| 交付 | 内容 | 状态 |
|---|---|---|
| [实现与协议](setup/T12-通知提取与多轮补齐.md) | `POST /api/agent/extract-notice` 把原文提取为可编辑草案，缺项追问或标记未知，保留发布时间与来源 | 主机自测 + 真实 DeepSeek 调用通过 |
| [提取逻辑](../server/notice_extraction.py) | 纯逻辑：截止规范化、拒绝虚构时刻、不臆测用户确认字段、多轮 answers 合并 | 无网络/模型依赖，可直接 import 测试 |
| [主机检查](../server/verify_t12.py) | 66 项：凭证/限流、原文与来源保留、缺项追问、多轮合并、累计 answers 与 publishedAt 清空、kind 类型守卫、时间格式对齐（偏移分钟/首尾空白）、非法输出回退、畸形草案降级 | 全部通过；网关 verify_gateway 43 项不变 |
| [真实调用脚本](../scripts/t12-real-extract.py) | 读取 server/.env 跑真实提取（少量费用） | 三条样例通过，记录见 T12 文档第 6 节 |
| [草案样例](../fixtures/extraction/notice-draft-samples.json) | exact / date_only / 相对日期缺截止三条 | 人工构造，供 A 的 T13 确认卡对接 |

T12 只产出草案，不写业务快照、不生成保存期字段；正式保存与确认归 T13/T16。

## C 的 T08 存储基础（复查通过，待合并确认）

| 交付 | 内容 | 状态 |
|---|---|---|
| [实现与验证说明](setup/T08-本地存储基础与验证.md) | 私有目录适配、LocalStore、独立会话文件、串行保存、备份与显式恢复 | A 原范围通过，B 对467a65c复查无剩余修改项；已同步main@f34865a，待最终验收及合并确认 |
| [主机检查](../scripts/test-storage.cjs) | 严格类型检查、真实临时文件及故障注入 | 13个核心 TS 文件、106项检查通过；设备结果另行记录 |
| [会话消息与兼容](session-message-contract.md) | v2 回合类型、调用/结果结构、v1 读取与升级规则 | B 最新普通评论已确认接受；新版双端冷启动/离线回归已补，网关历史入口未改 |
| [本轮双端结构化证据](setup/evidence/t08-closeout-20261029.json) | a9b5310 源码、产物、JSON 校验、升级失败保护、冷启动/离线与人工文件哈希 | 一加 Ace 3 / Pura 70 通过，无设备唯一标识或签名材料 |
| [旧版文件检查证据](setup/evidence/t08-device-validation-20261027.json) | f79cb62 的五类失败前后主文件与备份哈希 | 保留历史验证范围，不替代新版消息设备回归 |
| [最新main集成检查](setup/evidence/t08-main-sync-20261029.json) | T10文本页与T08诊断入口、源码保留核对、主机与双端构建 | 源码43646d3：存储106项/对话29项及构建通过，未新增真机/模型验证；待最终确认 |
| [鸿蒙回传模板](setup/templates/T08-鸿蒙存储验证回传模板.md) | 其他设备独立复核时记录实际操作与限制 | Pura 70 本机证据已补齐，模板保留为空供后续设备使用 |

验证入口为客户端的“T08 存储验证（开发用）”，只使用隔离的人工数据目录。T08 不代替 T11 历史页、T14 CRUD/完整日期规则或 T16 幂等与确认协议。

评审依据：[B 对467a65c的最新普通评论](https://github.com/jfZhang1226/campus-ddl-agent/pull/5#issuecomment-6487027103)。本轮保留 main 的下列 D 章节，同步保留 T10 文本页与 T08 诊断入口，存储内核及既有设备证据不变，组合入口单独检查；PR #5 保持草稿、未合并，最终确认见 [T08 第15节](setup/T08-本地存储基础与验证.md#15-2026-10-29-b-复查通过后同步最新-main)。

## D 的 T04 原型与 T05 需求准备

| 交付 | 内容 | 状态 |
|---|---|---|
| [首批交付与评审入口](setup/d-experience.md) | 两张可编辑 SVG、离线可点击原型、A/B/C 核对清单与复现方式 | T04 初稿待评审，非 ArkUI-X 应用 |
| [合成开发样例](../fixtures/development/d-notice-samples.json) / [需求收集模板](setup/d-research-template.md) | 五条人工样例及访谈、脱敏通知记录模板 | 真实通知 0 条、访谈 0 人；T05 未完成 |
| [UI/语音对接草案](ui-and-speech.md) / [T09 探测表](setup/d-speech-probe.md) | 输入、取消、错误反馈和语音生命周期的协作约定 | 待接口评审；T09 原生转写已有反馈，TTS 待验证 |
| [原型验证记录](validation/2026-10-27-d-experience.md) | 14 项确定性检查与本机浏览器表单回归、窄屏观察 | 无真实模型、持久化、系统提醒或跨端验收；C 的日期编辑 P2 修正待复查 |

原型只处理预设合成场景，任务在页面内存中，刷新会重置。请克隆分支后打开 `docs/prototypes/d-experience/index.html`；单看 GitHub 源码页面不能运行交互。

## D 的 T09 鸿蒙语音探测（部分验证，待评审）

| 交付 | 当前结果 |
| --- | --- |
| [探测源码与运行导读](../probes/harmony-speech/README.md) / [导出脚本](../scripts/prepare-speech-probe.cjs) | 独立包名、麦克风权限、鸿蒙平台检查；不修改生产 client/server |
| [T09 逐项验证](setup/d-speech-probe.md) / [验证摘要](setup/evidence/t09-validation-20261102.json) | 21 项主机检查、真实 SDK 编译/签名/安装与首轮启动；ASR 部分验证，TTS/离线/异常真机项待补 |
| [T15 接入准备](setup/T15-speech-handoff.md) / [探测边界决定](decisions/D-T09-native-probe.md) | 待 A/B/C 核对，尚未接生产页面或真实模型；不代表 T09/T15 完成 |

## D：T15 独立鸿蒙语音对话联调

2026-11-04本地增量：[联调导读](../probes/harmony-voicechat/README.md)、[实际验证记录](setup/T15-voice-chat-validation.md)、[结构化证据](setup/evidence/t15-validation-20261104.json)、[装配边界](decisions/D-T15-validation-assembly.md)。新增16项组合检查，既有29/21项回归与真实SDK编译/签名通过；独立包已完成一次ASR→人工发送→真实模型回复→人工播报。正式主页面与任务保存仍未接入，完整设备异常矩阵尚待完成；不将最小成功样例称为全部T15/T19验收。

同日提交复核已同步 main@808fc7e，新增7项导出检查、最新整仓鸿蒙未签名构建通过。T19前置依赖与待验用例见[交互交接](setup/T19-interaction-handoff.md)，本轮主机/构建结果见[发布复核摘要](setup/evidence/t15-publication-checks-20261104.json)。T09表格保留首轮探测快照，最新声音/停止和真实模型结果以T15记录为准。

## C 的 T14 任务 Repository（开发中）

[实现与接口说明](setup/T14-任务Repository与日期校验.md)记录任务 CRUD、完整编辑、查询、日期校验、版本冲突和基础删除边界。主机85项任务、106项存储、29项对话及双端构建/安装包检查通过，[主机构建摘要](setup/evidence/t14-host-build-20261030.json)绑定源码8f964ff。[Android真机证据](setup/evidence/t14-android-device-20261030.json)和[2026-11-02鸿蒙真机/双端比较](setup/evidence/t14-harmony-device-20261102.json)均已补齐，网络恢复原状态；A/B独立接口评审及最终验收仍待完成。T14 未合并，不表示 T11 历史或 T16 确认协议已完成。

## C 的 T11 会话历史（任务分支）

[接入与验证说明](setup/T11-会话历史与恢复接入.md)记录 C 完成的实际聊天保存/恢复、正式列表/详情、切换/新建及失败重试；[主机检查](../scripts/test-history.cjs)含50项T11，[正式页面构建证据](setup/evidence/t11-pages-host-build-20261105.json)和[同源双端真机/对照证据](setup/evidence/t11-device-validation-20261105.json)均已补齐。A/B 正式评审通过后，PR #14 已于 2026-11-11 合入 main。

2026-11-06 最新：B提出的保存失败无法退出已补只读回看/保留内存和明确确认放弃路径；[P2主机与双端构建证据](setup/evidence/t11-p2-host-build-20261106.json)记录25TS严格、66T11及29/106/85回归通过，绑定d3e4fd9。协议说明区分T11新写状态与旧状态兼容、消息status与工具success、单条恢复重试与T17上下文、人工clarification与生产网关。[本轮双端真机/对照](setup/evidence/t11-p2-device-comparison-20261106.json)已补齐：Android原生写失败、鸿蒙持续版本冲突，新交互/冷启动/离线通过，102/106份旧campus文件不变，原网络与测试端口已清理。A/B 正式评审通过后，PR #14 已合入 main。

## C 的 T16 幂等提交（当前任务分支）

T16当前任务分支的[接口与验证说明](setup/T16-幂等提交与业务快照.md)、[主机构建摘要](setup/evidence/t16-host-build-20261111.json)和[双端实际文件对照](setup/evidence/t16-device-comparison-20261111.json)记录幂等回执、受信确认、版本冲突与一次业务快照提交；同源Android/鸿蒙隔离真机已验证确认/取消、受控失败/重试、冷启动/离线与106/110份旧文件保持。现按授权发布原分支供A/B评审，正式页面/Agent及最终验收另行推进，暂不合并。

## D 的 T19 本机集成候选

[原文与语音草案入口](../probes/harmony-noticechat/README.md)最新已将确认核心移入共享客户端、正式NoticeImport接T16保存/恢复/回读；[152项电脑检查及两包未签名构建](setup/T19-shared-entry-validation-20261115.md)通过，设备/真实模型联调按[下一次清单](setup/T19-next-device-session.md)待执行。此前Pura70独立200包的提取/保存/冷读和即时提示有单独证据，不代替本次共享页和300包。T16/#15已合入主线，当前分支也已同步main；仍包含T13/#13和T15/#10候选，不能当作组员已批准。正式聊天owner、自然语言续轮、完整T17、多任务和系统提醒未完成。

## 维护约定

- 后续在本仓库的 `docs/` 中维护现行文档，通过任务分支和 PR 对齐修改。
- 保留总纲任务编号；本文档中的“完成”指资料产出，不代表功能或实机验证完成。
- JSON 样例放在 `fixtures/`，使用相对链接，便于不同电脑克隆后阅读。
- 真实通知先脱敏；真实密钥、本机运行数据和录音不作为项目样例提交。
# T19 确认保存增量（2026-11-14）

此处原为11月14日早期构建阶段。后续已签名安装、真实提取及保存/冷读验证，见[保存记录](setup/T19-confirmed-save-validation.md)、[日期验证](setup/T19-date-validation-20261115.md)和[最新即时反馈修复](setup/T19-live-feedback-20261115.md)；不再按“未安装/保存禁用”判断当前独立包。
