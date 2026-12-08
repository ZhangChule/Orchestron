# 工业工作台 UX 重设计 v1：实施基线与边界记录

## 冻结点

| 项目 | 记录值 |
| --- | --- |
| OpenSpec change | `d20260713-workflow-industrial-workbench-ux-redesign-v1` |
| 实施基线 commit | `b6e45c9fecddedb47353a2145d29eea268b884e6` |
| 当前分支 | `feat/orchestron-functionblock-workflow` |
| 工作区状态 | **非干净**；v0 固定改动、v1 文档/fixture 与其他用户文件共存 |
| 当前执行方式 | 同一工作区执行；不创建分支、不使用 worktree、不执行 `git add` 或 `git commit` |
| 用户约束 | v0 未提交改动是固定基线，v1 不覆盖、不格式化、不提交这些改动 |

本记录只冻结归属与风险，**不表示工作树干净，也不表示 Unity runtime 已稳定**。任何后续验证报告都必须带运行时间、命令输出或人工证据位置，不能把此文档视为运行成功证据。

## v0 固定改动归属

以下内容在本 v1 Loop 1 开始前已存在于工作区，归属为
`workflow-platform-information-architecture-ui-redesign-v0`，本 change 只读保留：

| Git 状态（冻结时） | 路径 | v0 归属说明 | v1 处理规则 |
| --- | --- | --- | --- |
| `M` | `workflow_platform/frontend/app.js` | 工作台信息架构、命令归属和既有 UI 接入 | 禁止修改 |
| `M` | `workflow_platform/frontend/index.html` | v0 工作台区域和可访问结构 | 禁止修改 |
| `M` | `workflow_platform/frontend/runtime/workflowLayout.js` | v0 连线语义布局与可视范围约束 | 禁止修改 |
| `M` | `workflow_platform/frontend/styles.css` | v0 grid、splitter、Bottom Panel 与视觉调整 | 禁止修改 |
| `M` | `workflow_platform/frontend/tests/appRegression.test.mjs` | v0 UI/命令结构回归 | 禁止修改 |
| `M` | `workflow_platform/frontend/tests/workflowLayout.test.mjs` | v0 布局回归 | 禁止修改 |
| `??` | `workflow_platform/frontend/ui/domRefs.js` | v0 DOM 引用边界 | 禁止修改 |
| `??` | `workflow_platform/frontend/ui/eventBindingController.js` | v0 事件绑定边界 | 禁止修改 |
| `??` | `workflow_platform/frontend/ui/previewRuntimeStatusView.js` | v0 Unity preview 状态文案 helper | 禁止修改 |
| `??` | `workflow_platform/frontend/tests/uiDomRefs.test.mjs` | v0 DOM 引用测试 | 禁止修改 |
| `??` | `workflow_platform/frontend/tests/uiEventBindingController.test.mjs` | v0 事件绑定测试 | 禁止修改 |
| `??` | `workflow_platform/frontend/tests/uiPreviewRuntimeStatusView.test.mjs` | v0 状态文案测试 | 禁止修改 |
| `??` | [workflow-platform-information-architecture-ui-redesign-v0](../changes/workflow-platform-information-architecture-ui-redesign-v0/) | v0 proposal、design、tasks、人工验证与决策记录 | 只读参考 |

冻结时还存在 [伴随设计稿](../mockups/)、v1 OpenSpec/设计文档，以及若干 `tmp_workflow_*.png`。它们不属于本表列出的 v0 产品改动；除本 change 明确产出的 v1 文件外，一律保留原状，不以整理工作区名义删除或移动。

## v1 不可跨越的边界

- 不修改 `/prediction/wall-error` 请求/响应、wall-error/厚度计算、Workflow executor、process app、GeometryArtifact/snapshot schema、Unity Build、Unity bridge 或既有 guard/queue 语义。
- UI 只能读取并投影 `nodes`、`edges`、WorkflowState、result、artifact、VisualizationSession 和现有 Unity 事件；不能写入新的持久 node id、edge、snapshot 字段或 backend payload。
- 发现需要跨越上述边界时，停止当前 Loop，记录复现证据，并转交 `workflow-tridexel-geometry-dataflow` 或新的 runtime change。
- 由于用户要求不提交，v0 与 v1 在同一脏工作区混合是已接受但持续存在的风险；每个 v1 改动都必须限定在本 change 的允许文件，并通过 `git diff -- <path>` 审查范围。

## 已知风险

| 优先级 | 风险 | 已知证据/来源 | v1 的正确处理 |
| --- | --- | --- | --- |
| P0 | Unity 的 `SendMessage`、完成回调或前端计时均不能证明内部场景、PlayerLoop、TriDexel import、error cloud 和 machining job 已经稳定空闲。 | [Unity preview runtime 稳定性记录](../changes/workflow-tridexel-geometry-dataflow/unity-preview-runtime-stability-plan.md)；人工出现 `table index is out of bounds`、`null function`、`memory access out of bounds`、递归 PlayerLoop。 | 不把 `Ready`/`Stable` 当作无证据状态；真实 Unity 结果必须记录为通过、未确认或失败。 |
| P0 | VM3 首次 preview 可 invalidated，VM4 可随后成功；VM1→VM4 后重复 VM2 可使前端无响应。 | 同一 Unity runtime 稳定性记录。 | 保留顺序、多 VM、重复 VM2 的人工用例；不能用单次成功掩盖。 |
| P0 | v0/v1 同一脏工作区且禁止提交，存在误覆盖、误归属和无法用提交切分回滚面的风险。 | 本文冻结点与用户明确授权。 | 不修改 v0 文件；只新增/修改已授权 v1 文件；每轮记录范围和测试证据。 |
| P1 | 当前 UI 尚未在宽/窄屏、125%/150% 缩放、中文/英文、键盘/ARIA 下完成本 v1 人工验收。 | 尚无本 change 的浏览器人工证据。 | 使用人工矩阵逐项记录截图、DOM/ARIA 检查或失败日志。 |
| P1 | VM 结果分析/CSV 是 v1 后续 Loop 工作；当前 fixture 仅冻结数据源，不代表用户界面或导出已完成。 | Loop 1 fixture 与 OpenSpec Loop 4。 | 仅把 `node.data.wallErrorPoints` 作为未来 CSV 的基线；不宣称已有导出能力。 |

## Loop 1 自动化证据

| 项目 | 命令 | 结果 | 记录位置 |
| --- | --- | --- | --- |
| fixture RED | `node --test workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`（fixture 创建前） | 如预期失败：`ERR_MODULE_NOT_FOUND`，缺失 `tests/fixtures/industrialWorkbenchFixture.mjs`。 | [fixture RED 记录](https://github.com/ZhangChule/Orchestron/blob/fa2efee8c6bfb4806721073e52b0da9c70a48805/docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-loop1-tdd-red.md) |
| Unity adapter fixture RED | `node --test workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`（adapter fixture 修正前） | 如预期失败：缺失 `unityAdapterInput`，且旧 payload 与真实 adapter 输出不一致。 | [Unity adapter fixture RED 记录](https://github.com/ZhangChule/Orchestron/blob/fa2efee8c6bfb4806721073e52b0da9c70a48805/docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-loop1-tdd-red-unity-adapter-contract.md) |
| fixture GREEN | `node --test workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs` | 2026-07-13 本 Loop 新鲜运行：4 passed、0 failed。 | `workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs` |
| 全量前端回归 | `node --test workflow_platform/frontend/tests/*.mjs` | 2026-07-13 本 Loop 新鲜运行：231 passed、0 failed、0 skipped。 | 当时的本地执行日志（未纳入版本库） |

## 允许的 Loop 1 文件范围

- `workflow_platform/frontend/tests/fixtures/industrialWorkbenchFixture.mjs`
- `workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs`
- [2026-07-13-industrial-workbench-ux-redesign-v1-baseline.md](./2026-07-13-industrial-workbench-ux-redesign-v1-baseline.md)
- [2026-07-13-industrial-workbench-ux-redesign-v1-manual-matrix.md](./2026-07-13-industrial-workbench-ux-redesign-v1-manual-matrix.md)
- [fixture RED 记录](https://github.com/ZhangChule/Orchestron/blob/fa2efee8c6bfb4806721073e52b0da9c70a48805/docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-loop1-tdd-red.md)
- [Unity adapter fixture RED 记录](https://github.com/ZhangChule/Orchestron/blob/fa2efee8c6bfb4806721073e52b0da9c70a48805/docs/superpowers/verification/2026-07-13-industrial-workbench-ux-redesign-v1-loop1-tdd-red-unity-adapter-contract.md)
- [当时的实施计划](https://github.com/ZhangChule/Orchestron/blob/fa2efee8c6bfb4806721073e52b0da9c70a48805/docs/superpowers/plans/2026-07-13-industrial-workbench-ux-redesign-v1.md)与[任务清单](../changes/d20260713-workflow-industrial-workbench-ux-redesign-v1/tasks.md)（仅在真实证据后勾选）

除上述范围外，本 Loop 1 不得产生产品代码变更。
