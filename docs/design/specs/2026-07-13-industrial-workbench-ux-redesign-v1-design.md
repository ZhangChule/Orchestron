---
change: d20260713-workflow-industrial-workbench-ux-redesign-v1
role: technical-design
canonical_spec: ../changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/design.md
---

> **状态（2026-07-15）：** 本文件保留为早期设计记录，不再是执行依据。当前目标、Unity bridge 边界与直接任务以 [proposal.md](../changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/proposal.md)、[design.md](../changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/design.md)、[tasks.md](../changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/tasks.md) 为准；其中已取消 Loop Engineering、清/施 error-cloud 的前端流程及对应 Gate。

# 工业工作台 UX 重设计 v1：技术设计

## 1. 摘要

本设计把现有工作流前端组织为面向工艺工程师的混合工业工作台：浅色区域服务于工作流编排与数据审阅，深色 Unity 区服务于受约束的工业预览操作。它以 VS Code 的部件职责、局部命令与低装饰层级为参考，但不把产品伪装成 IDE。

核心原则是：**界面可以投影和解释既有运行时状态，但不能修改、推断或替代它。** 因此，所有画布复合节点、Inspector、诊断、Unity 状态与误差表均来自只读展示映射；`WorkflowState`、真实节点/边、snapshot、executor、wall-error 请求、GeometryArtifact 和 Unity payload 的语义不变。

本设计依赖 `workflow-platform-information-architecture-ui-redesign-v0` 的现有分区、splitter、布局持久化和初步模块化改动作为固定、只读基线。v1 开始实现前必须记录该基线的 commit 或明确 diff；用户授权 v0/v1 在当前工作区共存，但不得覆盖、格式化或将 v0 未提交改动归属为 v1。

## 2. 不变边界

本 change 仅覆盖 `workflow_platform/frontend/**` 的展示层、交互层、前端 CSV 导出、测试与文档。以下内容绝对不在范围内：

- `/prediction/wall-error` 请求/响应、厚度/误差数学、后端数值算法；
- GeometryArtifact、snapshot、WorkflowState、workflow executor 与 process app 契约；
- Unity Build、Unity bridge、Unity 内部三维交互能力与 payload 坐标变换；
- 为修复 preview 生命周期而新增协议事件或放宽既有 guard。

若实现中发现需要改变上述边界，必须停止该 loop，并转交 `workflow-tridexel-geometry-dataflow` 或一个新的 change。UI 不能把 fixed settle、`SendMessage` 返回或 `UnityMachiningCompleted` 伪装为 PlayerLoop idle 证明。

## 3. 目标工作台模型

```text
Top Command Bar       工作流级命令、连接/语言、少量高频全局动作
Activity / Primary    节点库、结果分析、运行、产物、诊断入口
Editor Area           Canvas、编辑器 tab、面包屑、视口操作
Unity Sidebar         工业步骤、一个主操作、场景 HUD、误差图例、恢复入口
Bottom Panel          Inspector、事件、数据流与诊断的同级底部容器
Status Bar            全局事实与风险，不重复局部详情
```

左、右、底部区域继续使用已有 splitter、折叠、最大化和本地布局持久化。v1 不引入任意 tab 拖放、浮动面板或全新的 dock engine。Splitters 在视觉上应可见，并提供键盘焦点、`aria-valuemin`、`aria-valuemax`、`aria-valuenow` 和可发现的调整方式。Bottom Panel 固定容纳 Inspector、事件日志、数据流与 Unity 诊断等 tab；selection 始终更新 Inspector 的目标数据，但不强制打断用户正在阅读的其他 tab。

视觉语言遵循以下规则：

- 工作台区域以 1px 分隔线、留白和选中态建立层级；仅浮层或独立节点使用卡片边界。
- 正文不得低于 12–13px；元数据与 HUD 才可使用 10px。所有高频工业动作使用图标加文字。
- 图标是本地、许可明确的统一线性图标；标准工具栏操作允许仅图标，但必须有 accessible name 与 tooltip。
- 状态的颜色、文本与图标同时表达：青绿为已完成/可用，琥珀为等待/未知/风险，红色为确认错误或阻塞；颜色不是唯一信号。
- 默认只显示当前任务、一个主操作和必要理由；原始 payload、谱系和技术详情通过 Inspector、Bottom Panel 或可展开区呈现。

[industrial-workbench-v2.html](../mockups/245-1783917360/industrial-workbench-v2.html) 是本设计的视觉伴随稿，不是产品代码或验收替代物。

## 4. 只读展示映射

### 4.1 `GraphPresentation`

新增前端纯函数模块 `GraphPresentation`，输入为既有 `nodes`、`edges`、`groupId`、结果/状态摘要与当前 selection，输出如下只读结构：

```text
PresentationGraph
  cards: AtomicCard[] | ProcessGroupCard[]
  edges: PresentationEdge[]
  canonicalNodeIdByCardId
  inspectorTargetByCardAction
```

对于同一 `groupId` 的 `processInput → process → processOutput`：

1. 输出一个 `ProcessGroupCard`，其 canonical node 是既有 `process` 节点。
2. 真实外部入边的终点若为 `processInput`，展示为复合卡片输入端口；真实外部出边的起点若为 `processOutput`，展示为复合卡片输出端口。
3. 两条内部边默认不在 Canvas 中渲染；Inspector 的技术详情可以只读展示它们和三个真实 node id。
4. 点击卡片、右键、双击配置、运行和删除组仍落到 canonical `process` 与既有 command handler。展示层可使用短生命周期 card/DOM key，但不得创建 runtime、canonical 或持久化 node id。
5. 输入/过程/输出微流程是页签快捷入口，仅切换 Inspector tab，绝不创建新的 runtime selection、node id 或 command ownership。

Logic 与 VM 均输出 `AtomicCard`。三种卡片使用同一几何、端口位置、标题层级和状态区域；仅图标、窄色轨与一行摘要不同。节点脚部不放置“查看结果”或导出操作，避免卡片变成不同交互模型。

映射必须是幂等且无副作用：同一真实 state 得到相同 projection；调用 projection 前后真实 `nodes`、`edges`、snapshot 序列化结果和 executor 输入保持字节语义不变。

### 4.2 当前对象与 Bottom Inspector

Bottom Inspector 的内容由 canonical selection 决定，任何时候都不得出现“Canvas 选中 VM、Inspector 显示 Process”的错配。

| 选中对象 | 页签 | 内容 |
| --- | --- | --- |
| ProcessGroup | 概览、输入、过程、输出 | 工艺身份、上下游、真实 I/O 摘要、参数、result/artifact/freshness 与技术详情 |
| VM | 概览、参数、预测结果、Unity 会话 | 预测摘要、参数与输入实体、最新结果入口、visualization session 与 guard 原因 |
| Logic | 概览、条件、I/O 摘要 | 条件、当前路径、影响边与参数 |

v1 **不**实现 Process Result Package、通用工艺导出、后处理 adapter registry 或 Process 输出导出。Process 的输出页仅用于检查结果和谱系。VM 的“预测结果”页提供进入“结果分析”的明确入口。

### 4.3 `DiagnosticItem`

日志、Dataflow、Run Output、Unity 诊断和 UI guard 原因映射为前端派生 `DiagnosticItem`：

```text
id, severity, source, timestamp,
runId?, nodeId?, groupId?, sessionId?, artifactId?,
message, evidence, suggestedAction?, navigationTarget?
```

它不替代或持久化原有事件 schema。诊断视图可筛选严重度/来源、显示关联上下文并跳转到 Canvas、Inspector、Unity 工步或结果分析。未知证据必须显示“未确认”，而不能被折算为成功或稳定。

## 5. Unity 操作员控制台

### 5.1 工业步骤和状态词汇

Unity 区展示下列操作链：

```text
工艺求解 → 输入实体准备 → 场景与误差场复核 → 仿真加工任务 → TriDexel 实体归档 → 下游交接
```

正常工步与维护/恢复分开：Load Unity、Prepare Scene、Apply Error Cloud、Start Cutting 归入正常操作；Reload Runtime、Reset Scene 放入维护/恢复菜单或可展开区域。

展示层必须按来源区分以下状态：

| 原始事实 | UI 文案 | 禁止文案 |
| --- | --- | --- |
| command handler 已发送 | 命令已发送 | 场景已可加工 |
| 等待加工完成事件 | 等待 Unity completed 回调 | 即将稳定 |
| event handler 已处理 callback | 已收到 completed 回调 | Unity 已稳定 |
| 前端 state/settle 已更新 | 前端状态已更新 | 可安全下一次 preview |
| 无 protocol idle event | Unity idle 协议未确认 | Ready / Stable |
| invalidated/warning/timeout | 已失效/警告/超时未确认 | 已完成 |

HUD 仅呈现已有状态：selected VM、session、result version、输入 artifact、prepared-scene owner、输出 artifact、厚度摘要、设计面误差点数与单位图例。场景视口优先占据 Unity 区的主要面积；不得为了视觉效果声明未实现的相机、测量、剖切或点选功能。

### 5.2 技术快捷操作

主操作命名为 **“技术快捷操作 · 执行预览工序”**。它仅在当前 VM 已有最新、可用的预测结果时可用；不会自动重新运行 prediction。它复用既有 guard 与命令队列，按以下顺序驱动已有命令：

```text
validate current result
→ reset scene + import/load entity
→ clear previous error cloud
→ apply current error cloud
→ start machining
→ wait for completed callback
→ capture TriDexel artifact
→ report completion / failure / unconfirmed
```

该操作是前端编排快捷方式，不是新的后端 job 或 Unity 协议。已有 guard 在起始阶段拒绝时，不发送任何后续命令。每个 `SendMessage` 型命令仅可显示“已发送/未内部验证”，不能把 reset、import、clear 或 apply 显示为已完成。

若加工已启动并收到 completed callback，既有 artifact capture 可继续执行；若 capture 成功但无 idle 协议证据，最终显示“artifact 已捕获，Unity idle 未确认”，快捷操作到此结束且不自动开始下一 preview。warning、invalidated 或 callback timeout 会停止后续自动步骤，保留当前证据和恢复路径。实现不得改变 queue、guard、session 归属或 GeometryArtifact 生成条件。

## 6. 结果分析与 CSV

“结果分析”是工作台内的活动入口/编辑器视图；首个视图为“误差结果表”。它只使用当前 VM 最新预测结果的 `node.data.wallErrorPoints`，不从 Unity machining payload 读取坐标。

默认表列与语义：

| 列 | 来源/单位 |
| --- | --- |
| 测点 ID | 点标识 |
| X / Y / Z | 工件局部坐标，mm |
| 设计面误差 | `wallErrorPoints` 中已派生值，mm |

“更多列”按需呈现：执行面误差、推导实际厚度、执行径向切深、刚度。推导实际厚度必须明确是计算派生，不能被标为实测值。默认排序为 `abs(design_surface_error)` 降序。

唯一导出动作为“导出误差结果表（CSV）”，命名为：

```text
<workflow>__<vm-node>__wall-error__<result-version>__<timestamp>.csv
```

`workflow` 与 `vm-node` 使用已归一化的显示标识（非法文件名字符替换、空白归一为连字符；为空时回退稳定 id）；`timestamp` 采用 UTC `YYYYMMDDTHHmmssZ`。CSV 必须按下列顺序包含稳定的 machine columns：

```text
workflow_id, run_id, vm_node_id, vm_node_label, node_result_version_id,
execution_index, model_version, result_created_at, result_stale, stale_reason,
parameter_base_version_id, visualization_session_id, point_id,
x_mm, y_mm, z_mm, stiffness_n_per_mm, design_surface_error_mm,
execution_surface_error_mm, computed_actual_thickness_mm,
execution_radial_depth_mm
```

含完整点表但标记 stale 的当前结果仍可查看和导出，表格与 CSV 必须显著包含 `result_stale`/`stale_reason`；没有完整当前点表时才禁用导出。历史 result version 仅显示可用元数据。由于当前系统不保证保留历史完整点表，v1 不承诺历史 CSV 重放。预测状态与 Unity preview 状态必须独立显示：Unity warning/invalidated 不得使一个仍有效的 prediction 在结果分析中被伪装成计算失败。

## 7. 模块边界

新增或收敛的 UI 模块保持单向依赖：

```text
ui/workbenchShellView          → shell layout / command descriptors / status bar
ui/workbenchTokens             → tokens and icon names
ui/graphPresentation           → read-only graph projection
ui/inspectorPresentation       → tab and selected-object view model
ui/unityOperatorView           → step/HUD/status projection
ui/diagnosticsPresentation     → DiagnosticItem projection and navigation descriptors
ui/vmErrorResultAnalysis       → table rows, summaries and CSV serialization
```

这些模块不直接调用 backend、Unity 或 executor。既有 event binding 与 command handler 是唯一副作用边界；它们接受 UI command descriptor 后仍调用原有 handler。`app.js` 可继续作为组合根，但每个 loop 必须收敛相应重复渲染分支，不能制造并行的第二套 UI。

## 8. 五个 Loop

1. **L1 / P0：基线、边界、fixture 与规格**。固定 v0 基线，补齐展示层和数据不变性 fixture，建立 OpenSpec specs。
2. **L2 / P0：Shell、视觉语言、Canvas 与 Inspector**。先实现工作台壳层、token、可访问性，再实现 `GraphPresentation` 和任务化 Inspector。
3. **L3 / P1：Unity 工步、快捷操作、状态与诊断**。实现 UI 映射和已存在命令的快捷编排，补全真实状态词汇与诊断关联。
4. **L4 / P1：结果分析与 VM CSV**。实现最新结果表、渐进披露的附加列和确定性 CSV。
5. **L5 / P0：集成验证、Unity 人工矩阵与证据**。完成跨区旅程、数据不变性比较、可访问性/i18n/窄屏和真实 Unity 证据。

每个 loop 的固定闭环是：先写失败测试/fixture → 最小纵向实现 → 自动化回归 → 浏览器与 Unity 人工证据 → 更新任务和验证记录 → 形成可回退检查点/变更记录（本 change 不提交）。若任一步要求契约变更，立即停止并移交。

## 9. 测试与验收策略

### 自动化

- `GraphPresentation`：三节点投影、外部边、canonical selection、内部边隐藏、旧流程回退、无副作用。
- Shell：布局持久化、可见范围、窄屏/高缩放、键盘 splitter、ARIA、图标 accessible name 和中英文资源。
- Inspector：Process/VM/Logic 的页签集合及 selection 一致性。
- Unity：基于既有 adapter/guard 的步骤文案、禁用原因、warning/timeout/invalidated 映射和快捷操作停止条件。
- 结果分析：字段语义、默认排序、null/旧数据、文件名和 CSV 稳定列。

### 不变性与人工证据

每个 loop 比较改造前后的 wall-error request/response 处理、GeometryArtifact JSON、snapshot 和 Unity adapter payload；任何变化都属于失败。真实 Unity build 的人工矩阵至少覆盖：参数化单 VM、导入 TriDexel、上游 VM computation-only、完整 TriDexel 交接、Prepare 后切换 VM、callback timeout、warning/recovery、VM1→VM4 顺序与重复 preview。

没有 protocol-level idle evidence 时，验收只允许结论“状态诚实呈现”，不允许结论“Unity runtime 已稳定”。

## 10. 迁移与回退

每个 loop 形成独立可回退检查点/变更记录（本 change 不提交）；v0 基线不被覆盖或归属为 v1。先落地无副作用 view model 和视觉壳层，再逐步替换 renderer；未支持的节点类型回退为既有原子卡片。若 projection、Inspector、快捷操作或 CSV 导致状态/请求/契约差异，回退对应 UI loop，而不是在本 change 内修正计算或运行时协议。
