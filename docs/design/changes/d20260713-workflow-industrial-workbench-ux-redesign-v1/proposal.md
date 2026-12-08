# 工业工作台 UX 重设计 v1（2026-07-13）

## Why

现有工作流平台已具备节点运行、Unity 预览、可调整区域和初步 Bottom Panel，但其信息仍像密集表单与嵌套卡片的拼接：命令层级不清、节点视觉差异过大、Unity 状态容易被“Ready”类文案误读，VM 的预测结果也缺少项目内可审查的后处理视图。

本 change 在不改变计算或协议的前提下，将已有能力组织为面向工艺工程师的混合工业工作台：Canvas 负责编排，Unity 区负责受约束的工业工序，Bottom Inspector 负责当前对象、诊断与解释，“结果分析”负责当前 VM 的误差表与 CSV 导出。

视觉与交互验收参考为 [industrial-workbench-v2.html](../../mockups/245-1783917360/industrial-workbench-v2.html)。该文件是静态伴随稿：它定义区域职责、信息层级与用户可见动作，不定义 Unity 回调、搜索语法、示例数值或未实现菜单的运行时语义。

## What Changes

- 建立以 VS Code workbench 部件职责为参考的混合工程控制台：顶部命令栏、固定 Workflow Nodes 侧栏、Canvas、Unity 次级侧栏、Bottom Inspector 和状态栏各自承担稳定职责；不保留没有独立视图语义的 Activity Bar。保留已有左/右/底部 splitter、折叠和布局持久化，不建设完整 dock engine。
- 收敛视觉语言：低铬表面、统一线性图标、可访问标签、稳定排版与间距；浅色 Workflow/数据区与深色 Unity 场景区并置。状态色只表达已知事实与风险。
- 新增只读“界面视图模型”：运行时仍保存 `processInput → process → processOutput`，但默认 Canvas 将其投影为一个与 Logic/VM 同尺度的复合 Process Card；外部边、canonical selection 与既有命令保持真实语义。
- 根据当前 selection 呈现 Bottom Inspector：Process 使用概览/输入/过程/输出；VM 使用概览/参数/预测结果/Unity 会话；Logic 使用概览/条件/I/O 摘要。
- 将 Unity 操作呈现为工业步骤，并提供“技术快捷操作 · 执行预览工序”。它复用既有 guard、命令队列与 handler，逐步反馈事实；不得把 command/settle/completed 描述为 runtime stable。
- 新增可定位的前端诊断展示，以及工作台内“结果分析 → 误差结果表”。首版只查看和导出当前 VM 最新预测点表，导出为命名稳定的 CSV。
- 以少量直接、可独立验证的任务完成实施；不再采用 Loop Engineering、固定时长或人工 Gate 作为进入条件。

## Scope and Non-Goals

本 change 仅修改 `workflow_platform/frontend/**` 中的 UI shell、展示映射、样式、交互、前端 CSV 导出及对应测试/文档。

- 不修改 `/prediction/wall-error`、后端数值模型、厚度/误差语义、GeometryArtifact/snapshot 契约、`process_apps/**`、Unity Build/C# 或 workflow executor。前端可以兼容已声明的 Unity Preview Operation Bridge v2，但不负责实现或修复该 bridge。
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
- 当前工作区允许 v0/v1 的未提交改动并存；本 change 不覆盖、回退或错误归属无关改动，也不在本轮提交。
- Unity idle 等协议性依赖没有被本 change 解决时，界面必须显示“未确认”并给出证据，而不是提供错误的继续执行许可。

## Why This Remains One Change

工作台壳层、节点表达、Inspector、Unity 工序、诊断和 VM 结果分析共享同一套 selection、状态词汇、布局与命令归属。它们仍保留在同一个 change，但只按目标稿的可见缺口直接实施；数值计算与 Unity runtime 协议保持为独立 change。
