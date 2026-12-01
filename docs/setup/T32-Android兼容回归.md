# T32：Android 与 HarmonyOS 兼容回归（2026-12-01）

负责人 A。本轮验证 PR18 候选在同一套共享 ArkTS 上的 Android 与 HarmonyOS 真实设备闭环。候选 PR head 为 `a77f6c7`，客户端业务源码仍为 `74691ab`；后续提交只增加构建、签名和设备证据。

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

具体 SHA-256、截图哈希和限制见 Android [机读证据](evidence/t32-android-pr18-20261201.json)。原始设备序列号、网关凭证、截图和运行文件保留在仓库外。

## 4. HarmonyOS 专用用户版

2026-12-01，在 Pura 70 / ADY-AL10、API 26 上继续验证。手机已有 `com.campusddl.noticeprobe` / `0.11.0` / `1100`，但旧调试授权已过期，系统以“应用已过期”阻止启动。

设备持有人完成华为开发者授权并在 DevEco 中确认签名后，为新导出生成 `com.campusddl.noticeprobe` 的调试 Profile。签名 Profile 验证通过，有效期 `2026-12-01 17:04:59` 至 `2027-12-01 17:04:59`，未提交证书、私钥或 Profile。

| 项目 | 实际结果 |
|---|---|
| 导出源码 | `a77f6c73e9578295a9974c3fe6d72ddaf01fc2c4` |
| bundle / 版本 | `com.campusddl.noticeprobe` / `0.11.0` / `1100` |
| 构建 | `BUILD SUCCESSFUL`，33 个任务，25 执行、8 最新 |
| signed HAP | 8,088,771 字节；SHA-256 `49c43e0f6d902f24d4057ed8e100f27fa78a215ea8d2efa87a2bebc9c182e18e` |
| unsigned HAP | 8,032,715 字节；SHA-256 `3cd7c2b15f8a9ce4ebc1f0cb33a66cc98213781c2eaffff2e8dacb24b278916a` |
| ABC | signed / unsigned 一致，SHA-256 `f2c79f5c350394b002eb1725ff51747f6bb0456920b738b7fa64d3a50bf8240e` |
| 安装 | 未卸载，`bm install` 返回 `install bundle successfully` |
| 保留身份 | `firstInstallTime` 保持 `2026-11-14 14:53:26 UTC`，更新时间为 `2026-12-01 17:16:39 UTC` |

安装后应用正常冷启动，正式 bundle 的数据目录和安装记录仍在。真机实际完成：

1. 助手、任务、安排、设置四入口显示正常。
2. 设置页保存网关后，完全停止并重启应用，任务助手无“未配置连接”提示，说明 Asset Store 能恢复连接配置。
3. 通过 USB 回环连接本机网关并完成 1 次真实通知提取，生成标题、`2026-12-05 18:00` 截止、Moodle 渠道和两项材料。
4. 屏幕点击“确认并保存”后显示已保存摘要；任务页显示 `1/1`，详情可核对材料和来源。
5. 完全停止并冷启动后，已保存对话和任务仍恢复；移除 USB 8000 映射并停止电脑网关后再次冷启动，对话、任务和详情仍可离线回读。
6. 测试结束后已通过界面清除临时项目凭证；任务和聊天记录保留，任务仍可读取。

具体签名、安装、场景和截图摘要见 [HarmonyOS 机读证据](evidence/t32-harmony-pr18-20261201.json)。

## 5. 结论与未完成项

- Android 共享端和 HarmonyOS 专用用户版的文本、确认保存、任务、安排和本地恢复核心闭环均已跑通。
- 旧包签名不兼容属于安装条件，不是共享源码编译或运行失败。设备持有人已授权卸载，正式包名重新安装成功；旧数据已清除，当前签名下的后续覆盖安装成功。
- HarmonyOS 旧包在更新前已被系统判定过期，无法读取更新前任务基线；因此只能确认同包安装记录保留和更新后数据闭环，不能声称更新前业务数据逐项保留。
- 两端真实模型对同一通知分别提取出三项和两项材料，属于模型输出差异；两端都保留了屏幕确认和正式保存边界。
- 没有把隔离包结果写成正式 `com.campusddl.agent` 升级通过，也没有把系统提醒登记写成到点响铃。
- 本轮未验证语音、ASR/TTS、系统提醒实际到点、release 签名或 iOS。
