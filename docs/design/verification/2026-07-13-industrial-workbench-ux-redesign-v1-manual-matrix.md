# 工业工作台 UX 重设计 v1：人工验证矩阵

## 使用规则

- 状态只能写为“通过”“未确认”或“失败”。
- “通过”必须在记录位置填入截图、屏幕录像、浏览器控制台/DOM 输出或 Unity 日志的真实位置与时间；没有证据一律为“未确认”。
- 真实 Unity runtime 发生 warning、invalidated、timeout、无响应或无法证明 idle 时，**不得**记为 UI 成功；应记录“未确认”或“失败”，并保留 node/session/result/artifact 标识。
- 本矩阵不改变 backend、GeometryArtifact/snapshot 契约或 Unity 协议；它只是人工验收的证据索引。

| ID | 场景与操作 | 预期可观察结果 | 证据类型 | 状态 | 记录位置 |
| --- | --- | --- | --- | --- | --- |
| M-01 | 宽屏（≥1440px）打开工作台，查看 Canvas、Unity、Bottom Panel 与 status bar | 主区域可辨识、无关键控件重叠；现有 splitter/折叠入口可恢复 | 截图 + 浏览器控制台 | 未确认 | 待填：截图/控制台路径与时间 |
| M-02 | 窄屏（≤1024px）或缩小窗口，包含长 workflow | 页面可滚动/退化，不裁掉 Canvas、Unity 或关键命令 | 截图 + viewport 尺寸 | 未确认 | 待填：截图/viewport 记录 |
| M-03 | 125% 缩放运行 M-01 | 正文字号、命令和 panel 标签可读，无不可达按钮 | 截图 + 浏览器缩放值 | 未确认 | 待填：截图/缩放值 |
| M-04 | 150% 缩放运行 M-02 | 无关键重叠；需要滚动时可到达所有区域 | 截图 + 浏览器缩放值 | 未确认 | 待填：截图/缩放值 |
| M-05 | 切换中文与英文，遍历 Top/Bottom/Unity/Inspector | 文案一致且无 replacement character/截断；状态含义不互相矛盾 | 截图 + DOM 文本检查 | 未确认 | 待填：截图/DOM 输出 |
| M-06 | 仅用键盘遍历命令栏、区域 tab、splitter、Inspector | 焦点可见；tab 与 splitter 具备正确 ARIA 语义；不会陷入焦点 | 键盘录像 + DOM/ARIA 检查 | 未确认 | 待填：录像/DOM 输出 |
| M-07 | 配置参数化 VM，运行已有预测路径 | 参数归属、selected VM、result version 与诊断对象一致；不自动改变计算参数 | 截图 + Event Log/Dataflow | 未确认 | 待填：node/result version/截图 |
| M-08 | 从文件导入 TriDexel artifact，再进入 preview 准备路径 | artifact 来源、schema/metadata 与 owner 可追踪；失败不伪装为已准备 | 截图 + Event Log + artifact JSON | 未确认 | 待填：artifact id/日志/截图 |
| M-09 | 选择仅有 upstream computation 的 VM（无完整 TriDexel） | UI 明确显示 prediction-only/缺失实体，禁止把它表述为已可加工实体 | 截图 + Dataflow/Diagnostics | 未确认 | 待填：node id/截图 |
| M-10 | 选择有 fresh、可恢复 TriDexel 的 VM | 输入 artifact、source result/session、prepared-scene owner 可见且互相一致 | 截图 + artifact JSON + Diagnostics | 未确认 | 待填：artifact/session/截图 |
| M-11 | VM A → VM B：使用 A 的 artifact/结果为 B 上游 | B 的 owner/source 指向 A；切换 selection 不混淆 A/B 的 session、result、artifact | 截图 + Dataflow + session JSON | 未确认 | 待填：A/B id、session、截图 |
| M-12 | 真实 Unity 出现 warning 后执行既有 recovery 路径 | warning/source/session 被保留；恢复操作与正常工步区分；无 idle 证据不标稳定 | Unity 日志 + Diagnostics 截图 | 未确认 | 待填：Unity 日志/截图 |
| M-13 | 真实 Unity callback timeout | timeout 被明确记录，后续动作停止；不因前端计时完成而显示 Ready/Stable | Unity 日志 + Event Log + Diagnostics | 未确认 | 待填：timeout 日志/截图 |
| M-14 | 真实 Unity 顺序 VM1→VM2→VM3→VM4，再重复 preview VM2 | 逐次记录 node/session/result/artifact；VM3 invalidated、VM4 成功或重复 VM2 无响应均按实际记载 | Unity 日志 + 屏幕录像 + Diagnostics | 未确认 | 待填：完整运行日志与录像 |
| M-15 | 导出 snapshot 后重新导入，检查 group、selection、result、artifact、session | 恢复后真实三节点/edges、selected object 与数据流归属保持；无丢失/伪造 | snapshot JSON + 截图 + Event Log | 未确认 | 待填：snapshot 文件/截图 |
| M-16 | 结果分析 → VM 误差结果表 | 仅当前 VM 最新 `node.data.wallErrorPoints` 显示；stale 与无完整点表状态如实区分 | 截图 + node/result JSON | 未确认 | 待填：node id/result version/截图 |
| M-17 | 导出 VM 误差结果表 CSV | 文件名、稳定列、单位、排序和坐标来自预测点表而非 Unity payload；导出不改变 WorkflowState | CSV 文件 + node JSON + Unity payload 对比 | 未确认 | 待填：CSV/JSON 对比路径 |

## 真实 Unity 记录模板

每次 M-12、M-13、M-14 应追加以下字段，避免仅凭“看起来完成”判断：

| 时间 | VM node id | result version | visualization session | 输入 artifact | Unity 事件/回调 | 前端诊断状态 | idle 协议证据 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 待填 | 待填 | 待填 | 待填 | 待填 | 待填 | 待填 | 有 / 无 | 通过 / 未确认 / 失败 |

`UnityMachiningCompleted`、命令已发送或固定等待结束都不是 idle 协议证据；除非现有 bridge 提供可验证的 idle 事件，否则“idle 协议证据”应记录为“无”。
