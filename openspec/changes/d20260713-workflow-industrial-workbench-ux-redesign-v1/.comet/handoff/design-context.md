# Comet Design Handoff

- Change: d20260713-workflow-industrial-workbench-ux-redesign-v1
- Phase: design
- Mode: compact
- Context hash: 8d102aeb381b3c2d09b98830ae8b32a02777fef03b639e9599f91ed155d19f9e

Generated-by: comet-handoff.sh

OpenSpec remains the canonical capability spec. This handoff is a deterministic, source-traceable context pack, not an agent-authored summary.

## openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/proposal.md

- Source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/proposal.md
- Lines: 1-50
- SHA256: 51bae89cb35c28356c2816fa825308e677f87b92bf9b009a603bd1cfb4aafd85

```md
# 工业工作台 UX 重设计 v1（2026-07-13）

## Why

现有工作流平台已具备节点运行、Unity 预览、可调整区域和初步 Bottom Panel，但其信息仍像密集表单与嵌套卡片的拼接：命令层级不清、节点视觉差异过大、Unity 状态容易被“Ready”类文案误读，VM 的预测结果也缺少项目内可审查的后处理视图。

本 change 在不改变计算或协议的前提下，将已有能力组织为面向工艺工程师的混合工业工作台：Canvas 负责编排，Unity 区负责受约束的工业工序，Bottom Inspector 负责当前对象、诊断与解释，“结果分析”负责当前 VM 的误差表与 CSV 导出。

## What Changes

- 建立以 VS Code workbench 部件职责为参考的混合工程控制台：顶部命令栏、活动入口/主侧栏、Canvas、Unity 次级侧栏、Bottom Inspector 和状态栏各自承担稳定职责；保留已有左/右/底部 splitter、折叠和布局持久化，不建设完整 dock engine。
- 收敛视觉语言：低铬表面、统一线性图标、可访问标签、稳定排版与间距；浅色 Workflow/数据区与深色 Unity 场景区并置。状态色只表达已知事实与风险。
- 新增只读“界面视图模型”：运行时仍保存 `processInput → process → processOutput`，但默认 Canvas 将其投影为一个与 Logic/VM 同尺度的复合 Process Card；外部边、canonical selection 与既有命令保持真实语义。
- 根据当前 selection 呈现 Bottom Inspector：Process 使用概览/输入/过程/输出；VM 使用概览/参数/预测结果/Unity 会话；Logic 使用概览/条件/I/O 摘要。
- 将 Unity 操作呈现为工业步骤，并提供“技术快捷操作 · 执行预览工序”。它复用既有 guard、命令队列与 handler，逐步反馈事实；不得把 command/settle/completed 描述为 runtime stable。
- 新增可定位的前端诊断展示，以及工作台内“结果分析 → 误差结果表”。首版只查看和导出当前 VM 最新预测点表，导出为命名稳定的 CSV。
- 用五个可回退的 Loop Engineering 阶段完成实施与证据收集，避免过度拆分或一次性重构。

## Scope and Non-Goals

本 change 仅修改 `workflow_platform/frontend/**` 中的 UI shell、展示映射、样式、交互、前端 CSV 导出及对应测试/文档。

- 不修改 `/prediction/wall-error`、后端数值模型、厚度/误差语义、GeometryArtifact/snapshot 契约、`process_apps/**`、Unity Build、Unity bridge 或 workflow executor。
- 不修复 Unity 生命周期协议本身。timeout、completed event 归属、真实 idle 确认、artifact stale 传播等 runtime 问题继续由 `workflow-tridexel-geometry-dataflow` 负责；本 change 只如实呈现已有证据。
- 不迁移前端框架，不新建前端状态库，不重写执行器。
- 不实现任意 dock engine、默认专家模式三节点展开，或没有 Unity bridge 支持的相机、剖切、测量、点选、刀轨显隐等三维能力。
- v1 不实现 Process Result Package、通用 Process 导出、后处理 adapter registry 或历史完整结果点表导出。

## Capabilities

### New Capabilities

- `industrial-workbench-shell`: 工业工作台的信息架构、布局保持、命令层级、视觉 token、图标、可访问性和全局状态表达。
- `workflow-canvas-node-presentation`: 原子节点与复合工艺节点的统一画布呈现、外部边映射、选择和任务化 Inspector。
- `virtual-machining-operator-console`: 既有 Unity 预览能力的工业工步 UI、状态词汇、HUD、误差场摘要、技术快捷操作和恢复入口。
- `workflow-diagnostics-and-vm-result-analysis`: 前端派生诊断、可定位错误信息、项目内 VM 误差结果表和当前预测 CSV 导出。

### Modified Capabilities

- 无。仓库尚无需修改的已归档主 capability；本 change 仅新增上述 delta specs。

## Impact

- 主要影响 `workflow_platform/frontend/index.html`、`styles.css`、`app.js`、既有 `ui/**` 与新增的纯展示模块/测试。任何 runtime 模块只能提供只读展示适配，不能改变计算或执行语义。
- `workflow-platform-information-architecture-ui-redesign-v0` 的未提交前端工作树是固定、只读基线；v1 开始实现前必须记录其可复现基线与文件归属，且不得混合提交。
- Unity idle 等协议性依赖没有被本 change 解决时，界面必须显示“未确认”并给出证据，而不是提供错误的继续执行许可。

## Why This Remains One Change

工作台壳层、节点表达、Inspector、Unity 工序、诊断和 VM 结果分析共享同一套 selection、状态词汇、布局与命令归属。拆开会形成彼此不可用的中间界面。为避免过度拆分，本 change 使用五个明确退出条件的工程 loop；数值计算与 Unity runtime 协议保持为独立 change。
```

## openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/design.md

- Source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/design.md
- Lines: 1-116
- SHA256: 8a08408c6eae7a3f5f8742c60a615af819e0e453748b0e568dfa994f73f5f95e

[TRUNCATED]

```md
# 工业工作台 UX 重设计 v1：OpenSpec 设计

## Context

本 change 建立在 `workflow-platform-information-architecture-ui-redesign-v0` 已有工作台分区、splitter、布局持久化和初步 UI 模块化之上。v0 是未提交但固定、只读的实施基线；v1 不吸收、覆盖或提交其中的变更。

用户心智模型与真实运行时模型需同时成立：

```text
用户看到：一个 WTC 工艺节点
运行时保留：processInput → process → processOutput
```

Unity 是 workflow 的可视化消费端，不是计算服务。命令发送、fixed settle、completed callback 与 PlayerLoop idle 是不同事实；本 change 不改变该边界，只使其可见、可定位、不可误读。

## Goals

1. 建立浅色 Workflow/数据区与深色 Unity 场景区并置的混合工业工作台。
2. 统一命令层级、图标、排版、状态词汇和低铬视觉语言，减少嵌套表单感。
3. 以只读展示映射统一 Process、Logic、VM 的画布表达，同时保持真实流程图不变。
4. 使 Bottom Inspector 始终解释当前选择对象，并把 VM 预测结果引导至项目内结果分析视图。
5. 将 Unity 操作表达为真实工业工序和可验证状态，不误报稳定。
6. 提供可定位的诊断、当前 VM 最新预测误差表与 CSV 导出。
7. 用五个可回退 loop 交付，不改变计算或协议。

## Non-Goals

- 不修改后端计算、厚度/误差语义、GeometryArtifact/snapshot、executor、process app、Unity Build 或 Unity bridge。
- 不通过 UI 修复 Unity timeout、callback 归属、artifact stale 或 idle 协议缺口。
- 不建设任意 dock engine、前端框架迁移、默认专家三节点展开或未有 bridge 支持的三维控制。
- 不实现通用 Process 结果包、Process 导出、adapter registry、外部后处理执行或历史完整点表导出。

## Decisions

### D1. 工作台映射而非 IDE 复制

顶层由 Top Command Bar、Activity/Primary Sidebar、Canvas Editor、Unity Secondary Sidebar、Bottom Panel 和 Status Bar 组成。Bottom Panel 是底部容器，固定包含 Inspector、事件日志、数据流和 Unity 诊断等同级 tab；Bottom Inspector 是其中用于当前对象解释的默认 tab，而不是另一套独立面板。各区域只承担其职责；全局状态简洁呈现，局部 session/diagnostic/detail 不跨区域重复。

Canvas selection 始终更新 Inspector 的目标数据，但不得强制把正在阅读诊断的用户切回 Inspector；用户主动打开 Inspector 或“检查所选对象”时，才切换至该 tab。

已有左/右/底部 splitter、折叠和持久化保留，并补齐可见 sash、键盘与 ARIA 语义。不会实现任意拖拽 docking。

### D2. 低铬、可访问视觉语言

使用共享的 surface、spacing、typography、control、status 和 focus token。正文保持 12–14px，低于 11px 仅限 HUD/罕见 caption；统一本地线性图标。一个区域只保留一个主要操作，维护/恢复操作进入独立入口。颜色、图标和文本共同表达状态。

### D3. `GraphPresentation` 是只读展示映射

`GraphPresentation` 从真实 `nodes`、`edges`、`groupId`、状态摘要和当前 selection 派生卡片与边，不写回 WorkflowState、不生成持久 node id、不改变 snapshot 或 executor。

- 同 group 的 process input/process/output 映射为一个复合 Process Card，canonical node 为真实 `process`。
- 外部入边映射到真实 `processInput` 对应的复合卡片输入端口；外部出边从真实 `processOutput` 对应的输出端口发出；内部边默认隐藏。
- Process、Logic、VM 具有相同卡片尺度与布局；角色差异仅通过图标、窄色轨和一行摘要表达。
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
工艺求解 → 输入实体准备 → 场景与误差场复核 → 仿真加工任务 → TriDexel 实体归档 → 下游交接
```

HUD 显示 selected VM、session、result、输入/输出 artifact、prepared scene owner、厚度摘要和设计面误差图例。状态文案严格区分命令发送、等待/接收 completed、前端状态更新、idle 未确认、warning/invalidated/timeout。无协议级 idle 事件时，禁止显示 Ready 或 Stable。

“技术快捷操作 · 执行预览工序”只从当前 VM 已有最新预测开始，复用 guard/queue/handler，依次执行校验、重置/导入、清云、应用云图、加工、等待回调和捕获 artifact。它不会自动重新运行预测。

每个命令在没有现有完成证据时只能显示“已发送/未内部验证”，不能把 reset、import、clear 或 apply 的 `SendMessage` 返回显示为步骤完成。若既有 guard 在起始阶段拒绝，快捷操作立即停止并显示 guard 原因。若加工已启动并收到 completed callback，既有 artifact capture 仍可执行；捕获后若无 idle 协议证据，最终状态为“artifact 已捕获，Unity idle 未确认”，快捷操作到此结束且不自动开始下一 preview。warning、invalidated 或无 callback timeout 仍会停止后续步骤。它不是新 job 或新 bridge 协议。

### D6. 诊断与 VM 结果分析是前端派生视图
```

Full source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/design.md

## openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/tasks.md

- Source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/tasks.md
- Lines: 1-54
- SHA256: 16946ec23361ffee786155ce37bc664267719017cbc9b5659d391137b359fbe9

```md
# 工业工作台 UX 重设计 v1：五阶段 Loop Engineering 实施清单

> 固定边界：不修改后端计算、wall-error 语义、GeometryArtifact/snapshot 契约、workflow executor、process app、Unity Build 或 Unity bridge。任何任务发现需要改变这些边界时，立即停止本 change 并转交相应 runtime/new change。
>
> 固定闭环：先写失败测试或 fixture → 最小纵向实现 → 自动化回归 → 浏览器/Unity 人工证据 → 更新本清单与记录 → 一个可回退提交。不得把 v0 现有未提交变更混入 v1 提交。

## 1. Loop 1 / P0：基线、边界、fixture 与规格

- [ ] 1.1 固定并记录 `workflow-platform-information-architecture-ui-redesign-v0` 的可复现基线、文件归属和现有已知问题；确认 v1 不覆盖或提交其未提交改动。
- [x] 1.2 创建并审阅四个新增 delta specs：工作台 shell、画布节点展示、VM 操作员控制台、诊断与 VM 结果分析。
- [ ] 1.3 建立数据不变性 fixture：wall-error 请求/结果处理、GeometryArtifact JSON、snapshot、Unity adapter payload 和关键状态词汇的基线比较。
- [ ] 1.4 建立最小 workflow fixture：Process 三节点/外部边、Logic/VM 原子节点、选择、组删除、布局、snapshot 恢复与多 VM 状态。
- [ ] 1.5 记录宽屏/窄屏、高缩放、中文/英文、键盘和真实 Unity 人工矩阵的验收表；已知 runtime 不稳定性不得记为 UI 成功。

**退出条件：** v0/v1 边界可追溯；已有前端测试通过；四个 specs 与本设计一致；不变性比较能阻止计算/契约漂移。

## 2. Loop 2 / P0：Shell、视觉语言、Canvas 与 Inspector

- [ ] 2.1 收敛 token、图标、字号、间距、状态色和焦点态；删除未定义 token、无意义嵌套边框和密集微型按钮。
- [ ] 2.2 重组 Top Command Bar、活动入口、编辑区、Unity 侧栏、Bottom Inspector 与状态栏，保留 splitter/折叠/持久化；补齐键盘、ARIA、tooltip 和完整中英文资源。
- [ ] 2.3 实现只读 `GraphPresentation`，将真实 Process 三节点投影为复合卡片，正确映射外部边与 canonical selection，不改变真实 graph、snapshot 或自动布局输入。
- [ ] 2.4 实现等尺度 Process/Logic/VM 卡片、可访问 Canvas 视口和任务化 Inspector；Process 为概览/输入/过程/输出，VM 为概览/参数/预测结果/Unity 会话。
- [ ] 2.5 回归混排流程、连线、右键/双击配置、删除组、布局、snapshot、fit/pan/zoom、窄屏/长流程；验证 Process 微流程只切 Inspector tab，不改变 selection 或命令。

**退出条件：** 工程师可区分命令、编排、Unity、诊断和恢复；画布默认只显示一个工艺卡片而运行时三节点不变；宽/窄屏与键盘访问可用。

## 3. Loop 3 / P1：Unity 工步、快捷操作、状态与诊断

- [ ] 3.1 建立 Unity 工步/HUD/legend view model，展示工艺求解、输入实体、场景与误差场、加工、TriDexel 归档、下游交接及真实 artifact/session 归属；确认无 bridge 的三维控制不出现为功能。
- [ ] 3.2 实现“技术快捷操作 · 执行预览工序”，仅编排已有 guard、队列与 handler，不自动重算预测；逐步反馈校验、导入、清云、应用云、加工、回调与捕获，并覆盖起始 guard 拒绝与中途停止。
- [ ] 3.3 替换乐观 Ready 文案，统一 command/callback/front-end update/idle unknown/warning/invalidated/timeout 的证据化状态，并分离正常工步与维护恢复操作；回调捕获 artifact 后仍如实报告 idle 未确认。
- [ ] 3.4 实现只读 `DiagnosticItem`、筛选和跳转，回归参数化、导入 TriDexel、上游 VM、切换已准备场景、warning/recovery、timeout 与 snapshot 重新准备。
- [ ] 3.5 在真实 Unity build 执行多 VM 顺序、跳序、重复 preview 和恢复人工矩阵；无协议级 idle 证据时不得标记稳定完成。

**退出条件：** Unity 区成为可追溯的工业操作界面，快捷操作不越过 guard，诊断能定位对象，任何未确认状态均如实表达。

## 4. Loop 4 / P1：结果分析与 VM CSV

- [ ] 4.1 在工作台建立“结果分析 → 误差结果表”视图，严格绑定当前 VM 最新 `wallErrorPoints` 与 prediction 元数据，预测状态和 Unity 状态独立显示。
- [ ] 4.2 实现默认五列、绝对设计面误差排序、摘要和“更多列”；明确执行面误差、推导厚度、径向切深、刚度的来源与单位。
- [ ] 4.3 实现确定性 CSV：固定命名、稳定 machine columns、null/旧数据处理；坐标必须来自预测结果而非 Unity payload。
- [ ] 4.4 回归没有结果、stale/unknown、历史元数据但无点表、导出失败和大数据量的空状态/提示；不新增 Process 导出或 adapter registry。

**退出条件：** 用户可在项目内审阅并导出当前 VM 最新预测误差表；CSV 语义可追溯且导出不改变 WorkflowState 或计算结果。

## 5. Loop 5 / P0：集成验证、交付证据与 Comet 交接

- [ ] 5.1 运行全部前端 unit/DOM/回归测试，补齐展示投影、i18n、键盘/ARIA、窄屏和 CSV 自动化覆盖。
- [ ] 5.2 执行数据不变性对比，确认 wall-error、结果处理、GeometryArtifact、snapshot 与 Unity payload 没有语义漂移。
- [ ] 5.3 按人工矩阵验证工程师旅程：编排、配置 Process/Logic/VM、运行、Inspector、Unity 工步、诊断、结果分析、CSV 与 snapshot 恢复。
- [ ] 5.4 单独记录真实 Unity 多 VM preview 的成功、未确认和失败证据；将协议缺陷链接到 `workflow-tridexel-geometry-dataflow`，不在本 change 中关闭。
- [ ] 5.5 更新验证报告、未解决 Gate 和 change 文档；所有已勾选任务均附自动化或人工证据后，才进入 `/comet-verify`。

**退出条件：** 所有可控 UX 场景具备证据；无计算/数据/协议回归；外部 Unity runtime 风险被准确记录而非视觉掩盖。
```

## openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/industrial-workbench-shell/spec.md

- Source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/industrial-workbench-shell/spec.md
- Lines: 1-109
- SHA256: 05be684972a10049a63e6f982fc91f70c77be9529ee9aeca9e1cd92eae241413

[TRUNCATED]

```md
# industrial-workbench-shell Specification

## Purpose

定义工作流平台的混合工业工作台壳层、视觉语言、命令层级、可调布局与全局状态表达，不改变 workflow、计算或 Unity 的运行时语义。

## ADDED Requirements

### Requirement: 混合工业工作台分区

系统 SHALL 将工作区组织为顶部命令栏、活动入口/主侧栏、主编辑区、Unity 次级侧栏、Bottom Panel 与全局状态栏。浅色编辑/数据区和深色 Unity 场景区 SHALL 使用一致但可区分的视觉 token。每个区域 SHALL 具有稳定职责，区域之间不得通过重复同一状态来充当导航。

#### Scenario: 工作流编辑上下文

- **GIVEN** 用户打开一个 workflow
- **WHEN** 工作台渲染完成
- **THEN** Canvas 是编排与选择的主区域，Unity 区是预览操作区域，Bottom Panel 是当前对象/诊断区域
- **AND** 顶部只显示全局高频命令与连接/语言事实，不将节点配置表单堆入顶部

### Requirement: Bottom Panel 与当前对象检查器

系统 SHALL 将 Bottom Panel 作为单一底部容器，其中 Inspector、事件日志、数据流和 Unity 诊断为同级 tab。Inspector SHALL 是当前 selection 的默认检查视图，但 selection 更新 SHALL 不强制中断用户正在阅读的其他 Bottom Panel tab。

#### Scenario: 选择节点时用户正在阅读诊断

- **GIVEN** 用户正在 Bottom Panel 的 Unity 诊断 tab 中查看事件
- **WHEN** 用户在 Canvas 中选择另一个 VM
- **THEN** Inspector 的目标数据更新为该 VM
- **AND** 当前 Bottom Panel tab 仍保持 Unity 诊断
- **AND** 用户打开 Inspector 或选择“检查所选对象”后，看到该 VM 的检查内容

#### Scenario: Unity 状态不在全局栏重复细节

- **GIVEN** 当前 VM 的 Unity runtime 状态为 idle 协议未确认
- **WHEN** 工作台显示该风险
- **THEN** 状态栏可以显示简短风险事实
- **AND** 具体 session、证据与建议动作仅在 Unity 区或 Bottom Panel 中显示

### Requirement: 保持可调整而非任意 dock

系统 SHALL 保留已有左、右、底部区域的拖拽调整、折叠与布局持久化能力。系统 SHALL 不引入任意 tab 拖放、浮动面板或完整 dock layout engine。

#### Scenario: 调整工作台区域

- **GIVEN** 用户已保存一个布局偏好
- **WHEN** 用户拖动左、右或底部 splitter 后重新加载页面
- **THEN** 对应区域大小按既有持久化规则恢复
- **AND** Canvas、Unity 区和 Bottom Panel 仍可访问

#### Scenario: 键盘访问 splitter

- **GIVEN** 键盘用户将焦点置于 splitter
- **WHEN** 使用支持的键盘调整方式改变尺寸
- **THEN** splitter 更新其可访问数值状态
- **AND** 焦点和可见内容不丢失

### Requirement: 低铬视觉语言与图标规则

系统 SHALL 使用共享的 surface、spacing、typography、control、status 与 focus token。正文 SHALL 不小于 12px，常规正文目标为 13–14px；9–10px 仅限 HUD 或罕见 caption。系统 SHALL 使用本地、统一的线性图标，并为仅图标按钮提供 accessible name 和 tooltip。

#### Scenario: 显示常规工作台区域

- **GIVEN** 用户浏览节点库、Canvas、Inspector 或诊断面板
- **WHEN** 区域未处于浮层或节点上下文
- **THEN** 层级主要由留白、分隔线、标题和选中态表达
- **AND** 不以连续嵌套圆角卡片或小型按钮堆叠表达信息

#### Scenario: 显示工业主操作

- **GIVEN** Unity 区存在可执行的预览工序
- **WHEN** 用户查看 Unity 区标题行
- **THEN** 主操作以图标加文字的方式出现
- **AND** 维护/恢复操作不与该主操作并列争夺层级

### Requirement: 命令按作用域归属

系统 SHALL 将命令分为全局、画布、节点、Unity 工步和维护/恢复五类。UI 只能改变命令的呈现与入口；调用目标仍 SHALL 是既有 command handler 和 guard。

#### Scenario: 选择节点后操作

```

Full source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/industrial-workbench-shell/spec.md

## openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/virtual-machining-operator-console/spec.md

- Source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/virtual-machining-operator-console/spec.md
- Lines: 1-114
- SHA256: 4f7c32eb5d5da948ab49f505b6559da69c373692f664acea7a99e69fb9874856

[TRUNCATED]

```md
# virtual-machining-operator-console Specification

## Purpose

定义既有虚拟加工与 Unity 预览能力的工业操作员 UI。该 capability 只重组已有前端命令、guard、session 和状态事实；不新增 Unity bridge 命令、不改变计算或宣称不存在的 runtime 稳定性。

## ADDED Requirements

### Requirement: Unity 工业步骤映射

系统 SHALL 将当前 VM 的已有事实映射为以下工业步骤：工艺求解、输入实体准备、场景与误差场复核、仿真加工任务、TriDexel 实体归档、下游交接。每步 SHALL 显示当前事实、阻塞原因或已有产物，而不是仅显示装饰性进度。

#### Scenario: 预测已完成但未准备场景

- **GIVEN** VM 已有最新预测结果，且当前 Unity scene 未准备
- **WHEN** 用户查看 Unity 区
- **THEN** 工艺求解显示为已有结果，输入实体准备显示为当前或待执行步骤
- **AND** 仿真加工任务不显示为已完成或稳定

#### Scenario: 已捕获 TriDexel 输出

- **GIVEN** 既有前端流程已收到有效完成事件并捕获 TriDexel artifact
- **WHEN** Unity 区刷新
- **THEN** 实体归档显示输出 artifact 的可用事实和来源 session
- **AND** 下游交接只显示已有消费者或可用性，不创建新的数据契约

### Requirement: 运行时状态真实且不夸大

系统 SHALL 分别呈现命令已发送、等待 completed 回调、回调已接收、前端状态已更新、Unity idle 协议未确认、invalidated、warning、timeout 和恢复要求。系统 SHALL 不以固定等待、`SendMessage` 返回或 completed 回调替代 idle/stable 结论。

#### Scenario: 收到 completed 回调

- **GIVEN** 当前 session 已收到 Unity completed 回调
- **WHEN** UI 显示该 session
- **THEN** 文案明确为“已收到 completed 回调”或等价事实
- **AND** 若没有协议级 idle 事件，仍显示“Unity idle 协议未确认”
- **AND** 不显示“Ready for next preview”或“Stable”

#### Scenario: 加工等待超时

- **GIVEN** 前端等待 completed 的时间窗口超时且没有有效完成证据
- **WHEN** Unity 区和诊断刷新
- **THEN** 状态显示为超时/未确认并提供证据或恢复路径
- **AND** 不将 session 标为已完成或生成成功 artifact 的视觉结论

### Requirement: 技术快捷操作复用现有命令边界

系统 SHALL 提供“技术快捷操作 · 执行预览工序”。它 SHALL 从当前 VM 的已有最新预测结果开始，复用现有 guard、队列和命令 handler；它 SHALL 不自动重新计算预测，不新建后端 job，也不放宽 runtime 许可。

#### Scenario: 正常顺序执行

- **GIVEN** 当前 VM 有可用预测结果且既有 guard 允许预览
- **WHEN** 用户执行技术快捷操作
- **THEN** UI 逐步报告校验结果、实体加载/导入、旧云图清理、当前云图应用、加工启动、完成等待和 artifact 捕获
- **AND** 每一步调用既有对应 command handler

#### Scenario: 命令已发送但没有内部完成证据

- **GIVEN** 快捷操作已发送 reset、实体导入、清云或应用云图命令
- **WHEN** 尚无既有协议事件能够证明 Unity 内部完成该操作
- **THEN** 相应步骤显示“命令已发送/未内部验证”或等价事实
- **AND** 不显示“场景已可加工”或其他完成性结论

#### Scenario: 起始 guard 拒绝

- **GIVEN** 当前 VM 没有可用最新预测，或既有 preview guard 拒绝启动
- **WHEN** 用户执行技术快捷操作
- **THEN** 操作不发送任何后续 Unity 命令
- **AND** UI 显示现有 guard 的阻止原因和可用恢复路径

#### Scenario: 中途出现 warning 或 invalidated

- **GIVEN** 快捷操作在某一步收到既有 warning、invalidated、timeout 或 guard 拒绝
- **WHEN** UI 处理该状态
- **THEN** 后续自动步骤停止
- **AND** UI 保留当前证据、失败步骤和可用恢复入口
- **AND** 不尝试通过延时或重试推断运行时稳定

#### Scenario: artifact 已捕获但 idle 未确认

```

Full source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/virtual-machining-operator-console/spec.md

## openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/workflow-canvas-node-presentation/spec.md

- Source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/workflow-canvas-node-presentation/spec.md
- Lines: 1-93
- SHA256: 9fceac5eeb49dc0e64acb0c9be4bf3458586937c3cfcace75e6ead7041fabca7

[TRUNCATED]

```md
# workflow-canvas-node-presentation Specification

## Purpose

定义从既有 workflow runtime 图到统一 Canvas 节点语法和 Bottom Inspector 的只读展示映射。该 capability 不迁移或修改真实 node、edge、snapshot 或执行模型。

## ADDED Requirements

### Requirement: 复合工艺节点只读投影

系统 SHALL 将同一 `groupId` 内的真实 `processInput → process → processOutput` 映射为默认 Canvas 中一个 `ProcessGroupCard`。真实节点、内部 edge、runtime/canonical/persisted node id、snapshot 和 executor 输入 SHALL 保持不变；展示层可使用短生命周期 card key 或 DOM key。

#### Scenario: 默认显示工艺应用

- **GIVEN** workflow 中存在同一 group 的 process input、process 和 process output
- **WHEN** Canvas 生成展示图
- **THEN** Canvas 仅显示一个可操作的复合工艺卡片
- **AND** 该卡片的 canonical node 是真实 `process` 节点
- **AND** 两条内部 edge 不在默认 Canvas 中显示

#### Scenario: 投影无副作用

- **GIVEN** 同一真实 nodes 和 edges 输入被连续投影两次
- **WHEN** 对比 projection 前后的 WorkflowState、snapshot 序列化和 executor 输入
- **THEN** 它们保持不变
- **AND** 两次 projection 的卡片与边结果等价

### Requirement: 外部边和命令映射保持真实语义

系统 SHALL 把真实外部入边到 `processInput` 映射到复合卡片输入端口，并把真实外部出边自 `processOutput` 映射为复合卡片输出端口。选择、配置、运行、删除组和右键命令 SHALL 继续落到 canonical `process` 与既有 handler。

#### Scenario: 工艺输入输出连线

- **GIVEN** 一个外部节点连接到 `processInput`，且 `processOutput` 连接到下游节点
- **WHEN** Canvas 渲染该 group
- **THEN** 用户看到从上游到复合卡片、再从复合卡片到下游的两条业务边
- **AND** 连线不暴露内部三节点实现

#### Scenario: 配置复合节点

- **GIVEN** 用户双击或使用菜单配置复合工艺卡片
- **WHEN** UI 分发配置命令
- **THEN** 既有 canonical `process` 配置入口被调用
- **AND** 系统不创建新的展示节点 id 或第二个配置状态

### Requirement: 统一节点语法和渐进披露

Process、Logic 和 VM 卡片 SHALL 使用相同卡片尺度、端口、标题层级、状态位置和选中态。差异 SHALL 仅由统一图标、窄色轨和一行摘要表达；结果查看、导出和大量参数 SHALL 下沉到 Inspector 或结果分析视图。

#### Scenario: 混排节点

- **GIVEN** Canvas 同时包含 Process、Logic 与 VM
- **WHEN** 用户快速扫描流程
- **THEN** 三类节点在几何和层级上同等可读
- **AND** Process 不因真实三节点结构而形成显著更大的容器
- **AND** VM 不在节点脚部显示导出或跳转按钮

### Requirement: Inspector 与当前选择一致

系统 SHALL 用 canonical selection 生成 Bottom Inspector。选中 ProcessGroup 时页签为概览、输入、过程、输出；选中 VM 时页签为概览、参数、预测结果、Unity 会话；选中 Logic 时页签为概览、条件、I/O 摘要。

#### Scenario: 选中 VM

- **GIVEN** 用户点击 VM-03
- **WHEN** Bottom Inspector 重新渲染
- **THEN** 标题和内容都引用 VM-03
- **AND** 显示 VM 的预测/参数/Unity session 事实
- **AND** 不显示 Process 的输入、过程、输出页签或内容

#### Scenario: 点击 Process 微流程

- **GIVEN** 用户已选中 ProcessGroup
- **WHEN** 用户点击卡片内的输入、过程或输出微流程提示
- **THEN** Bottom Inspector 切换到相应页签
- **AND** canonical selection、运行时 node selection 和可用命令不改变

### Requirement: 画布视口不改变布局输入

系统 SHALL 提供可预测的 fit-to-view、缩放、平移、选中态与最小可见范围。展示投影 SHALL 不改变既有 group-aware 自动布局的真实 nodes/edges 输入或输出。

```

Full source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/workflow-canvas-node-presentation/spec.md

## openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/workflow-diagnostics-and-vm-result-analysis/spec.md

- Source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/workflow-diagnostics-and-vm-result-analysis/spec.md
- Lines: 1-125
- SHA256: 0a230f6fac68dbc3d740051d28507e9c280d56f3563fe64c2328c36d87ead117

[TRUNCATED]

```md
# workflow-diagnostics-and-vm-result-analysis Specification

## Purpose

定义前端派生诊断视图、项目内 VM 结果分析和当前预测误差表 CSV 导出。该 capability 不新增通用工艺结果包、adapter registry、后端 API 或历史结果点表契约。

## ADDED Requirements

### Requirement: 可定位的只读诊断视图

系统 SHALL 从既有事件、run output、dataflow 状态、Unity 状态和 UI guard 原因派生可定位的诊断项目。每个项目 SHALL 在可用时关联 severity、source、timestamp、run、node/group、session、artifact、evidence、建议动作和导航目标；该模型 SHALL 不改变现有 event schema。

#### Scenario: Unity 风险定位

- **GIVEN** 当前 VM 的 Unity session 报告 warning 或 idle 未确认
- **WHEN** 用户在 Bottom Panel 打开诊断
- **THEN** 用户可以看到风险来源、关联 VM/session/artifact 和已有证据
- **AND** 可以跳转到 Canvas、VM Inspector 或 Unity 区
- **AND** 未确认状态不被转换为成功诊断

#### Scenario: 按来源筛选

- **GIVEN** 诊断列表同时含 workflow、dataflow 和 Unity 项目
- **WHEN** 用户选择一个来源或严重度筛选器
- **THEN** 仅显示匹配项目
- **AND** 筛选不修改原始事件或 WorkflowState

### Requirement: 结果分析显示当前 VM 最新预测

系统 SHALL 在工作台内提供“结果分析”入口及“误差结果表”视图。该视图 SHALL 只使用当前 VM 最新预测结果的 `wallErrorPoints` 及相关元数据；prediction 状态与 Unity preview 状态 SHALL 独立显示。

#### Scenario: 打开 VM 预测结果

- **GIVEN** 用户选择一个具有最新预测结果的 VM
- **WHEN** 从 Inspector 的“预测结果”进入结果分析
- **THEN** 表头显示 VM、result version、可用运行时间/点数和预测上下文
- **AND** 表格使用工件局部坐标与设计面误差
- **AND** Unity warning 不会把仍有效的预测结果显示为计算失败

#### Scenario: 没有可用预测结果

- **GIVEN** VM 没有最新预测点表或点表已不可用
- **WHEN** 用户打开结果分析
- **THEN** 显示明确空状态、原因和返回/重新计算入口
- **AND** 不展示旧 session 的 Unity 坐标或伪造的表格数据

### Requirement: 误差表列、排序和渐进披露

误差结果表 SHALL 默认显示测点 ID、X/Y/Z 工件坐标（mm）和设计面误差（mm），并按绝对设计面误差降序排序。执行面误差、推导实际厚度、执行径向切深和刚度 SHALL 位于“更多列”或行详情中。推导实际厚度 SHALL 明确为计算派生值。

#### Scenario: 默认查看误差结果

- **GIVEN** 当前 VM 最新结果含多个 error points
- **WHEN** 用户进入误差结果表
- **THEN** 默认五列可见
- **AND** 最大绝对误差点排在前面
- **AND** 摘要显示点数、最大绝对设计面误差与平均绝对设计面误差

#### Scenario: 展开附加字段

- **GIVEN** 用户需要审查执行语义相关字段
- **WHEN** 用户选择“更多列”或行详情
- **THEN** 显示 execution surface error、computed actual thickness、execution radial depth 和 stiffness 的可用值
- **AND** 缺失或历史数据保持为空或未提供，不被任意插值

### Requirement: 当前 VM 预测 CSV 导出

系统 SHALL 提供“导出误差结果表（CSV）”动作。文件名 SHALL 为 `<workflow>__<vm-node>__wall-error__<result-version>__<timestamp>.csv`：`workflow` 与 `vm-node` 使用去除非法文件名字符、空白归一为连字符后的显示标识（为空时回退稳定 id），`timestamp` 使用 UTC `YYYYMMDDTHHmmssZ`。CSV SHALL 从 prediction result 而不是 Unity machining payload 导出。

CSV SHALL 按下列固定顺序包含 machine columns：

```text
workflow_id, run_id, vm_node_id, vm_node_label, node_result_version_id,
execution_index, model_version, result_created_at, result_stale, stale_reason,
parameter_base_version_id, visualization_session_id, point_id,
x_mm, y_mm, z_mm, stiffness_n_per_mm, design_surface_error_mm,
execution_surface_error_mm, computed_actual_thickness_mm,
execution_radial_depth_mm
```

```

Full source: openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/specs/workflow-diagnostics-and-vm-result-analysis/spec.md

