# workflow-platform-information-architecture-ui-redesign-v0 Tasks

## 任务边界

本 change 目标是重梳 workflow_platform 的信息架构与前端模块化表达，让节点库、画布、虚拟加工、调试输出、Inspector、Snapshot、Unity 状态等信息各归其位。当前阶段只做 workflow_platform/frontend 内的最小可验证 UI 调整，不改变 workflow runtime、Unity Build、后端算法或现有接口语义。

默认约束：

- 不改变现有 workflow runtime 执行语义。
- 不修改 /prediction/wall-error。
- 不修改 Unity Build。
- 不修改 WTC / ARPPL 后端。
- 保持现有 snapshot、preview、workflow graph 可用。
- 修改 UI 时同步补充或更新 source-level 测试。
- 不引入 React/Vue/Svelte 或完整 dock layout engine。

## P0：事实审查与设计确认

- [x] IA-00：确认当前页面模块与控件清单
  - purpose：建立 UI 重组的事实基线。
  - affected directories：workflow_platform/frontend、docs/design/changes/workflow-platform-information-architecture-ui-redesign-v0。
  - expected output：控件归属表、重复控件清单、调试控件清单。
  - verification method：人工核对控件清单与页面 DOM 一致。
  - code change allowed：no。
  - runtime behavior may change：must remain unchanged。

- [x] IA-01：确认目标信息架构
  - purpose：确认 Top Command Bar、Nodes、Canvas、Virtual Machining、Bottom Panel 的职责边界。
  - affected directories：本 change 文档。
  - expected output：最终布局草案与模块边界。
  - verification method：用户审查设计文档。
  - code change allowed：no。
  - runtime behavior may change：must remain unchanged。

- [x] IA-02：确认 VS Code 参考边界
  - purpose：只借鉴工作台区域模型，不复制品牌，不引入重型 dock engine。
  - affected directories：本 change 文档。
  - expected output：参考说明与非目标。
  - verification method：用户审查。
  - code change allowed：no。
  - runtime behavior may change：must remain unchanged。

## P1：Nodes 模块统一

- [x] IA-10：将左侧 Process Apps 重定义为 Nodes
  - purpose：把工艺节点、逻辑节点、虚拟加工节点放到同一个节点入口中。
  - affected directories：workflow_platform/frontend/index.html、workflow_platform/frontend/styles.css、workflow_platform/frontend/app.js。
  - expected output：左侧区域以 Nodes 为主，分为 Process、Logic、Virtual、Examples / Dev Tools。
  - verification method：页面可添加三类节点，旧 process app 拖拽能力保留。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-11：下沉 toolbar 中的 Add Logic / Add Virtual
  - purpose：节点创建属于 Nodes 模块，不属于全局命令栏。
  - affected directories：workflow_platform/frontend。
  - expected output：Add Logic / Add Virtual 从 toolbar 移至 Nodes 区域。
  - verification method：source-level test 检查按钮位置与事件绑定。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-12：保留 demo 入口但移动到 Examples / Dev Tools
  - purpose：Load closed-loop demo、Load TriDexel demo 是开发/测试入口，不应占据主命令栏。
  - affected directories：workflow_platform/frontend。
  - expected output：demo 入口从主工具栏迁移到 Nodes 模块的 Examples / Dev Tools 区。
  - verification method：demo 仍可加载，主工具栏更干净。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

## P2：全局命令栏收敛

- [x] IA-20：定义全局命令栏
  - purpose：保留 run、run from selected、arrange/reset layout、snapshot、language/API 等全局动作。
  - affected directories：workflow_platform/frontend。
  - expected output：Top Command Bar 只承载全局命令。
  - verification method：全局命令可用，节点级动作不重复出现。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-21：从 toolbar 移除 Clear Links、Configure Node、Open App
  - purpose：这些动作已在节点右键菜单中表达，避免重复入口。
  - affected directories：workflow_platform/frontend。
  - expected output：主 toolbar 不再显示节点级重复命令。
  - verification method：右键菜单仍可执行对应动作。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-22：统一 Arrange / Reset Layout 命名
  - purpose：降低“整理画布”和“重置布局”的语义混淆。
  - affected directories：workflow_platform/frontend。
  - expected output：画布排列与工作台布局重置有清晰命名。
  - verification method：按钮文案和行为一致。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

## P3：Virtual Machining 强化

- [x] IA-30：增强 Virtual Machining header 信息
  - purpose：右侧模块突出 selected VM、result、session、artifact 等上下文。
  - affected directories：workflow_platform/frontend。
  - expected output：虚拟加工区域能看出当前选中的 VM 与 preview 来源。
  - verification method：选中不同 VM 时上下文随之变化。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-31：整理 Unity preview 控件说明
  - purpose：让 Prepare Scene、Apply Current VM Error Cloud、Start Cutting、Reload Unity、Reset Scene 的作用更清楚。
  - affected directories：workflow_platform/frontend。
  - expected output：控件被分组并带有简短 operator-facing hint。
  - verification method：控件状态与当前 VM / session 一致。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-32：保留 Inspector 中的 Preview Cutting 快捷入口
  - purpose：保持已有测试路径和用户习惯，避免 UI 重构打断验证。
  - affected directories：workflow_platform/frontend。
  - expected output：Inspector 快捷入口仍可触发现有 preview 流程。
  - verification method：Preview Cutting 仍能调用 prepare scene + start cutting。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

## P4：Bottom Panel 与调试输出

- [x] IA-40：将 Event Log 移入 Bottom Panel
  - purpose：运行日志属于调试/输出区域，不应挤占右侧 Unity 场景空间。
  - affected directories：workflow_platform/frontend。
  - expected output：Bottom Panel 拥有 Event Log 视图。
  - verification method：事件日志仍可查看并随运行更新。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-41：将 Snapshot import/export 归入全局命令
  - purpose：Snapshot 是 workflow 级保存/恢复动作，不放入 Bottom Panel 作为常驻内容。
  - affected directories：workflow_platform/frontend。
  - expected output：Snapshot 保留在顶部命令栏，Bottom Panel 提供说明而非重复控件。
  - verification method：导入/导出 snapshot 仍可用。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-42：新增只读 Dataflow State 视图草案
  - purpose：展示 parameter bases、patches、result versions、geometry artifacts 等运行时数据流摘要。
  - affected directories：workflow_platform/frontend。
  - expected output：Bottom Panel 有 Dataflow State tab。
  - verification method：运行 workflow 后数据摘要更新。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-43：新增 Unity Diagnostics 视图草案
  - purpose：承载 selected VM、preview session、runtime warning、prepared scene 等诊断信息。
  - affected directories：workflow_platform/frontend。
  - expected output：Bottom Panel 有 Unity Diagnostics tab。
  - verification method：Unity 状态和 warning 信息可读且不截断。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-44：将 Inspector 临时归入 Bottom Panel
  - purpose：释放右侧空间给 Unity Machining Scene。
  - affected directories：workflow_platform/frontend。
  - expected output：Inspector 以 Bottom Panel tab 形式显示。
  - verification method：选中节点后 Inspector 内容仍可查看和配置。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

## P5：布局与可调整工作台

- [x] IA-50：实现第一阶段 CSS grid 重排
  - purpose：形成 Nodes / Canvas / Virtual Machining / Bottom Panel 的工作台结构。
  - affected directories：workflow_platform/frontend/index.html、workflow_platform/frontend/styles.css。
  - expected output：页面模块分区清晰，Unity 场景获得更高优先级。
  - verification method：桌面宽屏和窄屏下均不出现主要控件重叠。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-51：实现可折叠 Bottom Panel
  - purpose：Bottom Panel 可最小化，不应彻底消失或无法恢复。
  - affected directories：workflow_platform/frontend。
  - expected output：折叠后保留最小化条和展开按钮。
  - verification method：折叠/展开可重复操作，选中 tab 保持。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-52：评估右侧和底部区域 resize
  - purpose：明确用户需要可调工作区占比，特别是扩大 Unity Machining Scene。
  - affected directories：本 change 文档、workflow_platform/frontend。
  - expected output：形成最小 splitter 实现路径。
  - verification method：设计和源码测试覆盖 splitter 容器。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-53：定义可拖拽 Workbench Splitter 最小模型
  - purpose：把页面占比控制从临时 Focus Unity 转为可解释、可持久化的 layout state。
  - affected directories：workflow_platform/frontend。
  - expected output：left / canvas / right / bottom 四类区域有 splitter、尺寸约束、localStorage key 与 reset 行为。
  - verification method：source-level tests 检查 splitter DOM、layout state key、reset 不改变 workflow graph/runtime state。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-54：实现左右区域与底部区域的最小拖拽调整
  - purpose：允许用户像 VS Code 工作台一样调整 Nodes、Canvas、Virtual Machining、Bottom Panel 占比。
  - affected directories：workflow_platform/frontend。
  - expected output：vertical splitter 控制 left/canvas/right 宽度，horizontal splitter 控制 bottom panel 高度，并持久化到 localStorage。
  - verification method：拖拽后刷新页面布局保持；移动端退化为纵向布局；workflow / preview cutting 不受影响。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-55：将主要区域标记为 component-ready widget 容器
  - purpose：为后续组件化抽取做边界标记。
  - affected directories：workflow_platform/frontend。
  - expected output：主要区域有清晰 class / data attribute，可供后续模块接管。
  - verification method：source-level tests 检查 component-ready region。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-56：降级或移除 Focus Unity 临时控件
  - purpose：避免一个临时按钮替代真正的 layout 控制。
  - affected directories：workflow_platform/frontend。
  - expected output：不再把 Focus Unity 作为主要布局控制方式。
  - verification method：主界面不依赖 Focus Unity，splitter 能调整右侧空间。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

## P6：前端模块化边界

- [x] IA-60：新增 ui/ 目录的最小边界设计
  - purpose：明确哪些 UI 逻辑可以从 app.js 安全抽出。
  - affected directories：workflow_platform/frontend/ui、workflow_platform/frontend/app.js、workflow_platform/frontend/tests。
  - expected output：domRefs.js 等最小 UI 边界模块。
  - verification method：source-level tests 覆盖导出函数与 DOM id。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-61：抽出无副作用渲染 helper
  - purpose：将纯 UI view model / 文案格式化逻辑从 app.js 中抽出，降低主文件复杂度。
  - affected directories：workflow_platform/frontend/ui、workflow_platform/frontend/app.js、workflow_platform/frontend/tests。
  - expected output：previewRuntimeStatusView.js 等无副作用 helper。
  - verification method：独立单元测试覆盖状态文案、tone、warning detail，appRegression 确认 app.js 使用 helper。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-62：抽出事件绑定 controller
  - purpose：把 bootstrap 中的事件绑定逐步分区，避免继续扩大单文件耦合。
  - affected directories：workflow_platform/frontend/ui、workflow_platform/frontend/app.js、workflow_platform/frontend/tests。
  - expected output：commandBar / bottomPanel / virtualDock 等最小事件绑定边界草案。
  - verification method：source-level tests 确认事件绑定存在且行为入口不变。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

## P7：语言、验证与收尾

- [x] IA-70：修复并统一中文/英文文案
  - purpose：梳理语言切换覆盖范围，避免中英文混杂和编码破坏。
  - affected directories：workflow_platform/frontend、docs/design/changes/workflow-platform-information-architecture-ui-redesign-v0。
  - expected output：主要 UI 文案统一进入 translation map，文档保持 UTF-8 无 replacement character。
  - verification method：source-level tests + 文档编码检查。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-71：补充 UI 结构回归测试
  - purpose：防止后续 UI 调整再次造成入口丢失、面板消失、状态误报或语法损坏。
  - affected directories：workflow_platform/frontend/tests。
  - expected output：覆盖 Nodes、Top Command Bar、Bottom Panel、Unity Dock、Inspector、splitter 的结构测试。
  - verification method：node --test workflow_platform/frontend/tests/*.mjs。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged。

- [x] IA-72：编写人工验证文档
  - purpose：给后续 UI build 提供人工验收路径。
  - affected directories：本 change 文档。
  - expected output：manual-verification.md。
  - verification method：用户按文档测试节点添加、运行、preview、snapshot、语言切换、拖拽布局、Bottom Panel 折叠/展开。
  - code change allowed：no。
  - runtime behavior may change：must remain unchanged。


- [x] IA-73：修复 Bottom Panel 折叠后无法展开
  - purpose：修复事件绑定 controller 将 click event 误传给 toggleBottomPanel(forceCollapsed) 导致永远折叠的问题。
  - affected directories：workflow_platform/frontend/ui、workflow_platform/frontend/tests。
  - expected output：Bottom Panel 折叠后再次点击同一控件可以展开。
  - verification method：uiEventBindingController 单元测试覆盖 toggle 不接收 click event。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged except fixing toggle interaction。

- [x] IA-74：将 Arrange Canvas 升级为连线语义布局
  - purpose：让整理画布按工作流有向连线表达上下游关系，而不是只按节点数组顺序横向排列。
  - affected directories：workflow_platform/frontend/runtime、workflow_platform/frontend/app.js、workflow_platform/frontend/tests。
  - expected output：连接关系按从左到右的层级布局呈现；工艺节点组仍保持 input -> process -> output 的局部结构。
  - verification method：workflowLayout 单元测试覆盖乱序节点按 edges 排列；appRegression 确认 Arrange Canvas 传入 state.edges。
  - code change allowed：yes。
  - runtime behavior may change：allowed for Arrange Canvas visual layout only。


- [x] IA-75：Arrange Canvas 可视范围约束
  - purpose：让连线语义布局在用户可视画布内自动换行，避免长 workflow 超出视野后失去实际效用。
  - affected directories：workflow_platform/frontend/runtime、workflow_platform/frontend/tests。
  - expected output：同一行保持从左到右的上下游关系，超过可视宽度时下游 rank 换到下一行。
  - verification method：workflowLayout 回归测试覆盖长连接 workflow 不超出可视画布。
  - code change allowed：yes。
  - runtime behavior may change：allowed for Arrange Canvas visual layout only。
- [x] IA-76：连线右键删除单条 link
  - purpose：移除节点菜单中的全局 Clear Links，将删除连线改为连线本身的右键交互。
  - affected directories：workflow_platform/frontend、workflow_platform/frontend/tests。
  - expected output：右键单条连线时出现 Delete Link，只删除被选中的连线并标记相关节点结果 stale。
  - verification method：appRegression 回归测试覆盖 edge menu、Delete Link 绑定和节点菜单移除 Clear Links。
  - code change allowed：yes。
  - runtime behavior may change：must remain unchanged except fixing link deletion interaction。
## Deferred：后置任务

- [ ] IA-D1：完整可拖拽 dock layout engine
  - reason：当前只需要最小 splitter 和持久化布局，不引入完整 dock 引擎。

- [ ] IA-D2：完整前端框架迁移
  - reason：React/Vue/Svelte 迁移会扩大风险，不适合当前稳定性阶段。

- [ ] IA-D3：Unity runtime 协议重写
  - reason：属于 Unity preview runtime lifecycle 问题，不在信息架构 UI change 中重写。

- [ ] IA-D4：geometry artifact / thickness field 语义重写
  - reason：属于几何数据流 change，不在本 change 中改变。

## 当前已实现切片摘要

- Nodes 模块统一了工艺节点、逻辑节点、虚拟加工节点入口。
- 全局 toolbar 去除了节点级重复动作。
- Virtual Machining 右侧区域获得更高优先级，Inspector 和运行输出移入 Bottom Panel。
- Bottom Panel 支持最小化而不是彻底消失。
- Workbench 支持 left / right / bottom splitter，并持久化布局。
- UI helper 已开始从 app.js 抽出，包括 DOM refs 与 Unity preview runtime status view helper。

## 当前未完成重点

- IA-62：继续拆分事件绑定 controller。
- IA-70：统一语言与编码检查，避免再次出现 replacement character。
- IA-71：扩充 UI 结构回归测试。
- IA-72：完善人工验证步骤。

## P8: Command ownership cleanup v1

This task group is added to align the next build with [interaction-command-model.md](./interaction-command-model.md). It is intentionally scoped to command ownership and interaction clarity; it does not change workflow runtime, Unity Build, or backend behavior.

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

- [x] IA-80: Inspector command cleanup
  - purpose: remove execution and destructive actions from Inspector; keep selected-object summaries and configuration hints.
  - affected directories: workflow_platform/frontend, workflow_platform/frontend/tests.
  - expected output: Inspector no longer acts as the primary command panel for Run, Preview Cutting, Open App, Delete, or Clear Links.
  - verification method: source-level UI tests and manual inspection of selected Process / Logic / Virtual nodes.
  - code change allowed: yes.
  - runtime behavior may change: must remain unchanged.
- [x] IA-81: Node context menu command ownership
  - purpose: make node right-click the main entry for node-scoped commands.
  - affected directories: workflow_platform/frontend, workflow_platform/frontend/tests.
  - expected output: Configure Node, Run From This Node, Open App, Preview Cutting, and Delete Node are shown according to node type and availability.
  - verification method: manual right-click checks for Process / Logic / Virtual nodes and regression tests for menu labels.
  - code change allowed: yes.
  - runtime behavior may change: must remain unchanged.
- [x] IA-82: VM preview command ownership
  - purpose: make VM Preview Cutting available from the VM node context while keeping Virtual Machining widget as the session command owner.
  - affected directories: workflow_platform/frontend, workflow_platform/frontend/tests.
  - expected output: VM right-click preview is a shortcut to the same preview flow; Virtual Machining widget keeps Prepare Scene / Apply Error Cloud / Start Cutting controls.
  - verification method: manual VM preview test and source-level check for one preview flow.
  - code change allowed: yes.
  - runtime behavior may change: must remain unchanged.
- [x] IA-83: Link command ownership and dataflow summary preparation
  - purpose: keep link actions on link context menu and prepare for future Inspect Dataflow behavior.
  - affected directories: workflow_platform/frontend, workflow_platform/frontend/tests.
  - expected output: Delete Link remains link-scoped; Inspector can summarize a selected link without owning link mutation commands.
  - verification method: manual link right-click deletion and selected link summary check.
  - code change allowed: yes.
  - runtime behavior may change: must remain unchanged except link-scoped deletion interaction.
## Build note: Command ownership cleanup v1

Completed IA-80 through IA-83. Inspector is now a selected-object summary surface instead of an execution command surface. Node context menus own Configure / Run From This Node / Open App / Preview Cutting / Delete Node according to node type and result availability. Link deletion remains link-scoped. Verification run: node --check for app.js and UI helpers, plus all workflow_platform/frontend/tests/*.mjs via node --test.
