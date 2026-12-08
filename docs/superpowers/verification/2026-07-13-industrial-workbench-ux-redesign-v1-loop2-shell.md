# 工业工作台 UX 重设计 v1：Loop 2 Shell 自动化证据

## 范围

本 Loop 仅完成工作台 shell、视觉 token、命令 descriptor、DOM/ARIA 和既有命令的事件接入：

- 顶部命令栏承接既有 Run、Snapshot 与 Arrange handler；没有新建运行、快照或布局语义。
- 增加活动入口、主编辑区、Unity 侧栏、Bottom Panel 与状态栏的职责语义。
- 保留左/右/底部 splitter、其 localStorage 布局键和原有拖拽逻辑；新增键盘调整及同步的 `aria-valuenow`。
- 状态栏只陈述“命令栏已就绪 / Command bar ready”，不读取或替代 Unity runtime 状态。
- 结果分析入口明确标为禁用的“后续”能力；没有伪造结果分析、导出、Unity 或后端功能。

没有修改 workflow executor、WorkflowState/schema、snapshot/GeometryArtifact、wall-error 计算、Unity adapter/bridge 或 Unity runtime 语义。

## TDD RED 记录

> 审计说明：以下 RED 由本实施会话在对应最小实现前运行；本文在全部 GREEN 后落盘，文件系统时间本身不能独立证明先后。它是命令和失败原因的持久转录，不是 Unity/runtime 运行日志。

| 阶段 | 命令 | 预期且实际的 RED 原因 |
| --- | --- | --- |
| descriptor 与 DOM 合同 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | `ERR_MODULE_NOT_FOUND`：`ui/workbenchShellView.js` 尚不存在。 |
| descriptor 事件映射 | `node --test workflow_platform/frontend/tests/uiEventBindingController.test.mjs` | 测试自定义 `commandDescriptors` 时不存在 click listener，证明 controller 尚未读取 `elementKey`/`handlerKey`。 |
| token/响应式规则 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | 缺少 `--surface-raised`，且旧样式仍有未定义的 `var(--ink)`。 |
| 活动入口语义 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | 缺少 `data-workbench-activity="nodes"` 等职责入口。 |
| splitter 键盘/ARIA 同步 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | 缺少 `resizeWorkbenchSplitterWithKeyboard` 和布局值同步代码。 |
| 复审：状态栏 i18n | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | 英文输入仍得到硬编码的“工作台状态：…”，且 `app.js` 未通过 `t()` 提供无障碍前缀。 |
| 复审：静态 ARIA 审计 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | `logicNodeKind` 等静态 `aria-label` 没有 `data-i18n-aria-label` 与双语资源。 |
| 复审：字号与短视口出口 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | 状态栏为 `11px`，主要 shell 层仍以 `overflow: hidden` 截断短视口内容。 |
| 复审：默认 Inspector | `node --test workflow_platform/frontend/tests/appRegression.test.mjs` | 无存储时 `restoreBottomPanelState()` 回退到 `event-log`，而非 Inspector。 |
| 复审：英文 Unity 操作说明 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | `en.virtual.controlHelp` 与 `en.virtual.startCuttingHelp` 含有中文字符。 |
| 复审：Scene Controls 最终字号 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | `.virtual-dock header span` 的 `11px` 规则匹配 Scene Controls，且 specificity 高于 `.virtual-control-group > span` 的 `12px`。 |
| 质量审查：命令描述器单一来源 | `node --test workflow_platform/frontend/tests/uiEventBindingController.test.mjs` | controller 内存在 `LEGACY_WORKBENCH_COMMAND_DESCRIPTORS`，空参数时会成为第二份全局 shell 命令映射。 |
| 质量审查：普通文本 i18n 审计 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | index 全量 `data-i18n` / `data-i18n-aria-label` / `data-i18n-title` 审计仅发现 `zh:dialog.title`、`en:dialog.title` 缺失。 |

## 回归中的根因与最小修复

一次既有回归失败可稳定复现：

```text
node --test workflow_platform/frontend/tests/appRegression.test.mjs ...
AssertionError: app module entry uses an explicit UI redesign version ...
expected ./app.js?v=workflow-platform-ia-ui-redesign-v\d+
```

根因是本 Loop 为避免浏览器缓存将 app query 名称改为新前缀，而既有回归明确把
`workflow-platform-ia-ui-redesign-vN` 作为兼容合同。最小修复仅将 app entry 设为
`./app.js?v=workflow-platform-ia-ui-redesign-v11`；仍会失效旧缓存，不改变运行时行为。

## GREEN 证据

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 本轮复审目标合同 | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs` | 12 passed, 0 failed。 |
| 本轮质量审查目标合同 | `node --test workflow_platform/frontend/tests/uiEventBindingController.test.mjs workflow_platform/frontend/tests/workbenchShellView.test.mjs` | 18 passed, 0 failed。 |
| Shell + 既有相关回归（含复审合同） | `node --test workflow_platform/frontend/tests/workbenchShellView.test.mjs workflow_platform/frontend/tests/uiDomRefs.test.mjs workflow_platform/frontend/tests/uiEventBindingController.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs` | 91 passed, 0 failed。 |
| 全量前端回归 | `node --test workflow_platform/frontend/tests/*.mjs` | 247 passed, 0 failed, 0 skipped。 |
| OpenSpec | `openspec validate d20260713-workflow-industrial-workbench-ux-redesign-v1 --strict` | valid。环境仍输出既有 `NODE_TLS_REJECT_UNAUTHORIZED=0` 警告，非本 Loop 新增失败。 |
| diff 格式 | `git diff --check` | 无 patch whitespace 错误；仅报告既有/工作区的 CRLF→LF 提示。 |

## 未执行的人工证据

- 尚未启动浏览器执行 125%/150% 缩放、中文/英文切换、窄屏滚动和实际键盘操作；这些仍保留在人工矩阵中，不能由 DOM 单测替代。
- 本次短视口/高缩放修复仅由 CSS 静态合同验证“存在可滚动出口和最小内容高度”，**不是实际浏览器验证**。
- 未启动 Unity build、未发送 Unity 命令、未运行多 VM preview；本 Loop 不将任何 Unity 稳定性标为通过。
- 当前工作区按用户授权继续混合 v0/v1 未提交改动；本 Loop 未执行 `git add`、`git commit` 或任何重置操作。
