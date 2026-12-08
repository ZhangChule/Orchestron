# Loop 2：Canvas 与 Bottom Inspector 自动化证据

日期：2026-07-13

范围：仅覆盖 v1 Loop 2 的 Task 3（OpenSpec 2.3、2.4）。在用户明确允许的混合工作区中执行；未提交，也没有修改后端计算、wall-error 语义、GeometryArtifact/snapshot 契约、workflow executor、Unity Build 或 Unity bridge。

## RED → GREEN

先新增以下纯模块测试：

- `workflow_platform/frontend/tests/graphPresentation.test.mjs`
- `workflow_platform/frontend/tests/inspectorPresentation.test.mjs`

首次运行：

```text
node --test workflow_platform/frontend/tests/graphPresentation.test.mjs workflow_platform/frontend/tests/inspectorPresentation.test.mjs
```

结果：预期失败，两个错误均为 `ERR_MODULE_NOT_FOUND`，分别指出 `ui/graphPresentation.js` 和 `ui/inspectorPresentation.js` 尚不存在。

随后新增真实 Process group Input/Output 成员事实测试；在实现前，该测试按预期失败，因为 Inspector 仅返回通用运行时说明，而没有返回 `wtc-input-1`、`wtc-output-1` 及其 data role。

实现、复审修复与清理后，最终回归运行：

```text
node --check workflow_platform/frontend/app.js
node --test workflow_platform/frontend/tests/*.test.mjs
openspec validate d20260713-workflow-industrial-workbench-ux-redesign-v1 --strict
git diff --check
```

结果：283 tests passed, 0 failed；OpenSpec 严格校验通过；`git diff --check` 无空白错误（仅 Git 的既有 CRLF/LF 提示）。未暂存、未提交。

## 已验证行为

- `GraphPresentation` 是纯函数；同一输入重复投影结果相等，真实 graph、selection 与节点对象未写入临时 card key。
- 同一 `groupId` 的 `processInput → process → processOutput` 只显示一张 `process-group` 卡；canonical id 始终为真实 `process` 节点。
- 内部两条 edge 不进入投影视图；外部入边映射到复合卡 input port，外部出边映射自 output port；edge context menu 仍携带真实 edge index。
- Process、Logic、VM 使用相同 `220 × 124` card geometry；类型差异只由小图标、窄色轨与一行摘要表达。
- 复合卡 body 的双击、右键、运行与删除仍走 canonical process；端口仍指向真实 input/output node，因此已有连线校验保持不变。拖动复合卡时同步移动其真实三成员的位置。
- Process 微流程只发出 `select-inspector-tab` 描述符；页面处理只更新 Inspector 子页签，不重选节点，也不调用 Bottom Panel 页签切换。
- 旧 snapshot 若保留 `processInput` 或 `processOutput` 为 selection，Canvas 仍选中对应复合卡、Inspector/microflow 仍以真实 `process` 为瞬态目标；原始 selection、重新导出的 snapshot 和 `Run From Selected` 的 executor 输入均不被展示层改写。
- Bottom Inspector 的 Process tabs 为概览/输入/工艺/输出，Input 与 Output 从 retained group members 派生；VM 为概览/参数/预测结果/Unity 会话；Logic 为概览/条件/I-O。VM prediction result 仅保留禁用的“planned result analysis”入口，不提供 CSV 或 Process export。
- Canvas 可滚动内容坐标系统一用于卡片、SVG 边、拖拽与 drop；复合卡拖拽按可见卡片边界限位，同时移动真实三成员。卡片支持 Space 选择、Enter 配置和 Menu/Shift+F10 上下文菜单，后者在重绘前保存位置并将焦点送入首个可用菜单项。
- Inspector tab 使用 `tablist/tab/tabpanel`、关联 id、roving tabindex 与方向键/Home/End；新增可见文本均通过 `t()` 的中英文资源输出。
- VM Unity session 中 `ready` 表述为“会话已记录；Unity 运行时未确认”，`completed` 表述为“完成事件已记录；Unity idle 未确认”；session artifact 只显示该 session 的 `geometry_artifact_id`，不以 node 级 active ref 冒充。卡片状态将 `previewing`、failure、invalidated 和 runtime unstable 区分显示。

## 两轮独立复审

- 第一轮发现并修复：微流程事件冒泡/跨卡影响、selection 写回 snapshot 和 executor、隐藏成员导致的拖拽限位、Canvas 裁切与坐标不一致、键盘/ARIA 缺口、状态/i18n 与 fixture 坐标问题。
- 修复后第二轮分别从 UI 交互与数据/Unity 边界复审，均无 Critical 或 Important；确认没有修改 backend、workflow executor、snapshot schema、GeometryArtifact、Unity adapter/payload 或 Unity Build。

## 非证据与后续边界

- 未标记 2.5、Loop 3、Loop 4 或 Loop 5 完成；2.5 仍需浏览器宽/窄屏、高缩放、长流程性能与人工键盘菜单回归。
- 无头浏览器静态服务器探测已确认 HTTP 200，但截图环境没有稳定捕获模块绘制，因此不作为浏览器人工验收证据。
- 真实 Unity 多 VM preview、fit/pan/zoom 人工矩阵和结果表/CSV 仍属于后续任务；本轮没有将任何未确认 Unity 状态表述为稳定完成。
