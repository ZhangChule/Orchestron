# Loop 3.1：Unity 工步与信息层级证据

日期：2026-07-14

## 已验收范围

本切片只完成 Unity 操作员展示层，不改变后端计算、wall-error 语义、GeometryArtifact/snapshot、workflow executor、Unity bridge、Unity Build 或既有 Unity command/guard/queue 行为。

- `unityOperatorView` 将当前选择的 VM 投影为六个工步：工艺求解、输入实体准备、场景与误差场复核、仿真加工任务、TriDexel 实体归档、下游交接。
- Unity 右侧栏默认只保留短的当前 VM / 场景状态；完整 VM、prepared-scene owner、session、result、artifact、厚度和设计面误差证据收进默认折叠的 Context，长值在展开后换行显示。
- Bottom Unity Diagnostics 只保留待捕获 TriDexel、运行时状态和运行时警告，不再重复右侧的 VM、session 和 prepared scene 事实。
- Nodes、Run、Artifacts、Diagnostics 是安全的工作台导航入口：分别聚焦节点库、聚焦 Run Workflow（不执行）、打开 Dataflow State、打开 Unity Diagnostics；Results 仍显式禁用并留给 Loop 4。

本切片没有实现技术快捷操作（3.2）、全局状态词汇替换（3.3）、`DiagnosticItem` 筛选/跳转（3.4）或真实 Unity 多 VM 矩阵（3.5）。旧的全局 `Ready for next preview` 文案未被当作 Unity 稳定证据。

## 自动化与服务证据

```text
node --check workflow_platform/frontend/app.js
node --check workflow_platform/frontend/ui/eventBindingController.js
node --test workflow_platform/frontend/tests/*.mjs
openspec validate d20260713-workflow-industrial-workbench-ux-redesign-v1 --strict
git diff --check
```

结果：330 passed，0 failed；OpenSpec strict validation 通过；无 patch whitespace 错误。环境仍会输出既有 `NODE_TLS_REJECT_UNAUTHORIZED=0` 警告和工作区 CRLF 提示，均非本切片失败。

本地服务以 `docker compose -f workflow_platform/docker/compose.yml up -d --build` 重建；`http://localhost:8080/health` 返回 `ok`。根页面确认包含折叠 Context、完整 evidence 区和四个可用活动入口，且没有旧的 Nodes `active` / `aria-current` 状态。

## 复审与人工 Gate

独立规格复审和质量复审均无阻塞。质量复审发现并在同一 Gate 的唯一一次界定修正中关闭两项问题：展开 Context 后的长 ID 可读性，以及活动入口的虚假持久“当前页”状态。

2026-07-14，用户在 localhost Gate 后明确回复“通过”。人工验收覆盖：折叠/展开的 Unity 证据层级、四个活动入口的无副作用导航，以及 Bottom Unity Diagnostics 去重。

## 后续 Gate 约束

自 2026-07-14 起，后续每个 Loop 最长 30 分钟，只能交付一个可见纵向切片和单一 localhost 人工 Gate（最多三项核验）。用户明确回复“通过 / 调整 / 停止”前，不得进入下一 Loop；同一 Gate 最多接受一轮已界定修正。
