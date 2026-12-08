---
change: d20260713-workflow-industrial-workbench-ux-redesign-v1
design-doc: docs/superpowers/specs/2026-07-13-industrial-workbench-ux-redesign-v1-design.md
base-ref: b6e45c9fecddedb47353a2145d29eea268b884e6
---

> **状态（2026-07-15）：** 本文件保留为早期实施计划，不得继续按其中的 Loop、30 分钟窗口或人工 Gate 执行。当前唯一任务来源是 `openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/tasks.md`；它以 `industrial-workbench-v2.html` 为目标稿并使用直接实施顺序。

# 工业工作台 UX 重设计 v1 Implementation Plan

> **给执行代理：** 必须使用 `subagent-driven-development`（推荐）或 `executing-plans`，按复选框逐项执行；本计划的用户语言为中文。

**目标：** 在不改变后端计算、工作流运行时契约、GeometryArtifact/snapshot、Unity Build 或 Unity bridge 的条件下，把现有工作流前端收束为可操作、可审计的工业工作台，并提供 VM 误差结果表与 CSV 导出。

**架构：** v1 在现有 `app.js` 的命令处理器之外增加一组无副作用的 UI 展示模块。它们把既有 `nodes`、`edges`、WorkflowState、VisualizationSession 和 Unity widget 状态映射为卡片、Inspector、诊断、工步与结果表；唯一允许产生副作用的位置仍是既有事件绑定和命令处理器。Canvas 上的工艺卡片是 `processInput → process → processOutput` 的只读组合投影，真实节点、边、snapshot 序列化和 executor 输入保持不变。

**技术栈：** 现有 HTML/CSS/原生 ES Module 前端、Node 内置 `node:test`、现有 Unity WebGL widget/adapter、OpenSpec 与 Comet。

**执行边界：**

- v0 的未提交界面改动是固定只读基线；用户已授权在当前混合工作区继续 v1，但不得覆盖、格式化或将 v0 改动归属为 v1。
- 用户已明确“先不要提交”。本计划不安排 `git add` 或 `git commit`；每个 Loop 以测试、人工记录和任务勾选作为可回溯检查点。
- 2026-07-14 起，每个 Loop 仅允许一个可见纵向切片和最长 30 分钟实现窗口；结束后只提供单一 localhost 人工 Gate（最多三项核验）。用户未明确回复“通过 / 调整 / 停止”前，不得开始下一 Loop；同一 Gate 最多接受一轮已界定修正。
- 禁止修改 `/prediction/wall-error` 请求/响应、厚度或误差数学、GeometryArtifact/snapshot schema、workflow executor/process app、Unity payload 坐标、Unity Build、Unity bridge 和既有 guard/queue 的语义。
- 发现必须修改上述边界时，停止当前 Loop，记录证据，并转交 `workflow-tridexel-geometry-dataflow` 或新 change；不得以 UI 名义绕过协议缺口。

---

## 实施顺序与交付物

| Loop | 优先级 | 可交付结果 | 完成门槛 |
| --- | --- | --- | --- |
| L1 | P0 | 冻结基线、共享 fixture、数据不变性比较和人工矩阵 | v0/v1 归属可追溯，计算/契约漂移可被测试捕获 |
| L2 | P0 | VS Code 式职责层级、统一视觉语言、只读 Canvas/Inspector 投影 | 三类节点同尺度，工艺三节点在 Canvas 合并而运行时不变 |
| L3 | P1 | Unity 工业工步、真实状态、技术快捷操作和诊断 | 不再出现无证据的 Ready/Stable，不越过现有 guard/queue |
| L4 | P1 | VM 结果分析、误差表和确定性 CSV | 只导出当前 VM 最新完整点表，列和命名稳定 |
| L5 | P0 | 自动化回归、人工 Unity 证据、交付记录 | UI 完整回归且 Unity 未确认风险被如实保留 |

## 受影响文件图

| 文件 | 职责 |
| --- | --- |
| `workflow_platform/frontend/index.html` | 工作台结构、活动入口、Canvas/Unity/Bottom Panel 容器及可访问性语义 |
| `workflow_platform/frontend/styles.css` | 工作台 token、区域层级、等尺度卡片、窄屏与焦点状态 |
| `workflow_platform/frontend/app.js` | 既有命令处理器的组合根；接入展示模块，不复制运行时状态或计算逻辑 |
| `workflow_platform/frontend/ui/workbenchShellView.js` | 纯 command/status descriptor 与本地图标可访问名称 |
| `workflow_platform/frontend/ui/graphPresentation.js` | `nodes/edges` 到 Canvas 卡片、端口和 canonical selection 的无副作用投影 |
| `workflow_platform/frontend/ui/inspectorPresentation.js` | Process/Logic/VM Inspector 页签与摘要投影 |
| `workflow_platform/frontend/ui/unityOperatorView.js` | Unity 工步、HUD、图例和证据化状态投影 |
| `workflow_platform/frontend/ui/diagnosticsPresentation.js` | 既有事件/状态到只读 `DiagnosticItem` 与导航描述符的投影 |
| `workflow_platform/frontend/ui/vmErrorResultAnalysis.js` | VM 误差表行、摘要、文件名及 CSV 序列化 |
| `workflow_platform/frontend/ui/previewRuntimeStatusView.js` | Unity 状态词汇；删除缺少协议证据的乐观 Ready 文案 |
| `workflow_platform/frontend/tests/fixtures/industrialWorkbenchFixture.mjs` | 冻结的流程、VM、session、artifact 与结果 fixture，不调用后端 |
| `workflow_platform/frontend/tests/*.test.mjs` | 对各展示模块、DOM 合同、回归与 CSV 的 Node 测试 |
| `docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-manual-matrix.md` | 浏览器和真 Unity 人工验收矩阵、截图/日志证据位置 |

## Loop 1 / P0：基线、边界、fixture 与不变性

### Task 1：建立可重复的 UI fixture 与数据不变性测试

**文件：**

- 新建：`workflow_platform/frontend/tests/fixtures/industrialWorkbenchFixture.mjs`
- 新建：`workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`
- 新建：`docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-manual-matrix.md`
- 修改：`openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/tasks.md`

- [x] **步骤 1：先写 fixture 的失败断言。** 以最小流程固定一个 Process 三节点组、一个 Logic、一个 VM、外部边、选择态、最新结果、stale 结果、VisualizationSession、prediction-only artifact 与 TriDexel artifact。测试先只验证 fixture 的公开字段和深复制不共享引用：

  ```js
  const first = createIndustrialWorkbenchFixture();
  const second = createIndustrialWorkbenchFixture();
  assert.deepEqual(first.graph.edges, second.graph.edges);
  assert.notEqual(first, second);
  assert.equal(first.vm.latestResult.wallErrorPoints.length, 2);
  ```

  同时把 wall-error 请求输入、`node.data.wallErrorPoints`、GeometryArtifact JSON、snapshot JSON 和 Unity adapter payload 保存为冻结的序列化基线。展示模块的无副作用断言在 Task 3 与 Task 4 添加，避免在 Loop 1 留下故意失败的全局测试。

- [x] **步骤 2：运行测试，确认缺失 fixture 导入导致失败。**

  运行：`node --test workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`

  预期：失败原因是尚未创建的 fixture 导入；断言本身不得因不相关 runtime 行为失败。

  审计限定：RED 时序以本实施会话记录为准，见 `docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-loop1-tdd-red.md`；文件落盘时间不能独立证明先后。

- [x] **步骤 3：补齐 fixture 与人工矩阵，不改产品行为。** 共享 fixture 使用深复制工厂函数，不能让测试修改同一个对象；人工矩阵列出视口宽度、125%/150% 缩放、中文/英文、键盘、参数化 VM、导入 TriDexel、上游 VM、VM1→VM4、重复 preview、warning/recovery、timeout、snapshot 恢复、结果表/CSV。每项记录“证据类型、通过、未确认、失败”三态，禁止将 Unity 未证实状态记为通过。

- [x] **步骤 4：运行 fixture 自检。**

  运行：`node --test workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`

  预期：fixture 合法性和基线字段测试全部通过。

- [x] **步骤 5：记录 Loop 1 的范围与证据。** 仅在 fixture、人工矩阵和本 change 的任务清单中记录基线，不移动或格式化 v0 的未提交文件；写明 `b6e45c9fecddedb47353a2145d29eea268b884e6` 是实施前基线。

## Loop 2 / P0：工作台 shell、视觉语言、Canvas 与 Inspector

### Task 2：先落地工作台 shell、token 与可访问的命令层级

**文件：**

- 新建：`workflow_platform/frontend/ui/workbenchShellView.js`
- 新建：`workflow_platform/frontend/tests/workbenchShellView.test.mjs`
- 修改：`workflow_platform/frontend/index.html`
- 修改：`workflow_platform/frontend/styles.css`
- 修改：`workflow_platform/frontend/ui/domRefs.js`
- 修改：`workflow_platform/frontend/ui/eventBindingController.js`
- 修改：`workflow_platform/frontend/app.js`

- [x] **步骤 1：写失败的 descriptor 和 DOM 合同测试。** 定义并测试 `createWorkbenchCommandDescriptors()` 返回唯一的全局命令 `runWorkflow`、`runFromSelected`、`arrangeCanvas`、`importSnapshot`、`exportSnapshot`；定义 `createWorkbenchStatusDescriptor()` 返回事实、严重性和可访问文本。测试真实 HTML 必须包含命令栏、活动入口、主编辑区、Unity 侧栏、Bottom Panel、状态栏，并验证 splitters 与 tabs 的 ARIA：

  ```js
  assert.equal(command.iconLabel, '运行工作流');
  assert.equal(splitter.getAttribute('role'), 'separator');
  assert.equal(tab.getAttribute('role'), 'tab');
  assert.ok(tab.hasAttribute('aria-selected'));
  ```

- [x] **步骤 2：运行失败测试。**

  运行：`node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs`

  预期：失败，指出缺少 descriptor 模块或真实 DOM contract。

- [x] **步骤 3：实现最小 shell，不改变命令归属。** `workbenchShellView.js` 仅输出命令描述和本地图标的 `iconName`/`accessibleLabel`；`app.js` 将描述符绑定到已有 handler，而不是重写执行。把 Run/Snapshot/Arrange 移到 Top Command Bar；Activity/Primary 提供节点库、结果分析、运行、产物、诊断入口；保留现有左/右/底 splitter、折叠和 localStorage 键。`index.html` 为图标提供可访问名称或 tooltip，不能仅用无文本图标。

- [x] **步骤 4：实现视觉 token 和响应式规则。** 以 CSS 自定义属性集中 surface、border、文本、状态、间距、字号和焦点环；正文最小 12px，10px 仅限 HUD 元数据。删除未定义 `--ink` 和无语义的多重卡片边框。小屏转为可滚动单列，不能把 Canvas、Unity 或长工作流裁出固定视口；保留深色 Unity 场景区，不把整台工作台伪装成 VS Code。

- [x] **步骤 5：运行 shell 和现有回归。**

  运行：`node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs workflow_platform/frontend/tests/uiDomRefs.test.mjs workflow_platform/frontend/tests/uiEventBindingController.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs`

  预期：全部通过，且旧的无效 selector 已移除或由真实元素承接。

### Task 3：实现无副作用 GraphPresentation 与任务化 Inspector

**文件：**

- 新建：`workflow_platform/frontend/ui/graphPresentation.js`
- 新建：`workflow_platform/frontend/ui/inspectorPresentation.js`
- 新建：`workflow_platform/frontend/tests/graphPresentation.test.mjs`
- 新建：`workflow_platform/frontend/tests/inspectorPresentation.test.mjs`
- 修改：`workflow_platform/frontend/app.js`
- 修改：`workflow_platform/frontend/styles.css`
- 修改：`workflow_platform/frontend/tests/appRegression.test.mjs`
- 修改：`workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`

- [ ] **步骤 1：写失败的纯函数测试。** 为下列完整接口写测试，并覆盖幂等、无 mutation、外部边映射和 canonical selection：

  ```js
  export function createGraphPresentation({ nodes, edges, selection, statusByNodeId }) {
    return { cards: [], edges: [], canonicalNodeIdByCardId: {}, inspectorTargetByAction: {} };
  }

  export function createInspectorPresentation({ canonicalNode, workflowState, activeInspectorTab }) {
    return { targetId: canonicalNode.id, tabs: [], activeTab: activeInspectorTab, sections: [] };
  }
  ```

  断言同一 `groupId` 的 `processInput → process → processOutput` 只产生一个 `process-group` 卡片；外部输入边显示到卡片 input port、外部输出边从 output port 发出、内部边不画；点击三段微流程只返回 `{ type: 'select-inspector-tab', tab: 'input'|'process'|'output' }`，不改变 canonical node。Logic/VM 产生与 ProcessGroup 同样宽高和端口位置的原子卡片。

- [ ] **步骤 2：运行失败测试。**

  运行：`node --test workflow_platform/frontend/tests/graphPresentation.test.mjs workflow_platform/frontend/tests/inspectorPresentation.test.mjs workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`

  预期：失败，表明展示模块尚不存在；真实图结构和 fixture 不得被测试改写。

- [ ] **步骤 3：实现纯展示投影。** `graphPresentation.js` 只读取输入并返回短生命周期 card key；卡片永远保存 `canonicalNodeId`，但不创建持久 node id。`inspectorPresentation.js` 只根据 canonical selection 输出：Process 为概览/输入/过程/输出，VM 为概览/参数/预测结果/Unity 会话，Logic 为概览/条件/I/O 摘要。选择变化更新 Inspector 的目标数据，但不强制切走 Event Log/Dataflow/Unity Diagnostics。

- [ ] **步骤 4：把现有 renderer 接到投影。** 在 `app.js` 的 Canvas renderer 之前调用 `createGraphPresentation`，把 card action 映射回既有选中、右键、双击配置、运行和删除组 handler。卡片正文不放“查看结果”或导出按钮；VM 的预测结果 tab 提供进入结果分析的入口。保持既有 arrange、fit/pan/zoom、snapshot、edge 删除和运行时真实三节点模型。

- [ ] **步骤 5：运行视觉与投影回归。**

  运行：`node --test workflow_platform/frontend/tests/graphPresentation.test.mjs workflow_platform/frontend/tests/inspectorPresentation.test.mjs workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs workflow_platform/frontend/tests/workflowLayout.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs`

  预期：全部通过；不变性测试证明投影前后 workflow/request/artifact/snapshot/Unity payload 不变。

## Loop 3 / P1：Unity 工步、快捷操作、状态与诊断

### Task 4：创建 Unity 工业工步、HUD 和证据化状态投影

**文件：**

- 新建：`workflow_platform/frontend/ui/unityOperatorView.js`
- 新建：`workflow_platform/frontend/ui/diagnosticsPresentation.js`
- 新建：`workflow_platform/frontend/tests/unityOperatorView.test.mjs`
- 新建：`workflow_platform/frontend/tests/diagnosticsPresentation.test.mjs`
- 修改：`workflow_platform/frontend/ui/previewRuntimeStatusView.js`
- 修改：`workflow_platform/frontend/tests/previewRuntimeStatusView.test.mjs`
- 修改：`workflow_platform/frontend/app.js`
- 修改：`workflow_platform/frontend/index.html`
- 修改：`workflow_platform/frontend/styles.css`

- [ ] **步骤 1：写失败的状态映射测试。** 定义 `createUnityOperatorPresentation(context)` 和 `createDiagnosticItems(context)`；至少覆盖 command sent、waiting callback、callback received、frontend state updated、idle unconfirmed、warning、invalidated、timeout、artifact captured。测试必须明确禁止词：没有协议级 idle 事件时，任何默认/未知状态均不得返回 `Ready`、`Stable` 或“可安全下一次 preview”。

  ```js
  assert.equal(view.runtimeStatus.label, 'Unity idle 协议未确认');
  assert.equal(view.steps.at(-1).state, 'unconfirmed');
  assert.equal(view.primaryAction.enabled, false);
  ```

  诊断项必须保留 `severity`、`source`、`timestamp`、`nodeId?`、`sessionId?`、`artifactId?`、`evidence`、`navigationTarget?`，并且只读。

- [ ] **步骤 2：运行失败测试。**

  运行：`node --test workflow_platform/frontend/tests/unityOperatorView.test.mjs workflow_platform/frontend/tests/diagnosticsPresentation.test.mjs workflow_platform/frontend/tests/previewRuntimeStatusView.test.mjs`

  预期：失败，指出新映射尚未实现或旧 Ready 文案仍存在。

- [ ] **步骤 3：实现只读 Unity 与诊断 view model。** 工步固定为“工艺求解 → 输入实体准备 → 场景与误差场复核 → 仿真加工任务 → TriDexel 实体归档 → 下游交接”；HUD 仅显示已有 selected VM、session、result version、输入 artifact、prepared-scene owner、输出 artifact、厚度摘要和 `design_surface_error` 图例。维护/恢复操作收进折叠区；不增加相机、测量、剖切、点选或其他没有 bridge 支持的三维控制。

- [ ] **步骤 4：接入 Bottom Panel。** 将现有事件、数据流、Unity widget 状态派生为 `DiagnosticItem`，支持严重性/来源筛选和跳转 descriptor；跳转只调用既有 selection/导航 handler。将旧的 `Ready for next preview` 替换为证据化词汇，且 callback 只说明 callback 已收到，绝不等同于 PlayerLoop idle。

- [ ] **步骤 5：运行状态回归。**

  运行：`node --test workflow_platform/frontend/tests/unityOperatorView.test.mjs workflow_platform/frontend/tests/diagnosticsPresentation.test.mjs workflow_platform/frontend/tests/previewRuntimeStatusView.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs`

  预期：全部通过；测试中没有未证实的成功状态。

### Task 5：把“技术快捷操作”编排为既有命令的安全入口

**文件：**

- 新建：`workflow_platform/frontend/ui/technicalPreviewShortcut.js`
- 新建：`workflow_platform/frontend/tests/technicalPreviewShortcut.test.mjs`
- 修改：`workflow_platform/frontend/app.js`
- 修改：`workflow_platform/frontend/ui/unityOperatorView.js`
- 修改：`workflow_platform/frontend/tests/appRegression.test.mjs`

- [ ] **步骤 1：写失败的编排测试。** 为 `createTechnicalPreviewPlan(context)` 写测试，仅返回动作描述，不能向 Unity 发送命令。可用结果时动作顺序必须精确为：

  ```js
  ['validate-current-result', 'prepare-scene', 'clear-error-cloud',
   'apply-current-error-cloud', 'start-machining', 'wait-for-completed',
   'capture-tridexel', 'report-terminal-state']
  ```

  测试三个阻断情形：没有最新可用 prediction、initial guard 拒绝、warning/invalidated/timeout；它们必须返回空的后续命令列表。测试成功 capture 且没有 idle 证据时的终态为 `artifact-captured-unconfirmed-idle`，不包含第二次 preview。

- [ ] **步骤 2：运行失败测试。**

  运行：`node --test workflow_platform/frontend/tests/technicalPreviewShortcut.test.mjs`

  预期：失败，指出快捷编排模块不存在。

- [ ] **步骤 3：实现无副作用的计划函数。** `technicalPreviewShortcut.js` 只读 `latestPrediction`、已有 guard 状态和 widget 状态，返回 `{ allowed, reason, actions }`。它不得调用 prediction、改写 session、改写 artifact，也不得把 response 当成内部完成。

- [ ] **步骤 4：在 `app.js` 绑定到已有 handler。** 点击“技术快捷操作 · 执行预览工序”时，顺序调用已有 Prepare/clear/apply/Start/capture handler；不新建 Unity command、queue、guard、session schema 或 artifact 生成条件。每一步以 `command sent / callback received / unconfirmed / warning / timeout` 更新 view model；初始 guard 拒绝时零命令发出，中途异常立即停止后续步骤。

- [ ] **步骤 5：运行编排和 Unity 适配回归。**

  运行：`node --test workflow_platform/frontend/tests/technicalPreviewShortcut.test.mjs workflow_platform/frontend/tests/unityOperatorView.test.mjs workflow_platform/frontend/tests/previewRuntimeStatusView.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs`

  预期：全部通过；`virtualMachiningWidget.js` 与后端/Unity 文件没有功能性改动。

## Loop 4 / P1：结果分析与 VM 误差 CSV

### Task 6：实现当前 VM 的误差结果表投影

**文件：**

- 新建：`workflow_platform/frontend/ui/vmErrorResultAnalysis.js`
- 新建：`workflow_platform/frontend/tests/vmErrorResultAnalysis.test.mjs`
- 修改：`workflow_platform/frontend/app.js`
- 修改：`workflow_platform/frontend/index.html`
- 修改：`workflow_platform/frontend/styles.css`
- 修改：`workflow_platform/frontend/tests/appRegression.test.mjs`

- [ ] **步骤 1：写失败的表格语义测试。** 定义 `createVmErrorResultAnalysis({ workflow, vmNode, resultVersion, visualizationSession })`。只接受当前 VM 最新 `node.data.wallErrorPoints`，默认列和排序为 point ID、X/Y/Z local mm、design-surface error mm，按 `Math.abs(designSurfaceErrorMm)` 降序；更多列为 execution-surface error、computed actual thickness（明确 `derived`）、execution radial depth 和 stiffness N/mm。测试 Unity warning 不会把有效 prediction 伪装为计算失败；完整但 stale 结果仍可查看。

- [ ] **步骤 2：运行失败测试。**

  运行：`node --test workflow_platform/frontend/tests/vmErrorResultAnalysis.test.mjs`

  预期：失败，指出结果分析模块不存在。

- [ ] **步骤 3：实现表格和空态投影。** 没有当前完整点表时返回 `exportEnabled: false` 和明确原因；历史 result version 只显示可用元数据，绝不承诺历史点表或 CSV 重放。X/Y/Z 必须来自 `wallErrorPoints`，不能从 Unity machining payload 读取或转换；结果表和 Inspector 的 VM“预测结果”入口共用同一最新 result id。

- [ ] **步骤 4：接入 Activity/Editor 视图。** 添加“结果分析 → 误差结果表”活动入口与 Breadcrumb；卡片不放导出按钮，VM Inspector 的预测结果 tab 只提供进入结果分析的链接。用渐进披露展示更多列和元数据，默认界面仅显示当前任务、一条主要动作与必要原因。

- [ ] **步骤 5：运行表格回归。**

  运行：`node --test workflow_platform/frontend/tests/vmErrorResultAnalysis.test.mjs workflow_platform/frontend/tests/inspectorPresentation.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs`

  预期：全部通过；测试明确覆盖 no-result、stale、unknown optional fields 和 historical-metadata-only。

### Task 7：为 VM 误差结果实现确定性 CSV 导出

**文件：**

- 修改：`workflow_platform/frontend/ui/vmErrorResultAnalysis.js`
- 修改：`workflow_platform/frontend/tests/vmErrorResultAnalysis.test.mjs`
- 修改：`workflow_platform/frontend/app.js`

- [ ] **步骤 1：写失败的 CSV 合同测试。** 为 `buildWallErrorCsv(analysis)` 和 `buildWallErrorCsvFilename(context)` 写精确字节断言。测试 stable header 的顺序必须为：

  ```text
  workflow_id,run_id,vm_node_id,vm_node_label,node_result_version_id,
  execution_index,model_version,result_created_at,result_stale,stale_reason,
  parameter_base_version_id,visualization_session_id,point_id,
  x_mm,y_mm,z_mm,stiffness_n_per_mm,design_surface_error_mm,
  execution_surface_error_mm,computed_actual_thickness_mm,
  execution_radial_depth_mm
  ```

  文件名测试使用 `<workflow>__<vm-node>__wall-error__<result-version>__<timestamp>.csv`，非法字符替换、空白归一为连字符、空标签回退稳定 ID、UTC 时间戳 `YYYYMMDDTHHmmssZ`。测试 stale 表仍能导出、缺完整点表不能导出、optional fields 输出空单元格。

- [ ] **步骤 2：运行失败测试。**

  运行：`node --test workflow_platform/frontend/tests/vmErrorResultAnalysis.test.mjs --test-name-pattern="CSV|filename"`

  预期：失败，指出 CSV 函数不存在或列顺序不符。

- [ ] **步骤 3：实现确定性序列化与浏览器下载绑定。** CSV 行只由分析 view model 提供，所有字段按固定 header 顺序写出；在 `app.js` 通过 Blob/object URL 触发“导出误差结果表（CSV）”，随后清理 object URL。导出不得修改 WorkflowState、最新结果、artifact、session 或 prediction 数据；不得增加 Process 导出、结果包 JSON 或 adapter registry。

- [ ] **步骤 4：运行 CSV 与全量回归。**

  运行：`node --test workflow_platform/frontend/tests/vmErrorResultAnalysis.test.mjs workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs`

  预期：全部通过，且 CSV 不改变 fixture 的 wall-error/result/session 序列化。

## Loop 5 / P0：集成验证、人工证据与 Comet 交接

### Task 8：执行自动化、视觉和真 Unity 验收并记录未解决 Gate

**文件：**

- 修改：`docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-manual-matrix.md`
- 修改：`openspec/changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/tasks.md`
- 新建：`docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-report.md`

- [ ] **步骤 1：先运行完整自动化集合。**

  运行：`node --test workflow_platform/frontend/tests/*.mjs`

  预期：全部通过、零失败；若失败，先按 `systematic-debugging` 复现和定位，写最小失败测试，再修改对应 UI 层，禁止用删除断言掩盖问题。

- [ ] **步骤 2：检查展示层没有越过边界。**

  运行：`git diff --check -- workflow_platform/frontend`  
  运行：`git diff --name-only b6e45c9fecddedb47353a2145d29eea268b884e6 -- workflow_platform/frontend`

  预期：不存在后端、Unity Build、contracts、geometry/snapshot/executor 的改动；若发现非 UI boundary 文件，停止并记录为范围违例。

- [ ] **步骤 3：完成浏览器人工矩阵。** 在可访问的开发服务器上逐项验证 Top Command Bar、Activity、Canvas、分割器键盘操作、缩放/窄屏、中文/英文、工艺复合卡片、Logic/VM 同尺度、Inspector 不抢占诊断 tab、结果表、CSV 下载和 snapshot 恢复。每项在矩阵中链接截图、浏览器控制台输出或录屏路径。

- [ ] **步骤 4：完成真 Unity 人工矩阵。** 顺序执行参数化单 VM、导入 TriDexel、上游 computation-only、上游完整 TriDexel、Prepare 后切换 VM、callback timeout、warning/recovery、VM1→VM4、重复 VM2 preview。记录每步 command sent、callback、capture、warning/invalidated 的证据；若无协议 idle 事件，只能写“Unity idle 未确认”，不能写稳定成功。

- [ ] **步骤 5：生成交付报告并更新任务。** 报告按“自动化、浏览器、真 Unity、数据不变性、未解决 Gate”分节；明确隔离产品 UX 已实现的内容和 `workflow-tridexel-geometry-dataflow` 仍需解决的 runtime/protocol 风险。只有拥有相应证据时才勾选本 change 任务；不提交，不归档，等待 `/comet-verify` 的下一阶段决定。

## 自检清单

- [ ] 四个 delta spec 的要求均被上述 Task 1–8 覆盖：Shell（Task 2）、Canvas/Inspector（Task 3）、Unity operator（Task 4–5）、诊断与结果分析（Task 4、6–7）。
- [ ] 五个 Loop 均包含测试先行、最小实现、自动化回归和证据记录；没有为单一按钮或文案拆出独立 change。
- [ ] 所有新展示模块只有输入/输出 view model；没有新增 runtime id、持久化字段、后端请求字段、Unity bridge 方法或计算路径。
- [ ] CSV 的来源、列顺序、命名、stale 和空态规则与设计文档一致。
- [ ] 全文未安排提交；本 change 在用户已授权的当前混合工作区执行，并持续遵循 TDD。
