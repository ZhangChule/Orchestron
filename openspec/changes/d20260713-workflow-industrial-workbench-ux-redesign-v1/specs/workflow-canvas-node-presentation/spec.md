# workflow-canvas-node-presentation Specification

## Purpose

定义从既有 workflow runtime 图到统一 Canvas 节点语法和 Bottom Inspector 的只读展示映射。该 capability 不迁移或修改真实 node、edge、snapshot 或执行模型。

## ADDED Requirements

### Requirement: 复合工艺节点只读投影

系统 SHALL 将同一 `groupId` 内的真实 `processInput → process → processOutput` 映射为默认 Canvas 中一个 `ProcessGroupCard`。真实节点、内部 edge、runtime/canonical/persisted node id、snapshot 和 executor 输入 SHALL 保持不变；展示层可使用短生命周期 card key 或 DOM key。

#### Scenario: 默认显示工艺应用

- **GIVEN** workflow 中存在同一 group 的 process input、process 和 process output
- **WHEN** Canvas 生成展示图
- **THEN** Canvas 仅显示一个可操作的复合工艺卡片
- **AND** 该卡片的 canonical node 是真实 `process` 节点
- **AND** 两条内部 edge 不在默认 Canvas 中显示

#### Scenario: 投影无副作用

- **GIVEN** 同一真实 nodes 和 edges 输入被连续投影两次
- **WHEN** 对比 projection 前后的 WorkflowState、snapshot 序列化和 executor 输入
- **THEN** 它们保持不变
- **AND** 两次 projection 的卡片与边结果等价

### Requirement: 外部边和命令映射保持真实语义

系统 SHALL 把真实外部入边到 `processInput` 映射到复合卡片输入端口，并把真实外部出边自 `processOutput` 映射为复合卡片输出端口。选择、配置、运行、删除组和右键命令 SHALL 继续落到 canonical `process` 与既有 handler。

#### Scenario: 工艺输入输出连线

- **GIVEN** 一个外部节点连接到 `processInput`，且 `processOutput` 连接到下游节点
- **WHEN** Canvas 渲染该 group
- **THEN** 用户看到从上游到复合卡片、再从复合卡片到下游的两条业务边
- **AND** 连线不暴露内部三节点实现

#### Scenario: 配置复合节点

- **GIVEN** 用户双击或使用菜单配置复合工艺卡片
- **WHEN** UI 分发配置命令
- **THEN** 既有 canonical `process` 配置入口被调用
- **AND** 系统不创建新的展示节点 id 或第二个配置状态

### Requirement: 统一节点语法和渐进披露

Process、Logic 和 VM 卡片 SHALL 使用相同卡片尺度、端口、标题层级、状态位置和选中态。差异 SHALL 仅由统一图标、窄色轨和一行摘要表达；结果查看、导出和大量参数 SHALL 下沉到 Inspector 或结果分析视图。

该要求只约束 Canvas 图卡，不约束既有节点 Configure 对话框。Configure 对话框 SHALL 继续作为参数编辑入口；Canvas 收敛不得删除、迁移或重排其控件。

#### Scenario: 混排节点

- **GIVEN** Canvas 同时包含 Process、Logic 与 VM
- **WHEN** 用户快速扫描流程
- **THEN** 三类节点在几何和层级上同等可读
- **AND** Process 不因真实三节点结构而形成显著更大的容器
- **AND** VM 不在节点脚部显示导出或跳转按钮

#### Scenario: VM 技术参数的渐进披露

- **GIVEN** VM 同时具有模型、厚度、工件、刀具、工艺、预测和 Unity 会话事实
- **WHEN** Canvas 渲染该 VM
- **THEN** 图卡仅显示类型、节点名称、一行摘要、证据状态和端口
- **AND** 技术参数仅在 Bottom Inspector 的参数、预测结果或 Unity 会话页签中只读显示
- **AND** 用户打开 VM Configure 对话框时，既有编辑控件保持可用

### Requirement: Inspector 与当前选择一致

系统 SHALL 用 canonical selection 生成 Bottom Inspector。选中 ProcessGroup 时页签为概览、输入、过程、输出；选中 VM 时页签为概览、参数、预测结果、Unity 会话；选中 Logic 时页签为概览、条件、I/O 摘要。

#### Scenario: 选中 VM

- **GIVEN** 用户点击 VM-03
- **WHEN** Bottom Inspector 重新渲染
- **THEN** 标题和内容都引用 VM-03
- **AND** 显示 VM 的预测/参数/Unity session 事实
- **AND** 不显示 Process 的输入、过程、输出页签或内容

#### Scenario: 点击 Process 微流程

- **GIVEN** 用户已选中 ProcessGroup
- **WHEN** 用户点击卡片内的输入、过程或输出微流程提示
- **THEN** Bottom Inspector 切换到相应页签
- **AND** canonical selection、运行时 node selection 和可用命令不改变

### Requirement: 画布视口不改变布局输入

系统 SHALL 提供可预测的 fit-to-view、缩放、平移、选中态与最小可见范围。展示投影 SHALL 不改变既有 group-aware 自动布局的真实 nodes/edges 输入或输出。

#### Scenario: 长流程与窄画布

- **GIVEN** workflow 超过当前 Canvas 可见宽高
- **WHEN** 用户执行 fit-to-view、缩放或平移
- **THEN** 所有业务卡片可被访问和选择
- **AND** 节点不会因固定 Canvas 宽度和隐藏溢出永久不可见

#### Scenario: 导入旧 snapshot

- **GIVEN** 用户导入一个含真实 process 三节点的历史 snapshot
- **WHEN** Canvas 创建展示投影
- **THEN** 其业务流程按复合卡片呈现
- **AND** snapshot 恢复后的真实 node/edge 数据保持兼容
