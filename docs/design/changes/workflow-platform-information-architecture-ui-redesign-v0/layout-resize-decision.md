# Layout Resize Decision

## 结论

当前用户目标已经从“临时放大 Unity 区域”升级为“更接近 VS Code 的组件化可拖拽工作台”。因此，`Focus Unity` 不应作为最终 UX 方案，只能作为临时焦点模式或后续可移除控件。

后续 build 应优先实现轻量 splitter，而不是继续堆叠单用途按钮。

## 近期目标

- 左侧 Nodes / 中央 Canvas / 右侧 Virtual Machining 区域可以拖拽调整宽度。
- Canvas / Bottom Panel 可以拖拽调整高度。
- Unity Machining Scene 通过布局占比获得更大可视空间，而不是依赖 `Focus Unity`。
- 布局状态持久化到 localStorage。
- Reset Layout 只重置 UI 尺寸，不改变 workflow graph、runtime state、snapshot、Unity session 或 geometry artifact。

## 组件边界

后续应为主要区域补充稳定标记：

- `data-workbench-region`: left / canvas / right / bottom。
- `data-workbench-widget`: nodes、workflow-canvas、unity-machining、event-log、dataflow-state、unity-diagnostics、inspector。

这些标记用于后续模块化与测试，不要求本阶段实现完整 dock layout。

## 非目标

- 不实现任意 widget 拖拽停靠。
- 不引入重型 dock layout 依赖。
- 不改变 workflow runtime、Unity payload、geometry artifact、snapshot 语义。
- 不通过 Focus Unity 继续替代真实布局能力。

## 验证重点

1. 拖拽 splitter 后 Unity Machining Scene 能获得更大空间。
2. 刷新页面后布局比例能恢复。
3. Reset Layout 不影响工作流节点、连线、运行状态和导入的 snapshot。
4. Bottom Panel 折叠/展开与 splitter 不冲突。
5. 移动端或窄屏下布局不重叠，退化为可滚动纵向模块。
