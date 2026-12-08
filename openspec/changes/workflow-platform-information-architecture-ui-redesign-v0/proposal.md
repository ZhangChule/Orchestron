# workflow-platform-information-architecture-ui-redesign-v0 Proposal

## 背景

当前 `workflow_platform/frontend` 已经承担了 Orchestron 的主要交互入口：节点编排、工作流执行、虚拟加工预测、Unity preview、tri-dexel geometry artifact、snapshot、event log、LogicNode 与数据流调试都集中在同一个页面中。

本轮重新阅读项目后，可以确认：

- 项目根目录包含 `workflow_platform`、`virtual_machining_platform`、`process_apps`、`contracts`、`openspec`、`docs/superpowers` 等主要边界。
- `workflow_platform/frontend/index.html` 当前采用三列布局：左侧 `processCatalog`、中间 `graphCanvas`、右侧 `virtualDock` / `runtime-panel` / `inspector`。
- `workflow_platform/frontend/app.js` 仍是主入口，包含翻译、DOM 绑定、节点渲染、Inspector、Dialog、workflow run、snapshot、Unity preview、geometry artifact 等大量逻辑。
- `workflow_platform/frontend/runtime/*` 已经沉淀出较多运行时模块，例如 workflow execution、run modes、geometry artifacts、visualization sessions、Unity preview adapter、node config、logic nodes 等。
- `workflow_platform/frontend/tests/*` 已有较多 source-level 回归测试，可作为后续 UI 重组的防护网。

当前问题不是“功能不存在”，而是功能增长后信息架构开始拥挤：全局工具栏、节点右键菜单、Inspector、Unity 面板、Event Log 和 Snapshot 的职责边界混在一起，用户需要在多个区域之间猜测某项操作应该在哪里完成。

## 为什么要做这个 change

本 change 的目标是先重新梳理 `workflow_platform` 的信息架构与前端模块化方向，再进入小步 build。此前多轮开发已经证明，虚拟加工、geometry artifact、Unity runtime 和数据流状态相互牵连，直接重写 UI 或一次性拆分 `app.js` 风险很高。

因此本 change 不追求视觉美化，也不追求一次性框架迁移，而是建立清晰、可验收的 UI 工作台结构：

- 用户能清楚知道在哪里添加节点；
- 用户能清楚知道在哪里配置节点；
- 用户能清楚知道在哪里运行 workflow；
- 用户能清楚知道在哪里查看运行日志、snapshot 和数据流状态；
- 用户能清楚知道当前 Virtual Machining preview 对应哪个 VM 节点、哪个 result、哪个 geometry artifact；
- 调试 demo、历史临时按钮和重复命令不再占据主工作区。

## VS Code 风格参考

本 change 只参考 VS Code 的工作台信息架构，不复制其品牌或具体视觉样式。VS Code 官方文档将工作台划分为 Editor、Primary Side Bar、Secondary Side Bar、Status Bar、Activity Bar、Panel 等区域，并允许 view / panel 被移动、隐藏或重排。

映射到 Orchestron：

- Activity / Left Area：节点库、Artifacts、Examples；
- Main Canvas：workflow graph；
- Right / Secondary Area：Inspector 与 Virtual Machining 工作区；
- Bottom Panel：Run Output、Event Log、Snapshot、Dataflow State、Unity Diagnostics。

参考链接：

- https://code.visualstudio.com/docs/editing/userinterface
- https://code.visualstudio.com/docs/configure/custom-layout

## 目标

- 将工艺节点、逻辑节点、虚拟加工节点统一归入 `Nodes` 模块，而不是让 process app、LogicNode、Virtual Machining 分散在不同入口。
- 梳理当前所有主要控件的功能、所属模块、必要性和去留策略。
- 将 `Load Closed-loop Demo`、`Load TriDexel Demo` 等前期调试控件下沉到 `Examples/Dev Tools`，不再作为主 toolbar 的一等操作。
- 将 `Clear Links`、`Configure Node`、`Open App` 等与节点右键菜单重复的 toolbar 控件下沉到右键菜单或 Inspector。
- 强化 Virtual Machining Platform 的工作区地位，让它能清晰表达当前 VM、preview session、runtime status、geometry artifact、result version。
- 将 Run Snapshot、Event Log、Dataflow State、Unity Diagnostics 归纳到类似 VS Code Panel 的底部调试/输出区。
- 统一中英文切换策略，避免新增文案绕过 translation 表或出现编码污染。
- 给出分阶段 build 任务，保证后续 UI 改造不破坏现有 workflow、Unity preview、snapshot 和数据流语义。

## 非目标

- 本 change 不立即修改业务代码。
- 不修改 `virtual_machining_platform` 后端。
- 不修改 `/prediction/wall-error`。
- 不修改 Unity Build。
- 不改变 tri-dexel geometry artifact、thickness field 或 wall-error 的数据语义。
- 不重写 workflow execution、LogicNode、ParameterPatch、WorkflowState 的运行语义。
- 不引入 React/Vue/Svelte 等新框架。
- 不一次性拆完 `app.js`。
- 不把 UI 美化置于运行链路稳定性之上。

## 范围

后续 build 允许涉及：

- `workflow_platform/frontend/index.html`
- `workflow_platform/frontend/styles.css`
- `workflow_platform/frontend/app.js`
- `workflow_platform/frontend/runtime/*` 中只读状态或 UI 适配相关 helper
- `workflow_platform/frontend/tests/*`
- 本 change 下的设计、任务、验证文档

后续 build 默认不涉及：

- `virtual_machining_platform/**`
- `process_apps/**`
- `UnityBuild/**`
- `contracts/**`
- Docker 部署文件

## 成功标准

- 当前 change 文档能反映项目真实结构，而不是只依赖历史上下文。
- 形成明确的信息架构：Nodes / Canvas / Inspector / Virtual Machining / Bottom Panel / Command Bar。
- 形成控件清单：保留、移动、合并、隐藏、后置。
- 形成模块化前端路线：先 DOM/CSS 信息架构，再 UI controller 抽取，最后才考虑可拖拽 dock layout。
- 每个 build 切片都能独立验证，并保持现有 workflow 运行行为不变。