# workflow-platform-information-architecture-ui-redesign-v0 Design

## 1. 设计原则

1. **Workflow Canvas 是主工作区**：节点编排、连线、选中对象和运行入口应围绕 canvas 展开。
2. **节点能力统一归类**：工艺节点、逻辑节点、虚拟加工节点都属于 `Nodes` 模块，不再在信息架构上拆散。
3. **Toolbar 只保留全局命令**：全局运行、从选中节点运行、整理画布、snapshot import/export 可保留；节点级命令下沉到右键菜单或 Inspector。
4. **Virtual Machining 是一等工作区 widget**：它需要表达当前 VM、preview session、runtime status、result version、geometry artifact，而不是只作为右侧附属面板。
5. **Inspector 与 Debug/Output 分离**：Inspector 负责选中对象配置和摘要；event log、snapshot、runtime diagnostics 属于底部调试/输出区。
6. **Demo / Dev Tools 后置**：早期调试入口不应长期占据主 toolbar。
7. **中英文切换统一**：新增可见文案必须进入 translation 表，并补充回归检查。
8. **先重排信息架构，再抽取 UI 模块**：先做低风险 DOM/CSS/控件归属调整，后续再逐步抽出 UI controller，避免一次性重写 `app.js`。

## 2. 当前项目事实

### 2.1 目录事实

```text
workflow_platform/
├── frontend/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── runtime/
│   └── tests/
├── docker/
└── README.md

virtual_machining_platform/
├── UnityBuild/
└── backend/

process_apps/
├── arppl/
├── wall-thickness-compensation/
└── thinwall-dt/

contracts/
└── virtual-machining/
```

其中 `workflow_platform/frontend/runtime` 已经不是空白状态，已有模块包括：

- `workflowExecutionCore.js`
- `workflowRunModes.js`
- `workflowNodeExecutor.js`
- `workflowLogicNodes.js`
- `workflowBlockAdapters.js`
- `workflowGeometryArtifacts.js`
- `workflowVisualizationSessions.js`
- `unityPreviewAdapter.js`
- `virtualMachiningNodeConfig.js`
- `virtualMachiningThicknessSemantics.js`

这说明后续 UI 改造不应把运行时逻辑重新塞回页面层，而应继续沿用“runtime 模块 + app.js UI shell”的方向。

### 2.2 当前 DOM 区域事实

`workflow_platform/frontend/index.html` 当前主要结构为：

```text
topbar
├── languageSelect
├── apiBase
└── loadManifest

workspace
├── palette
│   └── processCatalog
├── canvas-panel
│   ├── graph-toolbar
│   └── graphCanvas
└── right-rail
    ├── virtualDock
    │   ├── Unity controls
    │   ├── virtualMachiningCanvas
    │   └── virtualMachiningLog
    ├── runtime-panel
    │   └── eventLogList
    └── inspector
        └── inspectorContent

nodeMenu
├── Configure Node
├── Run Workflow
├── Open App
├── Clear Links
└── Delete Node
```

### 2.3 当前 toolbar 控件事实

`graph-toolbar` 当前同时承载：

- Logic node type select；
- Add Logic Node；
- Add Virtual Node；
- Load Closed-loop Demo；
- Load TriDexel Demo；
- Export Snapshot；
- Import Snapshot；
- Clear Links；
- Reset Layout；
- Configure Node；
- Open App；
- Run From Selected；
- Run Workflow。

这说明 toolbar 同时承载了节点创建、开发示例、全局运行、节点级操作、snapshot 和布局操作，职责过宽。

### 2.4 当前右侧区域事实

右侧 `right-rail` 同时包含：

- Unity Machining Scene；
- Unity preview 控件；
- Run Snapshot/Event Log；
- Inspector。

这导致三个问题：

- Virtual Machining 的核心地位不够明确；
- Inspector 与运行输出互相挤压；
- 多 VM preview / geometry artifact / event log 的上下文不易对照。

### 2.5 当前代码结构事实

`app.js` 目前仍包含：

- translation 表；
- DOM refs；
- bootstrap / bindEvents；
- catalog render；
- graph render；
- node drag / edge handling；
- inspector render；
- dialog render/save；
- workflow run；
- runtime state publish；
- snapshot import/export；
- process app calls；
- virtual machining prediction；
- Unity preview controls；
- geometry artifact import/export。

这不是一个单纯 UI 文件。后续模块化应当非常保守：优先抽出 UI controller 和 DOM helpers，而不是触碰 runtime 语义。

## 3. 目标信息架构

参考 VS Code workbench 的区域分工，本项目建议采用以下结构：

```text
Orchestron Workbench
├── Top Command Bar
│   ├── Run Workflow
│   ├── Run From Selected
│   ├── Arrange Canvas
│   ├── Snapshot Import/Export
│   └── Mode / Language / API Base
├── Activity Strip
│   ├── Nodes
│   ├── Artifacts
│   ├── Examples
│   └── Settings
├── Primary Side Widget
│   └── active view from Activity Strip
├── Main Canvas
│   ├── Workflow graph
│   ├── node context menu
│   └── selected node highlight/status
├── Secondary Side Widget
│   ├── Inspector
│   └── Virtual Machining
└── Bottom Panel
    ├── Run Output
    ├── Event Log
    ├── Snapshot
    ├── Dataflow State
    └── Unity Diagnostics
```

短期不必实现完整拖拽 dock layout。第一阶段只需要把模块职责摆清楚，并允许关键区域折叠或调整尺寸。

## 4. Nodes 模块

左侧入口应从 `Process Apps` 升级为 `Nodes`：

```text
Nodes
├── Process Nodes
│   ├── ARPPL
│   └── Wall Thickness Compensation
├── Logic Nodes
│   ├── condition
│   ├── stop / convergence
│   ├── parameter-update
│   └── human-review
└── Virtual Nodes
    └── Virtual Machining
```

要求：

- process app cards 继续可拖拽创建；
- LogicNode 不再只依赖 toolbar select + button；
- Virtual Machining 不再只依赖 `Add Virtual Node`；
- 节点创建统一由 Nodes 模块进入；
- 节点配置仍由 Inspector/Dialog 负责。

## 5. 控件归属决策

| 控件 | 当前位置 | 建议位置 | 决策 |
| --- | --- | --- | --- |
| Add Virtual Node | toolbar | Nodes > Virtual Nodes | 移动 |
| Add Logic Node + kind select | toolbar | Nodes > Logic Nodes | 移动 |
| process catalog cards | left catalog | Nodes > Process Nodes | 保留并重命名 |
| Load Closed-loop Demo | toolbar | Examples / Dev Tools | 下沉，默认不占主 toolbar |
| Load TriDexel Demo | toolbar | Examples / Dev Tools | 下沉，默认不占主 toolbar |
| Run Workflow | toolbar | Top Command Bar | 保留 |
| Run From Selected | toolbar + node menu | Top Command Bar + node menu | 保留 |
| Reset Layout / Arrange | toolbar | Top Command Bar | 保留但命名统一为 Arrange |
| Clear Links | toolbar + node menu | node menu / canvas menu | 从 toolbar 移除 |
| Configure Node | toolbar + node menu | node menu + Inspector | 从 toolbar 移除 |
| Open App | toolbar + node menu | node menu + Inspector | 从 toolbar 移除 |
| Export Snapshot | toolbar | Top Command Bar 或 Bottom Panel > Snapshot | 保留，位置后置 |
| Import Snapshot | toolbar | Top Command Bar 或 Bottom Panel > Snapshot | 保留，位置后置 |
| Load Unity | virtualDock | Virtual Machining widget | 保留 |
| Prepare Scene | virtualDock | Virtual Machining widget | 保留 |
| Apply Error Cloud | virtualDock | Virtual Machining widget | 保留并补说明 |
| Start Cutting | virtualDock | Virtual Machining widget | 保留 |
| Reload Runtime | virtualDock | Virtual Machining widget | 保留 |
| Reset Scene | virtualDock | Virtual Machining widget | 保留 |
| Import TriDexel | virtualDock | Virtual Machining / Artifacts | 保留，后续可拆分 |
| Export TriDexel | virtualDock | Virtual Machining / Artifacts | 保留，后续可拆分 |
| Event Log | right rail | Bottom Panel > Event Log | 移动 |
| Snapshot state | right rail / toolbar | Bottom Panel > Snapshot | 归纳 |
| Inspector | right rail | Secondary Side Widget > Inspector | 保留并模块化 |
| Language | topbar | Top Command Bar / Settings | 保留并修复 i18n |

## 6. Virtual Machining widget

Virtual Machining widget 需要从“一个固定右侧面板”升级为可聚焦的工作区模块。

建议结构：

```text
Virtual Machining
├── Header
│   ├── selected VM label / display number
│   ├── node_id
│   ├── result version
│   ├── geometry artifact
│   └── preview runtime status
├── Scene Canvas
├── Scene Controls
│   ├── Load Unity
│   ├── Prepare Scene
│   ├── Apply Current VM Error Cloud
│   ├── Start Cutting
│   ├── Reload Runtime
│   └── Reset Scene
├── Artifact Controls
│   ├── Import TriDexel
│   └── Export TriDexel
└── Diagnostics Summary
    ├── last command
    ├── last warning
    ├── scene thickness
    ├── design surface thickness
    └── session id
```

关键 UX 语义：

- `Prepare Scene`：准备当前 VM 的输入场景，不表示切削已经开始。
- `Apply Current VM Error Cloud`：把当前 VM 的 `design_surface_error` 点集发送给 Unity 并绑定到当前场景，不负责材料去除。
- `Start Cutting`：执行材料去除动画，并在完成后尝试捕获 tri-dexel artifact。
- `Reload Runtime`：Unity WebGL runtime 级恢复，不等同于 `Reset Scene`。
- `Reset Scene`：场景级重置，不保证 WebGL runtime 已完全重建。

## 7. Bottom Panel

底部面板承载“运行后看结果”的工作，而不是节点配置。

```text
Bottom Panel
├── Run Output
│   └── 本次 run 的摘要、错误、停止原因
├── Event Log
│   └── ExecutionEvent / Unity command events
├── Snapshot
│   └── import/export, schema_version, run_id
├── Dataflow State
│   └── base versions, patches, node result versions, geometry artifacts
└── Unity Diagnostics
    └── preview runtime status, last payload, last cloud payload, warnings
```

第一阶段可以只做结构和只读摘要，不要求所有 tab 功能完整。

## 8. 前端模块化方向

当前 `runtime/*` 已经有较多模块，因此 UI 模块化建议新增 `workflow_platform/frontend/ui/`，逐步从 `app.js` 抽出 UI 层职责：

```text
workflow_platform/frontend/ui/
├── domRefs.js
├── i18n.js
├── commandBar.js
├── nodeLibrary.js
├── graphToolbar.js
├── inspectorPanel.js
├── virtualMachiningPanel.js
├── bottomPanel.js
├── nodeContextMenu.js
└── layoutState.js
```

第一阶段不要强制拆完。建议顺序：

1. 先重排 DOM/CSS，保持原函数仍在 `app.js`。
2. 为新增模块补 source-level 测试。
3. 抽出无副作用的渲染 helper。
4. 抽出事件绑定 controller。
5. 最后让 `app.js` 成为 bootstrap shell。

## 9. 布局策略

### 9.1 第一阶段

- 使用 CSS grid 明确 Top / Left / Canvas / Right / Bottom 区域。
- 支持 Bottom Panel 展开/折叠。
- 支持 Right Widget 中 Inspector / Virtual Machining 切换或并列。
- 不引入复杂拖拽布局依赖。

### 9.2 第二阶段：最小可拖拽工作台

用户明确需要的不是单一 `Focus Unity` 按钮，而是更接近 VS Code 的组件化工作台：不同模块保持独立边界，用户可以拖拽 splitter 调整占比。

本阶段应实现轻量 splitter，而不是完整 dock engine：

- left / canvas / right 三列宽度可拖拽调整；
- canvas / bottom panel 高度可拖拽调整；
- Unity Machining Scene 可以通过拖拽获得更多空间；
- layout preference 保存到 localStorage；
- reset layout 只重置 UI 尺寸，不改变 workflow graph、runtime state、snapshot 或 Unity session；
- 移动端退化为纵向布局，不要求复杂拖拽。

`Focus Unity` 只能视为临时焦点模式。它不应成为最终交互主线；当 splitter 可用后，应降级为可选调试命令或移除。

### 9.3 第三阶段：component-ready widget 边界

在不重写前端运行逻辑的前提下，为主要区域补充稳定的组件边界：

- `data-workbench-region`：left / canvas / right / bottom；
- `data-workbench-widget`：nodes、workflow-canvas、unity-machining、event-log、dataflow-state、unity-diagnostics、inspector；
- 每个 widget 拥有标题栏、状态摘要和折叠/尺寸行为的承载点；
- 继续保留原有 DOM id，避免破坏现有事件绑定和测试。

### 9.4 后置阶段

- 评估是否需要真正 dock layout / draggable widget。
- 任意拖拽停靠、跨区域移动 widget、布局模板管理和复杂布局序列化都后置。
- 只有在最小 splitter + component-ready widget 仍不能满足多 VM 调试时才引入完整 dock engine。

## 10. 国际化与编码要求

当前项目中已经能观察到中文文案存在编码污染风险。后续 build 必须遵守：

- `index.html` 可见中文必须确认 UTF-8 正常显示；
- `app.js` translation key 必须成对维护 zh/en；
- 新增按钮、tab、状态文案不允许只写英文；
- 新增 UI 测试应检查关键 translation key 存在；
- 不允许把长期 UI 文案写入临时 console 或硬编码字符串后不回收。

## 11. 验证策略

每个 build 切片至少执行：

```powershell
node --check workflow_platform/frontend/app.js
node --test workflow_platform/frontend/tests/*.mjs
```

如果只改 HTML/CSS，仍需执行现有 source-level tests，因为这些测试会检查关键 DOM id、按钮绑定和 preview 控件顺序。

人工验证应覆盖：

- 添加 Process / Logic / Virtual 三类节点；
- 配置节点；
- 右键菜单配置、运行、打开 app、清线、删除；
- run workflow 与 run from selected；
- snapshot import/export；
- Virtual Machining prepare / apply cloud / start cutting；
- Event Log / Dataflow State 能在底部找到；
- 中英文切换后主要模块文案一致。

## 12. 风险与约束

- `app.js` 体积很大，UI 改动容易牵连运行逻辑。
- Unity preview runtime 仍有稳定性问题，UI 重排不能掩盖 runtime 真实状态。
- Demo 控件下沉时必须保留可访问入口，避免失去人工回归测试能力。
- Bottom Panel 如果一次性做太多，会把本 change 变成 UI 系统重写。
- `Virtual Machining` 既是节点能力又是 preview 工作区，文案必须区分“节点配置”和“可视化会话”。

## 13. 首个 build 切片建议

首个实现切片建议只做：

```text
统一 Nodes 模块 + 精简 toolbar 重复控件 + 保留旧功能入口
```

不建议首个切片就做完整拖拽 widget 或重写右侧 Unity 面板。先让用户在页面上清楚看到：所有节点从一个地方添加，toolbar 只剩全局命令，节点级操作在右键菜单/Inspector 中完成。

## 14. Interaction Command Ownership Addendum

This addendum binds the UI redesign to the command ownership model in [interaction-command-model.md](./interaction-command-model.md). The copied model below is part of this change's design constraints, especially the rule that Inspector is an information surface rather than a command surface.

﻿# 交互命令与信息结构模型

## 1. 本轮重新梳理的目标

当前页面的问题不是单个按钮位置不对，而是“信息展示”和“命令触发”混在了一起：

- Inspector 同时承担状态摘要、节点配置入口、运行入口、VM preview 入口；
- Virtual Machining 右侧面板既是 Unity 场景，又承载 artifact、preview、runtime 恢复等命令；
- Top / Canvas toolbar 中仍有全局命令、节点命令、调试命令混排的风险；
- 节点右键、Inspector、Virtual Dock、Bottom Panel 中部分命令语义重复；
- 用户不知道某个命令是作用于全局 workflow、选中节点、某条 link、某个 VM preview session，还是只是在查看信息。

因此本 change 的下一阶段不应继续单点移动控件，而应先建立命令归属规则。

## 2. 总原则

### 2.1 信息展示与命令触发分离

- **Inspector 是 selected object 的只读摘要与配置说明，不应成为主要命令面板。**
- **命令应靠近其作用对象：**
  - 全局 workflow 命令在 Top Command Bar；
  - 节点命令在节点右键菜单；
  - 连线命令在 link 右键菜单；
  - VM preview session 命令在 Virtual Machining widget；
  - 调试输出与历史信息在 Bottom Panel。
- Inspector 中可以保留少量“打开配置”的引导型入口，但不应重复承载 Run / Preview / Open App 等实际操作命令。

### 2.2 命令必须显式表达作用域

每个命令都应能回答：

```text
这个命令作用于谁？
- whole workflow
- selected node
- selected edge
- selected virtual machining node
- current Unity preview session
- current run snapshot
```

如果用户无法从按钮所在位置理解作用域，则该按钮位置不合理。

### 2.3 节点右键是节点行为的主入口

节点右键菜单应成为节点级命令的主要位置：

```text
Node context menu
├── Configure Node
├── Run From This Node
├── Open App（仅 process app 节点可用）
├── Preview Cutting（仅 VM 节点且已有 wall-error result 时可用）
├── Duplicate Node（后续可选）
└── Delete Node
```

当前 `Run Workflow` 文案容易误导，因为在节点右键中它实际更像 `Run From This Node`。后续 build 应改名并保持行为一致。

### 2.4 Link 右键是连线行为的主入口

连线行为不应出现在节点菜单里。连线右键菜单建议为：

```text
Link context menu
├── Delete Link
└── Inspect Dataflow（后续可选）
```

其中 `Inspect Dataflow` 后续可用于显示：该 link 传递的 result version、geometry artifact、parameter patch 或 stale reason。

### 2.5 Virtual Machining widget 是 preview session 命令的唯一主入口

VM 的计算执行与 Unity 预览要继续区分：

```text
VM node command
├── Run From This Node：执行 wall-error prediction / workflow runtime
└── Configure Node：配置工件、刀具、工艺、刚度

Virtual Machining widget command
├── Prepare Scene
├── Apply Current VM Error Cloud
├── Start Cutting
├── Reset Scene
├── Reload Runtime
├── Import TriDexel Artifact
└── Export TriDexel Artifact
```

`Preview Cutting` 可以作为节点右键的快捷命令，但它不应继续作为 Inspector 内的常驻按钮。若保留快捷命令，应明确它调用的是 Virtual Machining widget 中的 preview flow。

## 3. 模块职责重新定义

| 模块 | 应展示的信息 | 应承载的命令 | 不应承载的命令 |
| --- | --- | --- | --- |
| Top Command Bar | 当前 workflow 状态、运行状态、API/language | Run All、Run From Selected、Arrange Canvas、Import/Export Snapshot | Configure Node、Open App、Preview Cutting、Clear Links |
| Nodes | 可添加的 Process / Logic / Virtual 节点类型 | Add / Drag node | Run、Preview、Snapshot |
| Canvas | workflow graph、选中状态、连线、节点编号、stale 视觉状态 | 节点右键、连线右键、画布视图类命令 | 节点配置表单、运行历史详情 |
| Node context menu | 当前节点可执行动作 | Configure、Run From This Node、Open App、Preview Cutting、Delete | 全局 Clear Links、Snapshot |
| Link context menu | 当前 link identity | Delete Link、后续 Inspect Dataflow | 全局 Clear Links |
| Inspector | selected node / edge 的只读摘要、config summary、result summary、stale reason | 可选：Open Configure Dialog | Run、Preview Cutting、Open App、Delete |
| Virtual Machining | selected VM、session、Unity runtime、scene、artifact、preview 状态 | Prepare Scene、Apply Error Cloud、Start Cutting、Reset Scene、Reload Runtime、TriDexel Import/Export | Run Workflow、node config 表单 |
| Bottom Panel | Event Log、Dataflow State、Unity Diagnostics、Run Output | 切换 tab、复制/导出诊断信息（后续） | 节点运行、Preview Cutting、Configure Node |

## 4. Inspector 的目标状态

Inspector 应从“操作面板”收敛为“上下文解释器”。

目标内容：

```text
Inspector
├── Header
│   ├── display number / label
│   ├── node_id
│   ├── node type
│   └── stale / runnable status
├── Config Summary
│   └── 只读摘要，点击 Configure Node 由节点右键或小型链接触发
├── Result Summary
│   ├── latest result version
│   ├── input fingerprint
│   └── stale reason
└── Dataflow Summary
    ├── upstream links
    ├── downstream links
    ├── consumed artifacts / patches
    └── produced artifacts / results
```

Inspector 中不应长期保留：

- Run Workflow；
- Preview Cutting；
- Open App；
- Send to Virtual；
- Delete / Clear 类破坏性命令。

如果为了过渡保留某些按钮，应在任务中标记为 temporary compatibility，并在下一阶段移除。

## 5. 命令去重优先级

### P0：立即应修正的命令重复

1. Inspector 移除节点执行类按钮：Run、Preview Cutting、Open App、Send to Virtual。
2. 节点右键中的 `Run Workflow` 改名为 `Run From This Node`。
3. VM 节点右键增加 `Preview Cutting` 快捷命令，但仅在该 VM 已有 fresh wall-error result 时启用。
4. Top Command Bar 保留 `Run Workflow` / `Run From Selected`，不再承载节点配置类入口。
5. Link 删除继续归属 link context menu，不再出现全局 Clear Links。

### P1：近期优化

1. Inspector 支持 node / edge 两种 selected object 摘要。
2. 点击 link 后 Bottom Panel 的 Dataflow State 自动聚焦该 link 的数据流信息。
3. VM preview 命令在 Virtual Machining widget 中分组并显示作用对象：selected VM、session、result version、artifact。
4. 节点右键菜单根据节点类型动态显示命令：Process / Logic / Virtual 不显示无效动作。

### P2：后续扩展

1. Canvas 中显示节点编号与 event log 对照编号。
2. Link hover / selected 状态显示数据传递类型。
3. Bottom Panel 支持“复制诊断 JSON”与“导出当前 selected object diagnostics”。
4. 命令 palette 或 keyboard shortcuts，作为高级用户入口。

## 6. 对当前实现的直接影响

下一轮 build 不应大规模重构 UI，而应做一个小切片：

```text
Command ownership cleanup v1
├── 移除 Inspector 内执行类按钮
├── 节点右键菜单改名与按类型动态显示
├── VM 右键增加 Preview Cutting 快捷入口
├── Virtual Machining widget 保留 preview session 命令主入口
├── Inspector 改为只读摘要 + Configure hint
└── 增加 source-level regression tests
```

非目标：

- 不改变 workflow runtime 执行语义；
- 不改变 Unity Build；
- 不改变 wall-error prediction；
- 不重做完整 dock layout；
- 不引入新的前端框架；
- 不删除现有可用功能，只调整入口归属与文案。
