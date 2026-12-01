# T32：Android 兼容回归（2026-12-01）

负责人 A。本轮验证 PR18 候选在同一套共享 ArkTS 上的 Android 真实设备闭环。候选 PR head 为 `30fe924`，客户端业务源码仍为 `74691ab`；后续提交只增加构建与设备证据。

## 1. 设备与安装边界

| 项目 | 实际结果 |
|---|---|
| 设备 | vivo V2364A |
| 系统 | Android 16 / API 36 |
| ABI | arm64-v8a |
| 候选包 | `client/.arkui-x/android/app/build/outputs/apk/debug/app-debug.apk` |
| 软件测试包 | `com.campusddl.agent.pr18test` |
| 冷启动 | `Status: ok`，首次 2080 ms；后续重启 1443 ms、1365 ms |

手机上原有 `com.campusddl.agent` 使用另一份 Android Debug 证书，而当前候选使用本机新证书。初次 `adb install -r` 被系统以 `INSTALL_FAILED_UPDATE_INCOMPATIBLE` 拒绝；当时没有卸载旧包或清除旧数据。

设备持有人随后明确同意卸载。2026-12-01 已只卸载 `com.campusddl.agent`，清除其旧应用数据，再安装当前候选的正式包名。正式包首次安装冷启动 `Status: ok`（1901 ms），任务助手、任务页和四入口正常显示。随后对同一 APK 再次执行 `adb install -r` 返回 `Success`，证明当前签名下已能正常覆盖升级；覆盖后的冷启动为 1343 ms。

为了继续真机验证，使用 `git archive HEAD client` 建立隔离工作目录，只修改 Android 包名、`instanceName` 和 Manifest 组件名，业务 ArkTS、资源和数据规则不改。目录中的候选 APK SHA-256 为 `a6485199e3ae5b60117362ad7a8ee509db36f184ed667138f1d2863984dbc3fd`。

## 2. 真机场景

1. 启动后进入共享 `Index`，任务助手、历史会话和新对话入口可见。
2. 进入“任务助手”，新四入口界面正常显示；打开任务页时为空状态 `0/0`，打开安排页显示可用时间入口。
3. 在“设置”填写本机网关 `http://127.0.0.1:8000` 和项目凭证，USB `adb reverse` 后连接成功。
4. 发送一段英文校园通知，DeepSeek 实际提取出标题、`2026-12-05 18:00` 截止、Moodle 提交渠道和三项材料。
5. 点击“确认并保存”后显示已保存摘要；任务页显示 `1/1`，详情包含截止、材料和来源。
6. 打开截止编辑弹窗并取消，正式任务未变化；安排页可正常打开。
7. 强制停止并冷启动后，旧对话从本机恢复，历史列表显示当前会话和三条消息，任务仍为 `1/1`。
8. 移除 `adb reverse tcp:8000` 后再次冷启动，历史详情和任务列表仍可离线回读，没有发送请求或自动重发。

本轮真实模型调用为 1 次，没有录音、TTS、系统提醒到点送达、通知权限或 iOS 验证。

## 3. 持久化文件

Android 调试包的本地文件位于应用私有目录。关键文件在离线回读前后保持可读：

```text
files/files/campus-ddl/task-store.json
files/files/campus-ddl/task-store.backup.json
files/files/campus-ddl/sessions/session-taskagent-thread-*.json
files/files/campus-ddl/sessions/session-taskagent-thread-*.backup.json
```

具体 SHA-256、截图哈希和限制见[机读证据](evidence/t32-android-pr18-20261201.json)。原始设备序列号、网关凭证、截图和运行文件保留在仓库外。

## 4. 结论与未完成项

- Android 共享端的文本、确认保存、任务、截止弹窗、安排和本地历史闭环已跑通。
- 旧包签名不兼容属于安装条件，不是共享源码编译或运行失败。设备持有人已授权卸载，正式包名重新安装成功；旧数据已清除，当前签名下的后续覆盖安装成功。
- 本轮没有同时连接鸿蒙设备，因此不能仅凭 Android 结果关闭 T32 全项；鸿蒙当前候选仍需同源安装与对照。
- 没有把隔离包结果写成正式 `com.campusddl.agent` 升级通过，也没有把系统提醒登记写成到点响铃。
