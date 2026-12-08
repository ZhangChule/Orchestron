# workflow-diagnostics-and-vm-result-analysis Specification

## Purpose

定义前端派生诊断视图、项目内 VM 结果分析和当前预测误差表 CSV 导出。该 capability 不新增通用工艺结果包、adapter registry、后端 API 或历史结果点表契约。

## ADDED Requirements

### Requirement: 可定位的只读诊断视图

系统 SHALL 从既有事件、run output、dataflow 状态、Unity 状态和 UI guard 原因派生可定位的诊断项目。每个项目 SHALL 在可用时关联 severity、source、timestamp、run、node/group、session、artifact、evidence、建议动作和导航目标；该模型 SHALL 不改变现有 event schema。

#### Scenario: Unity 风险定位

- **GIVEN** 当前 VM 的 Unity session 报告 warning 或 idle 未确认
- **WHEN** 用户在 Bottom Panel 打开诊断
- **THEN** 用户可以看到风险来源、关联 VM/session/artifact 和已有证据
- **AND** 可以跳转到 Canvas、VM Inspector 或 Unity 区
- **AND** 未确认状态不被转换为成功诊断

#### Scenario: 按来源筛选

- **GIVEN** 诊断列表同时含 workflow、dataflow 和 Unity 项目
- **WHEN** 用户选择一个来源或严重度筛选器
- **THEN** 仅显示匹配项目
- **AND** 筛选不修改原始事件或 WorkflowState

### Requirement: 结果分析显示当前 VM 最新预测

系统 SHALL 在工作台同一编辑区提供“结果分析”入口及“误差结果表”视图。该视图 SHALL 只使用当前 VM 最新预测结果的 `wallErrorPoints` 及相关元数据；prediction 状态与 Unity preview 状态 SHALL 独立显示。结果入口来自当前 VM Inspector 的“预测结果”，而不是一个禁用的全局占位项。

#### Scenario: 打开 VM 预测结果

- **GIVEN** 用户选择一个具有最新预测结果的 VM
- **WHEN** 从 Inspector 的“预测结果”进入结果分析
- **THEN** 表头显示 VM、result version、可用运行时间/点数和预测上下文
- **AND** 表格使用工件局部坐标与设计面误差
- **AND** Unity warning 不会把仍有效的预测结果显示为计算失败
- **AND** 用户可以返回 workflow Canvas，且当前 canonical selection 保持该 VM

#### Scenario: 没有可用预测结果

- **GIVEN** VM 没有最新预测点表或点表已不可用
- **WHEN** 用户打开结果分析
- **THEN** 显示明确空状态、原因和返回/重新计算入口
- **AND** 不展示旧 session 的 Unity 坐标或伪造的表格数据

### Requirement: 误差表列、排序和渐进披露

误差结果表 SHALL 默认显示测点 ID、预测后端 X/Y/Z 坐标（mm）和设计面误差（mm）。该坐标来自 prediction result，不得表述为 Unity 世界坐标。严格匹配 `K<k>_J<j>_I<i>` 的测点 SHALL 按 I、J、K 的数值升序排序；不匹配的点 SHALL 排在其后并保持后端原始顺序。执行面误差、推导实际厚度、执行径向切深和刚度 SHALL 位于“更多列”或行详情中。推导实际厚度 SHALL 明确为计算派生值。

#### Scenario: 默认查看误差结果

- **GIVEN** 当前 VM 最新结果含多个 error points
- **WHEN** 用户进入误差结果表
- **THEN** 默认五列可见
- **AND** 矩阵测点按 I、J、K 数值升序显示，非矩阵测点保持后端原始顺序并排在最后
- **AND** 摘要显示点数、最大绝对设计面误差与平均绝对设计面误差

#### Scenario: 展开附加字段

- **GIVEN** 用户需要审查执行语义相关字段
- **WHEN** 用户选择“更多列”或行详情
- **THEN** 显示 execution surface error、computed actual thickness、execution radial depth 和 stiffness 的可用值
- **AND** 缺失或历史数据保持为空或未提供，不被任意插值

### Requirement: 当前 VM 预测 CSV 导出

系统 SHALL 提供“导出误差结果表（CSV）”动作。文件名 SHALL 为 `<workflow>__<vm-node>__wall-error__<result-version>__<timestamp>.csv`：`workflow` 与 `vm-node` 使用去除非法文件名字符、空白归一为连字符后的显示标识（为空时回退稳定 id），`timestamp` 使用 UTC `YYYYMMDDTHHmmssZ`。CSV SHALL 从 prediction result 而不是 Unity machining payload 导出。

CSV SHALL 按下列固定顺序包含 machine columns：

```text
workflow_id, run_id, vm_node_id, vm_node_label, node_result_version_id,
execution_index, model_version, result_created_at, result_stale, stale_reason,
parameter_base_version_id, visualization_session_id, point_id,
x_mm, y_mm, z_mm, stiffness_n_per_mm, design_surface_error_mm,
execution_surface_error_mm, computed_actual_thickness_mm,
execution_radial_depth_mm
```

字段名中带 `_mm` 的数值以毫米表示，`stiffness_n_per_mm` 以 N/mm 表示。可用完整点表即使标记 stale 也 SHALL 可查看和导出，并显著显示 stale/reason；没有完整当前点表时才禁用导出。缺失的可选派生值或 session SHALL 保持空值。

#### Scenario: 导出当前预测

- **GIVEN** 用户正在查看有完整 `wallErrorPoints` 的当前 VM 最新结果
- **WHEN** 用户选择导出 CSV
- **THEN** 生成一个以 workflow、VM、result version 和 timestamp 命名的文件
- **AND** 机器列按规定顺序包含 workflow/run/VM/result/session 追溯字段、point id、工件坐标、刚度、设计/执行面误差、推导厚度和执行径向切深
- **AND** 列顺序稳定，缺失派生字段或 session 以空值表示

#### Scenario: Unity 坐标不污染导出

- **GIVEN** Unity preview payload 对点坐标执行了转换
- **WHEN** 用户导出误差结果 CSV
- **THEN** CSV 的 X/Y/Z 仍来自预测结果的工件局部坐标
- **AND** 系统不将 Unity payload 坐标作为工件坐标导出

### Requirement: 范围限制为最新预测结果

v1 SHALL 只承诺导出当前 VM 最新预测点表。历史 result version 若只保留元数据，系统 SHALL 显示其可用元数据而不承诺可下载完整历史点表。系统 SHALL 不在本 capability 中提供 Process 导出、通用 JSON 结果包或 adapter registry。

#### Scenario: 查看历史结果元数据

- **GIVEN** VM 有历史 result version 元数据但没有完整 point table
- **WHEN** 用户查看结果历史信息
- **THEN** UI 标明该版本仅有元数据或完整点表不可用
- **AND** 导出入口仅对当前可用预测点表启用

#### Scenario: 当前完整点表已 stale

- **GIVEN** 当前 VM 仍保留完整预测点表，但 result 已被标记 stale
- **WHEN** 用户打开结果分析或导出 CSV
- **THEN** 表格和 CSV 可用，并显著显示 stale 标志与原因
- **AND** CSV 的 `result_stale` 与 `stale_reason` 忠实记录该事实

### Requirement: 导出失败和大结果集可诊断

系统 SHALL 在 CSV 序列化、浏览器下载或数据量限制导致导出无法完成时显示可定位的失败状态，不修改 WorkflowState。系统 SHALL 不为了规避大结果集而静默截断当前预测点表。

#### Scenario: 浏览器下载失败

- **GIVEN** CSV 已完成序列化但浏览器下载动作失败
- **WHEN** UI 处理该失败
- **THEN** 结果分析显示失败原因与重试/保存建议
- **AND** 当前预测结果、排序和 WorkflowState 保持不变
