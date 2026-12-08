# Loop 2：Canvas 视口与交互回归证据

日期：2026-07-13

范围：v1 的 Task 2.5。工作在用户明确允许的 v0/v1 混合工作区中进行；未暂存、未提交，也没有将 v0 的既有未提交改动归属给 v1。

本轮只实现和验证前端展示、交互投影与视口状态。没有修改后端计算、wall-error 语义、GeometryArtifact/snapshot 契约、workflow executor、process app、Unity Build 或 Unity bridge。

## 回归覆盖

- 混排 Process / Logic / VM 的真实节点、外部连线和 Process 三成员组仍由运行时模型保留；`GraphPresentation` 只投影一个可见 Process 复合卡片。
- 右键、双击、删除、Run From Selected 和 snapshot 仍路由到真实 canonical Process 节点。旧的 `processInput` / `processOutput` selection 只在展示层临时映射，不会写回 selection、snapshot 或 executor 输入。
- Process 微流程只发出 `select-inspector-tab` 描述符。它只切换 Bottom Inspector 的页签，不重选节点、不切 Bottom Panel 页签，也不发送运行命令。
- Fit、缩放、平移、滚动、拖拽和 catalog drop 都使用同一套 world/content 坐标。缩放值和滚动位置是 transient UI state，不会进入工作流、快照或 Unity payload。
- Fit 使用真实可见卡片边界；正/负坐标、缩放小于 1、显示原点变化及长流程都保留可达性。catalog 中的 Process 投放按可见复合卡片而非隐藏三成员 footprint 对齐。
- 画布展示层不再保留旧的 `960px` 空画布最小宽度：空画布会填充实际视口；自动 Arrange 的语义基线仍为 `960px`，因此不会因展示缩放或滚动条改变布局算法输入。
- 窄屏时 Canvas 维持唯一的工作流滚动区域；顶部命令区在极窄视口可在自身区域横向滚动，以保持完整命令文本而不撑宽页面。
- splitter、窗口 resize、Bottom Panel 折叠和布局恢复后会重新建立缩放画布表面；滚动条出现/消失最多触发一次受限补渲染，且维持同一个 world scroll 目标。

## 自动化验证

执行：

```text
node --check workflow_platform/frontend/app.js
node --test workflow_platform/frontend/tests/*.test.mjs
openspec validate d20260713-workflow-industrial-workbench-ux-redesign-v1 --strict
git diff --check
```

结果：

- 语法检查通过。
- 前端全量测试 `304 passed, 0 failed`。
- OpenSpec 严格校验通过。
- `git diff --check` 没有空白错误；Git 仅报告现有工作树的 CRLF/LF 转换提示。

关键回归包括：可见复合卡片拖拽边界、缩放后的 drop/drag 坐标、Fit 对远正/负坐标的可达性、显示原点变更后的 world scroll、窄屏单 Canvas 滚动区、滚动条反馈收敛、空画布无 `960px` 展示下限、真实 Process selection 兼容、Inspector 微流程 tab 路由、键盘菜单和 ARIA 关系。

## 正式本地服务与视觉烟测

- 正式入口：`http://localhost:8080/`。
- `GET /health` 返回 `ok`；`GET /api/virtual-machining/health` 返回 `{"status":"ok"}`。
- Unity WebGL `UnityBuild.wasm.gz` 返回 HTTP 200、`Content-Encoding: gzip` 和 `Content-Type: application/wasm`。
- 使用隔离的无头 Edge 观察 1440×900：空 Canvas 不再出现无意义的横向滚动条，视口控制与 Bottom Inspector 外观正常。
- 使用隔离的无头 Edge 观察 390×844：顶部命令区以自身横向滚动保留命令可读性；响应式壳层按纵向顺序呈现，不出现由 Canvas 展示宽度导致的整页横向溢出。

上述浏览器检查是服务可达与首屏视觉烟测，不等同于真实 Unity 加工或多 VM 生命周期验收；没有把 `ready`、资源可达或截图当作 Unity 内部稳定的证据。

## 独立复审与已知非阻塞项

两轮独立复审未发现 Critical 或 Important 问题，并确认没有越过数据/协议边界。

- 浏览器原生滚动在最左/最上边界不能始终保证 Fit 的固定 24px 留白。
- 非整数缩放在少数浏览器可能保留约 1px 的原生 overflow，不影响坐标、可达性或数据。
- 工具栏仍未提供 roving-arrow 导航，固定定位菜单也没有额外的视口碰撞避让；两者不影响当前键盘菜单、按钮 Tab 顺序或本任务的功能边界。

真实 Unity 多 VM 顺序、跳序、重复 preview 与恢复人工矩阵保持在 Loop 3，不能由本轮 UI 回归替代。
