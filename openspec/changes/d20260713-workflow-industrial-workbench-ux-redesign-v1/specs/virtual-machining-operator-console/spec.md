# virtual-machining-operator-console Specification

## Purpose

定义既有虚拟加工与 Unity 预览能力的工业操作员 UI。该 capability 只重组已有前端命令、guard、session 和状态事实；前端可兼容已声明的 Preview Operation Bridge v2，不实现 Unity Build/C# 或宣称不存在的 runtime 稳定性。

## ADDED Requirements

### Requirement: Unity 工业步骤映射

系统 SHALL 将当前 VM 的已有事实映射为以下五个工业步骤：工艺求解、输入实体准备、场景复核、仿真加工、TriDexel 实体归档。每步 SHALL 显示当前事实、阻塞原因或已有产物，而不是仅显示装饰性进度。下游消费者属于 Inspector/Dataflow 事实，不作为 Unity 侧栏的第六阶段。

#### Scenario: 预测已完成但未准备场景

- **GIVEN** VM 已有最新预测结果，且当前 Unity scene 未准备
- **WHEN** 用户查看 Unity 区
- **THEN** 工艺求解显示为已有结果，输入实体准备显示为当前或待执行步骤
- **AND** 仿真加工任务不显示为已完成或稳定

#### Scenario: 已捕获 TriDexel 输出

- **GIVEN** 既有前端流程已收到有效完成事件并捕获 TriDexel artifact
- **WHEN** Unity 区刷新
- **THEN** 实体归档显示输出 artifact 的可用事实和来源 session
- **AND** 侧栏不因此伪造 Unity idle 或下游交接完成

### Requirement: 运行时状态真实且不夸大

系统 SHALL 分别呈现命令已发送、等待 completed 回调、回调已接收、前端状态已更新、Unity idle 协议未确认、invalidated、warning、timeout 和恢复要求。系统 SHALL 不以固定等待、`SendMessage` 返回或 completed 回调替代 idle/stable 结论。

#### Scenario: 收到 completed 回调

- **GIVEN** 当前 session 已收到 Unity completed 回调
- **WHEN** UI 显示该 session
- **THEN** 文案明确为“已收到 completed 回调”或等价事实
- **AND** 若没有协议级 idle 事件，仍显示“Unity idle 协议未确认”
- **AND** 不显示“Ready for next preview”或“Stable”

#### Scenario: 加工等待超时

- **GIVEN** 前端等待 completed 的时间窗口超时且没有有效完成证据
- **WHEN** Unity 区和诊断刷新
- **THEN** 状态显示为超时/未确认并提供证据或恢复路径
- **AND** 不将 session 标为已完成或生成成功 artifact 的视觉结论

### Requirement: 预览主操作复用现有命令边界

系统 SHALL 提供“执行预览工序 / Execute preview process”，且它是 Unity 区唯一的主要操作；Load、Reload Runtime 与 Reset Scene SHALL 位于折叠的维护/恢复入口。该操作 SHALL 从当前 VM 的已有最新预测结果开始，复用现有 guard、队列和命令 handler；它 SHALL 不自动重新计算预测，不新建后端 job，也不放宽 runtime 许可。

#### Scenario: 正常顺序执行

- **GIVEN** 当前 VM 有可用预测结果且既有 guard 允许预览
- **WHEN** 用户执行预览主操作
- **THEN** legacy build 按 Reset、实体加载/导入、StartMachiningJob 和完成回调呈现事实；operation-v1 按 PrepareSceneInput、严格匹配的 UnitySceneInputReady、StartMachiningJob 和严格匹配的 UnityMachiningCompleted 呈现事实
- **AND** 前端不发送旧云图清理、云图应用或 `StartMaterialRemovalPreview` 命令
- **AND** 每一步调用既有对应 command handler

#### Scenario: 命令已发送但没有内部完成证据

- **GIVEN** 预览主操作已发送 reset、实体导入或场景准备命令
- **WHEN** 尚无既有协议事件能够证明 Unity 内部完成该操作
- **THEN** legacy build 的相应步骤显示“命令已发送/未内部验证”或等价事实
- **AND** 不显示“场景已可加工”或其他完成性结论

#### Scenario: operation-v1 场景准备确认

- **GIVEN** Unity build 声明 `preview-operation-v1` capability
- **WHEN** 前端收到完整 identity 匹配的 `UnitySceneInputReady`
- **THEN** UI 将场景复核显示为已确认
- **AND** 前端才允许发送同一 operation 的 `StartMachiningJob`
- **AND** 任一缺失、超时或 identity 不匹配的回调都不会降级为 legacy 或启动加工

#### Scenario: 起始 guard 拒绝

- **GIVEN** 当前 VM 没有可用最新预测，或既有 preview guard 拒绝启动
- **WHEN** 用户执行预览主操作
- **THEN** 操作不发送任何后续 Unity 命令
- **AND** UI 显示现有 guard 的阻止原因和可用恢复路径

#### Scenario: 中途出现 warning 或 invalidated

- **GIVEN** 预览主操作在某一步收到既有 warning、invalidated、timeout 或 guard 拒绝
- **WHEN** UI 处理该状态
- **THEN** 后续自动步骤停止
- **AND** UI 保留当前证据、失败步骤和可用恢复入口
- **AND** 不尝试通过延时或重试推断运行时稳定

#### Scenario: artifact 已捕获但 idle 未确认

- **GIVEN** 加工已收到 completed callback，且既有流程已成功捕获 TriDexel artifact
- **WHEN** 当前 Unity runtime 没有协议级 idle 证明
- **THEN** UI 显示“artifact 已捕获，Unity idle 未确认”
- **AND** 预览主操作到此结束，不自动开始下一 preview
- **AND** 已捕获 artifact 不因 idle 未确认而被伪装为不存在

### Requirement: Unity HUD 与工序证据边界

右侧虚拟加工区 SHALL 显示当前 selected VM、必要的 visualization session / result version / 输入与输出 artifact 摘要、当前场景事实和五步工序证据；它不是完整的 VM 参数、几何元数据或 Unity 日志面板。场景 HUD SHALL 仅显示一条当前运行事实和可选加载进度。厚度摘要、设计面误差统计/单位、完整 artifact 元数据、原始 Unity 日志、完整 guard 原因和历史 artifact SHALL 下沉到 Bottom Inspector、结果分析或 Unity Diagnostics，避免在右侧重复堆叠。

若右侧出现设计面误差摘要，它 SHALL 明确使用设计面误差语义，不把原始 execution surface error 或 Unity 坐标转换结果错误标注为设计数据；该摘要不能取代 Bottom 视图中的完整事实。

#### Scenario: 切换选择的 VM

- **GIVEN** 已准备或已发送场景输入命令的场景归属 VM-A，用户选择 VM-B
- **WHEN** Unity 区刷新
- **THEN** HUD 同时清晰显示 selected VM=B 与 prepared-scene owner=A
- **AND** 不将 VM-B 描述为已准备或可直接加工

#### Scenario: 显示误差场

- **GIVEN** 当前 VM 存在 prediction error points
- **WHEN** 用户需要审阅设计面误差、单位 mm 与当前点数/范围
- **THEN** Bottom Inspector 或结果分析显示这些可用事实
- **AND** 右侧不出现独立的 error-cloud 应用或清除控制，也不把 Unity 视觉摘要表述为重新运行后端 prediction

### Requirement: 无假三维控制

系统 SHALL 仅呈现既有 bridge 可支持的 Unity 操作。无 bridge 支持的相机预设、剖切、测量、点选或刀轨显隐 SHALL 不以可点击功能出现在 v1。

#### Scenario: 用户查看场景工具栏

- **GIVEN** Unity 场景视口已显示
- **WHEN** 用户查看其操作入口
- **THEN** 可见入口均可映射到已有 UI/bridge 能力或明确的展示性信息
- **AND** 不出现没有实现路径的工业控制按钮
