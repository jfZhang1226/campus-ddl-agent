# 课事清专用用户版构建与发布

本流程生成面向鸿蒙用户的 `com.campusddl.noticeprobe` 专用版，注入安全凭证存储、麦克风、专用日历提醒和原生语音 owner。它不是普通的 `client/` 共享开发包。

## 先分清三种装配

| 装配 | 入口 | 用途与能力边界 |
|---|---|---|
| 共享开发包 | 直接构建 `client/` | 跨端共享逻辑与安全降级；安全凭证和系统提醒使用 Unavailable 端口，主清单只声明 INTERNET。不能作为完整用户版发布。 |
| 共享通知验证包 | `scripts/prepare-shared-notice.cjs` | 独立 `com.campusddl.noticeentry`，验证共享通知确认页；不注入鸿蒙原生语音、安全存储和日历提醒。 |
| 专用用户版 | `scripts/prepare-notice-chat.cjs` | 独立 `com.campusddl.noticeprobe`，注入 Asset Store、麦克风、提醒/日历权限、原生 owner 和完整四入口。用户版必须使用此装配。 |

直接运行 `hvigorw`/DevEco 构建仓库中的 `client/`，只能得到第一种共享开发包。它会在未接原生能力的平台明确降级，不能据此声称“安全记住连接”或“系统到期提醒”已进入安装包。

## 1. 准备与导出

在仓库根目录执行。输出目录必须是尚未存在的新目录，导出器会拒绝覆盖旧候选。

```powershell
$Repo = 'D:\campus\campus-ddl-agent'
$Export = 'D:\campus\campus-user-app-20261130'

Set-Location $Repo
$env:TYPESCRIPT_PATH = 'D:\jiayouhuawei\DevEco Studio\tools\hvigor\hvigor\node_modules\typescript'
$env:T08_TYPESCRIPT_PATH = $env:TYPESCRIPT_PATH

node scripts/test-notice-chat-export.cjs
node scripts/test-shared-notice-export.cjs
node scripts/prepare-notice-chat.cjs $Export
```

导出脚本会：

- 要求 `client/` 没有未提交修改，防止把本机签名配置或未审查源码带入产物。
- 清空导出目录的签名配置，只复制 Git 跟踪的客户端源码。
- 将 bundle 改为 `com.campusddl.noticeprobe`，版本和品牌由 `prepare-notice-chat.cjs`/`app-branding.cjs` 统一生成。
- 注入原生安全存储、语音、提醒与专用日历 owner。
- 增加 INTERNET、MICROPHONE、PUBLISH_AGENT_REMINDER、READ_CALENDAR、WRITE_CALENDAR 权限。
- 生成 `T19-source-manifest.json` 和源文件哈希清单。

## 2. 核对导出结果

构建前至少核对：

```powershell
$manifest = Get-Content -Raw (Join-Path $Export 'T19-source-manifest.json') | ConvertFrom-Json
$app = (Get-Content -Raw (Join-Path $Export 'AppScope/app.json5') | ConvertFrom-Json).app
$module = (Get-Content -Raw (Join-Path $Export 'entry/src/main/module.json5') | ConvertFrom-Json).module

$manifest.formalSaveEnabled
$manifest.versionCode
$app.bundleName
$module.requestPermissions.name
```

预期：

- `formalSaveEnabled=true`
- bundle 为 `com.campusddl.noticeprobe`
- manifest 版本与 `AppScope/app.json5` 一致；当前为 `0.11.0 / 1100`
- 权限包含 INTERNET、MICROPHONE、PUBLISH_AGENT_REMINDER、READ_CALENDAR、WRITE_CALENDAR
- `pages/TaskAssistant.ets` 使用原生任务 Agent/Speech owner
- `pages/Tasks.ets` 使用 `nativeReminderOwner`
- `pages/GatewaySettings.ets` 使用带 `HarmonyGatewaySecretStore` 的 `voiceChatOwner`
- 主页面为 `pages/TaskAssistant`

## 3. 构建

使用导出目录中的工程，不要回到仓库 `client/` 构建。

```powershell
$env:DEVECO_SDK_HOME = 'D:\jiayouhuawei\DevEco Studio\sdk'
$env:JAVA_HOME = 'D:\jiayouhuawei\DevEco Studio\jbr'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

Set-Location $Export
devecocli build --modules entry@default
```

未签名 HAP 通常位于：

```text
entry/build/default/outputs/default/entry-default-unsigned.hap
```

官方 CLI 版本或产品配置不同，以实际输出路径为准。构建警告不能通过修改 SDK 或向仓库提交运行库来掩盖。

## 4. 签名与安装

导出目录的 `signingConfigs` 必须为空。签名只能使用设备持有人授权的外部配置：

- 不提交 `.p12`、`.cer`、`.p7b`、密码或包含本机路径的 `build-profile.json5`。
- 可以在仓库外临时配置签名或将构建输出交给已有授权流程签名。
- 签名后核对 signed/unsigned 的业务 ABC 一致，并记录产物 SHA-256。
- 只覆盖安装 `com.campusddl.noticeprobe`，不得覆盖组员的正式应用或清理其数据。

## 5. 发布与验收

- 安装前备份现有测试数据；未得到明确授权不得卸载、清数据或覆盖其他包。
- 真机分别核对：安全连接跨进程恢复、清除后不恢复、系统提醒实际登记/取消、语音权限、四入口和冷启动离线回读。
- “提醒已登记”不等于“到点已响铃”；“任务已保存”不等于学校平台已提交。
- 记录源码 SHA、manifest、HAP SHA-256、设备系统版本、实际完成项和未验证边界。
- 继续通过 PR 评审，不自动合并、不自动发布。
