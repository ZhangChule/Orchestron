# 工业工作台 UX 重设计 v1：OpenSpec 设计

## Context

本 change 建立在 `workflow-platform-information-architecture-ui-redesign-v0` 已有工作台分区、splitter、布局持久化和初步 UI 模块化之上。当前工作区允许 v0/v1 的未提交改动并存；本 change 不吸收、覆盖、回退或错误归属无关改动，也不在本轮提交。

用户心智模型与真实运行时模型需同时成立：

```text
用户看到：一个 WTC 工艺节点
运行时保留：processInput → process → processOutput
```

Unity 是 workflow 的可视化消费端，不是计算服务。命令发送、fixed settle、completed callback 与 PlayerLoop idle 是不同事实；本 change 不改变该边界，只使其可见、可定位、不可误读。

[industrial-workbench-v2.html](../../mockups/245-1783917360/industrial-workbench-v2.html) 是本 change 的视觉与交互验收参考。它约束区域职责、信息层级、主操作和结果视图，不把静态示例中的数值、搜索框或“更多”菜单扩展为未经定义的运行时功能。

## Goals

1. 建立浅色 Workflow/数据区与深色 Unity 场景区并置的混合工业工作台。
2. 统一命令层级、图标、排版、状态词汇和低铬视觉语言，减少嵌套表单感。
3. 以只读展示映射统一 Process、Logic、VM 的画布表达，同时保持真实流程图不变。
4. 使 Bottom Inspector 始终解释当前选择对象，并把 VM 预测结果引导至项目内结果分析视图。
5. 将 Unity 操作表达为真实工业工序和可验证状态，不误报稳定。
6. 提供可定位的诊断、当前 VM 最新预测误差表与 CSV 导出。
7. 以少量直接、独立验证的任务收敛到伴随稿，不改变计算或协议。

## Non-Goals

- 不修改后端计算、厚度/误差语义、GeometryArtifact/snapshot、executor、process app 或 Unity Build/C#。前端可以消费已声明的 Unity Preview Operation Bridge v2，但不实现或修复 bridge 本身。
- 不通过 UI 修复 Unity timeout、callback 归属、artifact stale 或 idle 协议缺口。
- 不建设任意 dock engine、前端框架迁移、默认专家三节点展开或未有 bridge 支持的三维控制。
- 不实现通用 Process 结果包、Process 导出、adapter registry、外部后处理执行或历史完整点表导出。

## Decisions

### D1. 工作台映射而非 IDE 复制

顶层由 Top Command Bar、固定 Workflow Nodes Sidebar、Canvas Editor、Unity Secondary Sidebar、Bottom Panel 和 Status Bar 组成。Activity Bar 只在它能切换独立主侧栏视图时才有意义；本工作台的运行、产物和诊断已分别归属顶部命令栏与 Bottom Panel，因此不保留装饰性的四图标 Activity Bar。Bottom Panel 是底部容器，固定包含 Inspector、事件日志、数据流和 Unity 诊断等同级 tab；Bottom Inspector 是其中用于当前对象解释的默认 tab，而不是另一套独立面板。各区域只承担其职责；全局状态简洁呈现，局部 session/diagnostic/detail 不跨区域重复。

Canvas selection 始终更新 Inspector 的目标数据，但不得强制把正在阅读诊断的用户切回 Inspector；用户主动打开 Inspector 或“检查所选对象”时，才切换至该 tab。

节点库中的 Process、四类 Logic 与 Virtual Machining 都使用同一可拖拽模板语法：图标、名称与一行角色摘要。拖入 Process 时底层仍创建真实 `processInput → process → processOutput`；拖入 Logic 或 VM 时创建一个真实原子节点。节点库底部是唯一的拖拽说明，Canvas 卡片和空画布不重复解释创建机制。

已有左/右/底部 splitter、折叠和持久化保留，并补齐可见 sash、键盘与 ARIA 语义。不会实现任意拖拽 docking。

### D2. 低铬、可访问视觉语言

使用共享的 surface、spacing、typography、control、status 和 focus token。正文保持 12–14px，低于 11px 仅限 HUD/罕见 caption；统一本地线性图标。一个区域只保留一个主要操作，维护/恢复操作进入独立入口。颜色、图标和文本共同表达状态。

### D3. `GraphPresentation` 是只读展示映射

`GraphPresentation` 从真实 `nodes`、`edges`、`groupId`、状态摘要和当前 selection 派生卡片与边，不写回 WorkflowState、不生成持久 node id、不改变 snapshot 或 executor。

- 同 group 的 process input/process/output 映射为一个复合 Process Card，canonical node 为真实 `process`。
- 外部入边映射到真实 `processInput` 对应的复合卡片输入端口；外部出边从真实 `processOutput` 对应的输出端口发出；内部边默认隐藏。
- Process、Logic、VM 具有相同卡片尺度与布局；角色差异仅通过图标、窄色轨和一行摘要表达。
- 该渐进披露规则仅约束 Canvas 图卡：图卡只承载类型、名称、一行摘要、证据状态和端口；Process 额外保留仅用于切换 Inspector 页签的微流程。模型版本、厚度、预览、误差点、文件、工艺与刀具参数 SHALL 在 Bottom Inspector 中只读呈现，不得挤入图卡。VM 的 Configure 对话框是既有编辑入口，不因本规则删减、迁移或重排其配置控件。
- 点击 Process 微流程仅切换 Inspector 输入/过程/输出页签；选择、配置、运行、右键和删除仍落到 canonical process。

### D4. Inspector 与选择对象一一对应

| 选择 | 页签 | v1 内容 |
| --- | --- | --- |
| Process | 概览、输入、过程、输出 | 真实 I/O、参数、运行/结果/artifact 摘要、谱系与只读技术详情 |
| VM | 概览、参数、预测结果、Unity 会话 | 预测、输入实体、当前结果入口、session 与 guard 原因 |
| Logic | 概览、条件、I/O 摘要 | 条件、路径和影响 |

Process 在 v1 不导出。VM 的预测结果页跳转至“结果分析”。Canvas 选中对象与 Inspector 目标必须由同一 canonical selection 派生，防止 VM/Process 错配。

### D5. Unity 以工业步骤和证据表达

Unity 区展示：

```text
工艺求解 → 输入实体准备 → 场景复核 → 仿真加工 → TriDexel 实体归档
```

Unity 区只有一个主操作“执行预览工序”；维护与恢复动作收纳在折叠入口。HUD 显示 selected VM、result、输入 artifact、当前 scene/session 事实、厚度摘要和设计面误差图例。状态文案严格区分命令发送、等待/接收 completed、前端状态更新、idle 未确认、warning/invalidated/timeout。无协议级 idle 事件时，禁止显示 Ready 或 Stable；原始日志、详细 guard 原因和历史 artifact 下沉到 Bottom Inspector 或 Diagnostics。

“技术快捷操作 · 执行预览工序”只从当前 VM 已有最新预测开始，复用 guard/queue/handler，不会自动重新运行预测。旧 Unity build 兼容链路为 `ResetToInitialScene → ImportTriDexelImage / LoadWorkpieceAndTool → StartMachiningJob`，但导入只可显示为“命令已发送、内部未确认”。operation-v1 链路为 `PrepareSceneInput → UnitySceneInputReady → StartMachiningJob → UnityMachiningCompleted`，前端只在严格匹配的 `UnitySceneInputReady` 后启动加工。误差云图是 Unity job 的临时资源，网页不发送单独 clear/apply/show 命令。

每个命令在没有现有完成证据时只能显示“已发送/未内部验证”，不能把 reset、import 或 `SendMessage` 返回显示为步骤完成。若既有 guard 在起始阶段拒绝，快捷操作立即停止并显示 guard 原因。若加工已启动并收到 completed callback，既有 artifact capture 仍可执行；捕获后若无 idle 协议证据，最终状态为“artifact 已捕获，Unity idle 未确认”，快捷操作到此结束且不自动开始下一 preview。warning、invalidated 或无 callback timeout 仍会停止后续步骤。

### D6. 诊断与 VM 结果分析是前端派生视图

`DiagnosticItem` 从既有事件、run output、dataflow、Unity 状态和 guard 原因派生，可关联 run/node/group/session/artifact、证据、建议动作与导航目标；不修改 event schema。

“结果分析”是工作台内独立视图，首版为“误差结果表”。它只读取当前 VM 最新 `wallErrorPoints`，默认列为测点 ID、预测后端 X/Y/Z 坐标（mm）与设计面误差（mm）；它不将这些坐标表述为 Unity 世界坐标。严格格式为 `K<k>_J<j>_I<i>` 的点按 I、J、K 数值升序显示；不符合格式的历史点排在最后并保持后端原始顺序。更多列按需显示执行面误差、推导实际厚度、执行径向切深和刚度。

唯一用户可见导出为 CSV：

```text
<workflow>__<vm-node>__wall-error__<result-version>__<timestamp>.csv
```

它从 prediction result 导出，绝不使用 Unity machining payload 的坐标。历史版本若没有完整点表，只展示元数据，不承诺历史导出。

### D7. 模块边界和副作用边界

新增展示模块：`workbenchShellView`、`workbenchTokens`、`graphPresentation`、`inspectorPresentation`、`unityOperatorView`、`diagnosticsPresentation`、`vmErrorResultAnalysis`。模块只接收只读输入并输出 view model、DOM 模型或 command descriptor；既有 event binding/handler/runtime/Unity adapter 是唯一副作用边界。`app.js` 保持组合根，逐步删除重复渲染分支。

## 直接优先级

按伴随稿的可见缺口直接推进：先完成当前 VM 的“结果分析 → 误差结果表 → CSV”，再收敛固定节点侧栏、标题栏的信息层级与线性图标，随后把 Unity 区压缩为五阶段证据和一个主操作，并实现可定位 Problems 诊断。最后一次性回归跨视图选择、数据不变性、i18n、可访问性和窄屏。

每项只采用“失败测试或 fixture → 最小实现 → 自动化回归 → 必要时一次人工核验”。不使用 Loop、固定时长或人工 Gate 作为进入条件；遇到计算或 Unity runtime 契约问题时，记录为外部依赖并转交相应 change。

## Risks and External Dependencies

- **混合未提交工作区**：当前工作区可并存 v0/v1，但不得覆盖、回退或将无关改动归属为本 change。
- **Unity 事件不充分**：UI 只能显示未确认和恢复路径；若需要正向“可安全下一次 preview”许可，必须由 runtime change 提供带 session identity 的协议事件。
- **展示投影回归真实图行为**：用 process 三节点、外部边、选择、删除组、布局和 snapshot fixture 保护。
- **视觉重构造成裁切/可访问性退化**：在一次结束前验证中覆盖窄屏、高缩放、键盘、ARIA、i18n。
- **CSV 语义漂移**：只从 `wallErrorPoints` 导出，严格区分设计面/执行面误差和推导厚度。
