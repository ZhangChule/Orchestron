# 人工验证说明

本说明用于验证 `workflow-platform-information-architecture-ui-redesign-v0` 的前端信息架构与模块化 UI 调整。验证重点是交互清晰、入口不丢失、布局可恢复，不验证 Unity runtime 的深层协议稳定性。

## 1. 启动与基础检查

1. 重新构建并启动 workflow 前端。
2. 打开 `http://localhost:8080/`。
3. 确认页面不再空白，左侧能看到 `Nodes` 模块。
4. 打开 DevTools Console，确认没有 `SyntaxError`、模块加载失败或 bootstrap error。
5. 确认主界面分为：顶部命令栏、左侧 Nodes、中央 Canvas、右侧 Virtual Machining、底部 Bottom Panel。

## 2. Nodes 与全局命令栏

1. 在左侧 `Nodes` 中确认 Process Nodes、Logic Nodes、Virtual Nodes 位于同一模块。
2. 添加一个 Logic Node，确认可选择 condition / stop / parameter-update / human-review。
3. 添加一个 Virtual Node，确认节点出现在 Canvas 中。
4. 确认早期 demo 入口位于 `Examples / Dev Tools`，不再占据主 toolbar。
5. 确认主 toolbar 只保留全局命令：Export Snapshot、Import Snapshot、Arrange Canvas、Run From Selected、Run Workflow。
6. 确认 Configure Node、Open App、Clear Links 仍可通过节点右键菜单访问。

## 3. Canvas 与布局

1. 拖动左侧 Nodes 与 Canvas 之间的 splitter，确认左侧宽度可调整。
2. 拖动 Canvas 与右侧 Virtual Machining 之间的 splitter，确认右侧 Unity 区域可变宽。
3. 拖动 Canvas 与 Bottom Panel 之间的 splitter，确认底部面板高度可调整。
4. 点击 Bottom Panel 的 Collapse，确认它变为最小化条，而不是彻底消失。
5. 再次点击同一个控件，确认 Bottom Panel 可以展开，并且仍保留上一次选中的 tab。
6. 重复折叠 / 展开两次，确认不会出现只能折叠不能展开的状态。
7. 刷新页面，确认布局尺寸与 Bottom Panel 状态能恢复到合理状态。

## 3.1 Arrange Canvas 语义布局

1. 创建或导入一个包含多阶段连线的 workflow，例如 VM -> condition -> WTC -> parameter-update -> VM。
2. 点击 Arrange Canvas。
3. 确认源节点位于左侧，下游节点按连线方向逐层向右排列。
4. 确认 WTC 这类工艺节点组内部仍保持 input -> process -> output 的局部顺序。
5. 如果存在支线，确认支线在同一层纵向展开，而不是与主线重叠。
6. 确认节点之间的连线关系比纯顺序排列更容易追踪，接近 n8n 一类工作流工具的左到右阅读方式。


## 3.2 Arrange Canvas 与 Link 右键删除

1. 创建一条较长的 workflow，例如 VM -> condition -> WTC -> parameter-update -> VM -> WTC -> parameter-update -> VM。
2. 点击 Arrange Canvas，确认节点没有超出当前可视画布宽度；如果流程较长，下游节点应换到下一行，而不是排到视野外。
3. 右键任意一条连线，确认出现 Delete Link。
4. 点击 Delete Link，确认只有该连线被删除，其他连线保留。
5. 右键节点，确认节点菜单仍保留 Configure Node / Run Workflow / Open App / Delete Node，不再显示全局 Clear Links。
## 4. Bottom Panel

1. 在 Bottom Panel 中切换 Event Log、Dataflow State、Unity Diagnostics、Inspector。
2. 选择一个节点，确认 Inspector tab 能展示对应节点信息。
3. 运行一次简单 workflow，确认 Event Log 中能看到事件。
4. 打开 Dataflow State，确认能看到 state / result / artifact 等摘要。
5. 打开 Unity Diagnostics，确认 selected VM、preview session、runtime warning 信息不会被截断到无法阅读。

## 5. Virtual Machining 面板

1. 选择一个 Virtual Machining 节点。
2. 确认右侧标题区域显示当前 VM 的 node、session、result、artifact 摘要。
3. 确认右侧主要空间优先展示 Unity Machining Scene。
4. 确认 Geometry Data 控件默认可折叠，Import / Export TriDexel 不再挤占主要预览区域。
5. 点击 Prepare Scene 后，确认 Apply Error Cloud / Start Cutting 的可用状态与当前 VM 的准备状态一致。
6. 如果出现 Unity runtime warning，确认状态信息能在选中 VM 时以简洁文案显示。

## 6. Snapshot 与恢复

1. 创建或导入一个 workflow。
2. 点击 Export Snapshot，确认能下载 snapshot JSON。
3. 刷新页面。
4. 点击 Import Snapshot，导入刚才导出的文件。
5. 确认节点、连线、WorkflowState、Event Log、Dataflow State 能恢复。
6. 确认 snapshot 入口在全局命令栏，而不是 Bottom Panel tab。

## 7. 语言切换

1. 将 Language 切换为中文，确认顶部、Nodes、Canvas、Bottom Panel、Virtual Machining 的主要文案显示为中文。
2. 将 Language 切换为 English，确认同一区域显示为英文。
3. 确认关键区域的可访问性标签也参与切换：Nodes、Canvas、Bottom Panel、Virtual Machining。
4. 确认页面和文档不再出现 `U+FFFD` replacement character 或明显乱码。

## 8. 回归命令

在项目根目录执行：

```powershell
node --check workflow_platform/frontend/app.js
node --check workflow_platform/frontend/ui/domRefs.js
node --check workflow_platform/frontend/ui/previewRuntimeStatusView.js
node --check workflow_platform/frontend/ui/eventBindingController.js
node --test workflow_platform/frontend/tests/*.mjs
```

如需重新构建 Docker 前端服务：

```powershell
docker compose -f workflow_platform/docker/compose.yml up -d --build workflow-platform
```

## 9. 非目标

1. 本 change 不重写 Unity runtime 协议。
2. 本 change 不实现完整 VS Code dock layout engine。
3. 本 change 不迁移 React / Vue / Svelte。
4. 本 change 不重写 geometry artifact 或 thickness field 语义。

## 10. Command ownership verification

Use this section to verify the next command ownership cleanup build. It follows [interaction-command-model.md](./interaction-command-model.md).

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

Manual checks:

1. Select a Process node. Inspector should show selected-object information, not primary Run / Open App / Delete controls. The node right-click menu should provide Configure Node, Run From This Node, Open App, and Delete Node.
2. Select a Logic node. Inspector should show selected-object information, not execution controls. The node right-click menu should not show Open App or Preview Cutting.
3. Select a Virtual Machining node with a fresh wall-error result. The node right-click menu should provide Preview Cutting as a shortcut. The Virtual Machining widget should still own Prepare Scene, Apply Current VM Error Cloud, Start Cutting, Reset Scene, and Reload Runtime.
4. Right-click a link. Delete Link should be available there, and global Clear Links should not reappear in node menus.
5. Confirm Top Command Bar only carries global workflow actions: Run Workflow, Run From Selected, Arrange Canvas, Snapshot import/export, language/API controls.
6. Confirm Bottom Panel remains an output and diagnostics surface rather than a second node command panel.
