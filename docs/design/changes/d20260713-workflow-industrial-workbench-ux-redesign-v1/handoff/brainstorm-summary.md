# Brainstorm Summary

- Change: `d20260713-workflow-industrial-workbench-ux-redesign-v1`
- Date: 2026-07-13
- Status: 用户已确认五部分设计与 v2 视觉伴随稿；可进入 Design Step 2。

## 确认的技术方案

1. **工作台与视觉语言**
   - 采用“混合工程控制台”：浅色 Workflow / 数据区与深色 Unity 场景区并置；信息层级借鉴 VS Code workbench 的部件职责，而非复制 IDE 外观。
   - 保留现有左、右、底部 splitter、折叠与布局持久化；不建设完整任意 dock layout engine。
   - 顶部命令栏、活动入口、主编辑区、Unity 次级侧栏、Bottom Panel 与状态栏职责固定；Inspector、事件、数据流与 Unity 诊断是 Bottom Panel 的同级 tab。采用低铬表面、统一线性图标、文本化状态与渐进披露。

2. **界面视图模型与节点表达**
   - 使用“界面视图模型（只读展示映射）”。它仅从既有 WorkflowState、真实 node id、edge、snapshot、executor、请求结果和 Unity payload 派生 UI；不得写回或改变任何计算、契约或执行语义。
   - 运行时保留 `processInput → process → processOutput`、真实 node id 与内部 edge。默认画布将其映射为一个与 Logic / VM 等尺度的复合 Process Card；外部输入/输出边分别映射到真实 input/output，内部边隐藏。
   - canonical selection 仍是 `process`。微流程点击只切换 Bottom Inspector 的输入/过程/输出页签；Logic 与 VM 维持原子节点。所有节点统一为“图标 + 名称 + 引用 + 一行状态/摘要”，节点卡片不承载结果导出动作。

3. **Bottom Inspector 与结果分析**
   - 选中 Process 时提供：概览、输入、过程、输出；首版不提供工艺结果包、通用 Process 导出、adapter registry 或其他后处理视图。
   - 选中 VM 时提供：概览、参数、预测结果、Unity 会话；预测结果入口通向工作台活动入口“结果分析”。
   - v1 唯一用户可见导出为“误差结果表（CSV）”：只导出当前 VM 最新预测结果，文件名为 `<workflow>__<vm-node>__wall-error__<result-version>__<timestamp>.csv`。
   - 误差表默认列为测点 ID、工件坐标 X/Y/Z（mm）、设计面误差（mm），按绝对设计面误差降序；展开列为执行面误差、推导实际厚度、执行径向切深、刚度。CSV 使用既有 `wallErrorPoints`，不得使用 Unity 坐标转换后的 machining payload；当前完整点表即使 stale 仍可查看/导出并显著标注原因，缺少完整点表才禁用导出；历史结果只显示元数据，不承诺历史完整点表。

4. **Unity 工业工序与诊断**
   - Unity 区按“工艺求解 → 输入实体准备 → 场景与误差场复核 → 仿真加工任务 → TriDexel 实体归档 → 下游交接”呈现，维护/恢复命令独立收纳。
   - “技术快捷操作 · 执行预览工序”从当前 VM 的已有最新预测结果开始，复用既有 guard 与队列，依次执行：校验结果、重置/导入实体、清理旧云图、应用当前云图、启动加工、等待回调、捕获 TriDexel artifact；绝不自动重算预测。
   - 状态必须区分命令发送、等待 completed、回调接收、前端状态更新、idle 协议未确认、invalidated/warning/recovery；不得把固定等待或 completed 回调表述为 Unity 已稳定或 Ready。已收到 callback 后可按既有流程捕获 artifact；捕获后若 idle 未确认，显示“artifact 已捕获、idle 未确认”并终止快捷操作，而非丢弃 artifact 或开始下一 preview。
   - Unity HUD 至少显示 selected VM、session、result、输入/输出 artifact、prepared-scene owner、厚度摘要和带单位的设计面误差图例。没有 bridge 支持的相机、剖切、测量、点选等三维交互不出现为功能承诺。
   - 诊断是只读 UI 派生模型，可按 run、node、session、artifact 关联并跳转；不新增后端事件 schema。

5. **实施边界与开发闭环**
   - v0 未提交前端工作树是固定、只读的实施基线。v1 不能混入、覆盖或提交 v0 改动；开始实现前需要记录可复现基线与文件归属。
   - 严格不改 `/prediction/wall-error`、厚度/误差计算、GeometryArtifact/snapshot 契约、workflow executor、process apps、Unity Build 或 Unity bridge。
   - 开发收敛为五个可回退 Loop：
     1. 基线、边界、fixture 与规格；
     2. Shell、视觉语言、Canvas 与 Inspector；
     3. Unity 工步、快捷操作、状态与诊断；
     4. 结果分析与 VM CSV；
     5. 集成验证、Unity 人工矩阵与证据。

6. **视觉确认**
   - 用户确认以 v3 的 VS Code 映射结构为视觉基线，并确认 [industrial-workbench-v2.html](../../../mockups/245-1783917360/industrial-workbench-v2.html) 的方向：可见 splitter、统一线性图标、VM 与 Inspector 同选中对象、一个 Unity 主操作/五步时间线/大视口、独立结果分析视图。

## 关键取舍与风险

- 复合节点是 UI 映射而非运行时迁移，以保护既有执行、布局、删除组、snapshot 和向后兼容。
- Unity 缺少协议级 idle 事件时，UI 只能呈现未确认与恢复路径；不能以视觉重构掩盖 runtime 稳定性问题。
- v1 不提前抽象没有实际用户场景的 Process result package 或 adapter registry；VM CSV 是已确认的最小后处理切片。
- 视觉重构不得让窄屏、长流程、高缩放或键盘访问退化；状态必须文本、颜色、图标三者一致。

## 测试策略

- 视图模型、节点投影、Inspector、状态词汇、结果表与 CSV 采用测试先行；验证其只读性与确定性。
- 每个 Loop 对比 wall-error request/response 处理、GeometryArtifact JSON、snapshot 与 Unity payload；任何语义差异都停止并转交相应 runtime change。
- Unity 先以既有 adapter/guard/状态 fixture 验证，再在真实 Unity build 上执行单 VM、导入 TriDexel、上游 VM、多 VM、warning/recovery、重复 preview 的人工矩阵。mock 成功不替代稳定性证据。
- 每个 Loop 收集自动化与人工证据、更新 [tasks.md](../tasks.md)，并形成可回退提交。

## Spec Patch

创建四个新增 delta capability：

- `industrial-workbench-shell`
- `workflow-canvas-node-presentation`
- `virtual-machining-operator-console`
- `workflow-diagnostics-and-vm-result-analysis`

其中第四项替代 Open 阶段草案中的 `workflow-diagnostics-and-result-packages`：删除未确认的通用结果包和 adapter registry 范围，明确为诊断关联、项目内结果分析和当前 VM 误差 CSV 导出。
