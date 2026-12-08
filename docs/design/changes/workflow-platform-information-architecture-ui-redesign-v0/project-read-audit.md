# 项目读取审查记录

本文记录 `workflow-platform-information-architecture-ui-redesign-v0` 设计前对当前项目的事实读取结果。它不是实现计划，而是后续 UI 信息架构调整的依据。

## 读取范围

本轮读取覆盖：

- 根目录项目结构；
- `README.md` 与 `workflow_platform/README.md`；
- `contracts/README.md`；
- `contracts/virtual-machining/unity-bridge.md`；
- `contracts/virtual-machining/unity0608版本.md`；
- `workflow_platform/frontend/index.html`；
- `workflow_platform/frontend/styles.css`；
- `workflow_platform/frontend/app.js` 的函数结构、DOM refs、事件绑定和主要 UI 区域；
- `workflow_platform/frontend/runtime/*` 文件列表；
- `workflow_platform/frontend/tests/*` 文件列表与部分回归测试；
- 与本 UI change 相关的现有 OpenSpec change 文档。

## 当前主要目录职责

| 目录 | 当前事实职责 | 对本 change 的影响 |
| --- | --- | --- |
| `workflow_platform` | 工作流编排平台，包含前端 UI、Docker、README。 | 本 change 只围绕其前端信息架构和 UI 模块化。 |
| `workflow_platform/frontend` | 当前主要 UI 与 runtime 集成入口。 | 重点审查对象。 |
| `workflow_platform/frontend/runtime` | 已沉淀 workflow state、run modes、geometry artifacts、Unity preview adapter 等模块。 | 后续 UI 重构应复用这些边界，不应回退到单文件运行时。 |
| `workflow_platform/frontend/tests` | 已有较多 source-level regression tests。 | 后续每个 UI build 应同步扩展测试。 |
| `virtual_machining_platform` | Unity Build 与 wall-error prediction 后端。 | 本 change 不修改，只考虑 UI 如何表达 VM 状态。 |
| `process_apps` | ARPPL、WTC、thinwall-dt 等工艺应用。 | 本 change 不改后端，只在 Nodes 模块中重新表达 process node。 |
| `contracts` | 跨模块协议文档，尤其 Unity bridge / unity0608 接口说明。 | Virtual Machining widget 文案和诊断信息应与 Unity payload/tri-dexel 接口保持一致。 |
| [设计变更归档](../) | 审查时使用 Comet/OpenSpec 记录变更。 | 本 change 的设计与任务归档位置。 |

## 当前 workflow 前端信息架构事实

### index.html

当前页面结构为：

```text
topbar
workspace
├── palette / processCatalog
├── canvas-panel / graph-toolbar / graphCanvas
└── right-rail
    ├── virtualDock
    ├── runtime-panel
    └── inspector
nodeDialog
nodeMenu
```

观察：

- 左侧只名义表达 `Catalog / Process Apps`，无法自然容纳 LogicNode 和 Virtual Machining。
- 中间 toolbar 同时承担节点创建、demo、run、snapshot、布局、节点配置、打开 app 等多类职责。
- 右侧同时承担 Unity preview、event log、snapshot、inspector，模块拥挤。
- nodeMenu 已经存在 configure/run/open/clear/delete，与 toolbar 中部分按钮重复。

### app.js

`app.js` 当前包含大量函数区域，包括但不限于：

- translation；
- DOM refs；
- bootstrap / bindEvents；
- Unity runtime error guard；
- catalog render；
- graph render；
- edge / port / drag；
- inspector render；
- dialog render/save；
- workflow run；
- runtime event / snapshot；
- WTC / ARPPL / virtual machining run；
- Unity scene prepare / cloud apply / cutting start；
- geometry artifact import/export；
- demo workflow loading。

结论：`app.js` 已是 UI shell + integration hub，不适合在首个 UI change 中大规模重写。

### styles.css

当前布局关键事实：

- `.workspace` 使用三列 grid：`232px minmax(560px, 1fr) minmax(360px, 420px)`；
- `.palette`、`.right-rail`、`.inspector` 均是 grid/scroll 区域；
- `.canvas-panel` 使用两行 grid：toolbar + canvas；
- `.virtual-dock` 是右侧固定面板；
- `.runtime-panel` 与 `.inspector` 也在右侧。

结论：后续可先在 CSS grid 层面重排，不需要立即引入复杂 dock layout。

## 控件问题摘要

| 问题 | 证据 | 风险 |
| --- | --- | --- |
| Toolbar 承载过多职责 | `graph-toolbar` 内有 13 类操作。 | 用户难以判断哪些是全局操作、哪些是节点操作。 |
| 节点添加入口分散 | process 在左侧，logic/virtual 在 toolbar。 | 与“工艺节点/逻辑节点/虚拟加工节点同属节点模块”的目标冲突。 |
| 调试 demo 占据主入口 | `loadClosedLoopDemo`、`loadTriDexelExportDemo` 位于 toolbar。 | 研究调试入口与正式工作流入口混淆。 |
| 节点级命令重复 | `Clear Links`、`Configure Node`、`Open App` 同时在 toolbar 和 nodeMenu。 | UI 噪音增加，用户不知道推荐路径。 |
| 右侧模块拥挤 | Unity、event log、snapshot、inspector 共处 right rail。 | VM 调试与节点配置互相挤压。 |
| i18n / 编码风险 | 读取时可见中文显示乱码，translation 中也存在编码污染迹象。 | 后续 UI 文案若不统一，会继续恶化。 |

## 与现有 runtime/test 的关系

`runtime/*` 模块说明运行语义已经有基础抽象，不应在 UI change 中重新定义：

- `workflowExecutionCore.js`：WorkflowState / ExecutionEvent 相关；
- `workflowRunModes.js`：run all / run from selected 等；
- `workflowGeometryArtifacts.js`：geometry artifact；
- `workflowVisualizationSessions.js`：Unity visualization session；
- `unityPreviewAdapter.js`：Unity bridge adapter；
- `virtualMachiningNodeConfig.js`：VM config normalize；
- `workflowLogicNodes.js`：LogicNode 执行语义。

`tests/*` 已经覆盖很多关键行为，后续 UI build 应继续沿用 source-level regression 测试策略，尤其是：

- DOM id 是否存在；
- button 是否绑定；
- preview 控件顺序；
- geometry artifact import/export；
- workflow runtime 数据结构；
- Unity payload / error cloud 行为。

## 对当前 change 文档的优化结论

本轮已将 change 文档调整为：

- `proposal.md`：说明为什么先做信息架构，不直接重写 UI；
- `design.md`：给出基于当前 DOM/code 事实的目标工作台结构；
- `tasks.md`：按 P0-P7 拆成可执行 build 切片；
- `project-read-audit.md`：记录本次完整读取依据。

后续如果进入 build，建议首个切片为：

```text
统一 Nodes 模块 + 精简 toolbar 重复控件 + 保留旧功能入口
```