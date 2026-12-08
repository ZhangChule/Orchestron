# industrial-workbench-shell Specification

## Purpose

定义工作流平台的混合工业工作台壳层、视觉语言、命令层级、可调布局与全局状态表达，不改变 workflow、计算或 Unity 的运行时语义。

## ADDED Requirements

### Requirement: 产品身份、区域命名与职责层级

系统 SHALL 将顶层产品身份定义为中文“工艺调试”、英文“Process Tuning”，并随界面语言切换显示。产品身份以外的区域标题不得重复使用泛化的“Platform”。工作台 SHALL 将“节点库 / Node Library”“工作流画布 / Workflow Canvas”“虚拟加工 / Virtual Machining”“工作流详情 / Workflow Details”表达为同级功能区；“Unity 加工场景 / Unity Machining Scene”是虚拟加工区内的场景视图，而非第二个产品或平台。

节点库只负责提供可拖拽的节点模板；工作流画布负责编排、选择与运行上下文；虚拟加工负责消费当前选中 VM 的预测结果并执行预览工序；工作流详情承载 Inspector、事件日志、数据流和 Unity 诊断。状态栏只承载全局状态与低频设置，不承担区域标题或重复区域详情。

#### Scenario: 在中文界面查看工作台身份

- **GIVEN** 用户将界面语言设为中文
- **WHEN** 工作台渲染顶部产品身份与四个功能区
- **THEN** 顶部显示“工艺调试”
- **AND** 左、中、右、底部区域分别以“节点库”“工作流画布”“虚拟加工”“工作流详情”表达职责
- **AND** Unity 场景以“Unity 加工场景”作为虚拟加工区内标题

#### Scenario: 在英文界面查看工作台身份

- **GIVEN** 用户将界面语言设为英文
- **WHEN** 工作台重新渲染
- **THEN** 顶部显示“Process Tuning”
- **AND** 区域名称完整切换为对应英文资源
- **AND** 不遗留“Public Workflow Platform”“Process Graph Canvas”或重复的“Platform”区域标题

### Requirement: 混合工业工作台分区

系统 SHALL 将工作区组织为顶部产品身份栏、固定节点库侧栏、主编辑区及其 Canvas 命令工具栏、Unity 次级侧栏、Bottom Panel 与全局状态栏。浅色编辑/数据区和深色 Unity 场景区 SHALL 使用一致但可区分的视觉 token。每个区域 SHALL 具有稳定职责，区域之间不得通过重复同一状态来充当导航。

#### Scenario: 工作流编辑上下文

- **GIVEN** 用户打开一个 workflow
- **WHEN** 工作台渲染完成
- **THEN** Canvas 是编排与选择的主区域，Unity 区是预览操作区域，Bottom Panel 是当前对象/诊断区域
- **AND** 顶部只显示全局高频命令与连接/语言事实，不将节点配置表单堆入顶部

### Requirement: Bottom Panel 与当前对象检查器

系统 SHALL 将 Bottom Panel 作为单一底部容器，其中 Inspector、事件日志、数据流和 Unity 诊断为同级 tab。Inspector SHALL 是当前 selection 的默认检查视图，但 selection 更新 SHALL 不强制中断用户正在阅读的其他 Bottom Panel tab。

Bottom Panel SHALL 采用稳定的五层信息层级：容器标题为 14px / 600；tab 为 12px / 500（激活态可为 600）；tab 内摘要标题为 12px / 600；摘要计数或当前事实为 11px / 500 / 弱化文字；正文为 13px / 400，原始日志、ID 与技术细节为 11px 技术字体。tab 内摘要标题应说明当前内容而非机械重复 tab 名称。Unity Diagnostics SHALL 将“运行时状态”“前端命令可用性”和“Unity 空闲状态”分开呈现；没有待捕获 artifact 或 runtime warning 时不得以“none / idle”占用固定卡片。预览说明和原始 Unity 日志均为低强调的折叠细节，不得与诊断摘要竞争。

#### Scenario: 选择节点时用户正在阅读诊断

- **GIVEN** 用户正在 Bottom Panel 的 Unity 诊断 tab 中查看事件
- **WHEN** 用户在 Canvas 中选择另一个 VM
- **THEN** Inspector 的目标数据更新为该 VM
- **AND** 当前 Bottom Panel tab 仍保持 Unity 诊断
- **AND** 用户打开 Inspector 或选择“检查所选对象”后，看到该 VM 的检查内容

#### Scenario: Unity 状态不在全局栏重复细节

- **GIVEN** 当前 VM 的 Unity runtime 状态为 idle 协议未确认
- **WHEN** 工作台显示该风险
- **THEN** 状态栏可以显示简短风险事实
- **AND** 具体 session、证据与建议动作仅在 Unity 区或 Bottom Panel 中显示

### Requirement: 固定节点库与统一拖拽创建

系统 SHALL 将左侧主区域固定为节点库 / Node Library，而不是保留没有独立视图语义的 Activity Bar。Process、四类 Logic 与 Virtual Machining SHALL 均以图标、名称和一行角色摘要组成的可拖拽模板呈现。节点库底部 SHALL 是唯一的创建提示；Run 保持 Canvas 工具栏中的全局命令，Artifacts 与 Problems 保持 Bottom Panel 的只读详情。

#### Scenario: 从节点库创建节点

- **GIVEN** 用户在工作台中查看 workflow
- **WHEN** 用户将 Process、Logic 或 Virtual Machining 模板拖到 Canvas
- **THEN** Process 在真实图中创建 `processInput → process → processOutput`，Logic 或 VM 创建一个真实原子节点
- **AND** Canvas 继续按既有展示投影呈现卡片
- **AND** 拖拽不运行 workflow、Unity 或后端计算

#### Scenario: 打开当前 VM 的结果分析

- **GIVEN** 当前选择的 VM 具有可审阅的预测结果
- **WHEN** 用户从 Inspector 的“预测结果”选择结果分析
- **THEN** 编辑区显示该 VM 的结果视图
- **AND** 左侧节点库不显示一个禁用的 Results 占位入口

### Requirement: 保持可调整而非任意 dock

系统 SHALL 保留已有左、右、底部区域的拖拽调整、折叠与布局持久化能力。系统 SHALL 不引入任意 tab 拖放、浮动面板或完整 dock layout engine。

#### Scenario: 调整工作台区域

- **GIVEN** 用户已保存一个布局偏好
- **WHEN** 用户拖动左、右或底部 splitter 后重新加载页面
- **THEN** 对应区域大小按既有持久化规则恢复
- **AND** Canvas、Unity 区和 Bottom Panel 仍可访问

#### Scenario: 键盘访问 splitter

- **GIVEN** 键盘用户将焦点置于 splitter
- **WHEN** 使用支持的键盘调整方式改变尺寸
- **THEN** splitter 更新其可访问数值状态
- **AND** 焦点和可见内容不丢失

### Requirement: 版式、字阶、字色与低铬视觉语言

系统 SHALL 使用共享的 surface、spacing、typography、control、status 与 focus token。文字 token SHALL 至少区分主文字、正文、弱化文字、深色场景主文字和深色场景次文字；不得在组件规则中临时硬编码互不一致的字色。建议的语义 token 为 `--workbench-text-strong`、`--workbench-text-default`、`--workbench-text-muted`、`--workbench-text-on-dark` 与 `--workbench-text-on-dark-muted`。

产品标题 SHALL 使用 16px / 600 / 主文字；节点库、工作流画布、Unity 加工场景和工作流详情等区域标题 SHALL 使用 14px / 600 / 主文字；分组标题和页签 SHALL 使用 12px / 500，激活态可为 600；正文 SHALL 使用 13px / 400；状态与技术元数据 SHALL 使用 11px / 500；10px 仅限短技术 caption 或证据条目的辅助信息。区域角色不得仅依赖颜色表达；状态色只表达已知的成功、警告、失败或阻塞事实，不能暗示 Unity 已 idle 或 stable。任何被组件引用的语义状态 token SHALL 已定义；成功状态不得因未定义 token 回退为普通文字颜色。

节点库与虚拟加工区 SHALL 使用同一三层扫描节奏：四个区域标题为 14px / 600 / 主文字；节点库分类标题、预览操作与高级入口摘要为 12px / 600 / 主文字；节点模板名称与当前 VM 名称为 13px / 600 / 主文字。Unity 加工场景是虚拟加工区的子视图标签，使用 12px / 500 / 弱化文字，不得与区域标题竞争。状态栏左侧仅在存在真实 workflow UI 状态时显示该状态；空闲时不得显示“Command bar ready”等静态占位事实。Language SHALL 是带可见标签的低频偏好设置，不得在关闭态使用状态色或实底模拟运行状态；关闭态使用透明底、深色状态栏高对比文字和轻量 hover/focus。展开后两个语言选项 SHALL 共用同一深色底；当前项以高对比文字和小型勾选标识表达，未选项使用弱化文字，不以实底或状态色表示选中。

深色状态栏与 Unity 场景 HUD SHALL 使用独立的高对比前景 token。Language 控件在深色状态栏中 SHALL 以“语言 / Language + 当前值”表达偏好设置，并显式使用高对比文字、轻量 hover/focus 状态和可辨识的当前项标记，避免未选中文字与背景融合或被误读为运行状态。系统 SHALL 使用本地、统一的线性图标，并为仅图标按钮提供 accessible name 和 tooltip。

#### Scenario: 显示常规工作台区域

- **GIVEN** 用户浏览节点库、Canvas、Inspector 或诊断面板
- **WHEN** 区域未处于浮层或节点上下文
- **THEN** 层级主要由留白、分隔线、标题和选中态表达
- **AND** 不以连续嵌套圆角卡片或小型按钮堆叠表达信息

#### Scenario: 对齐四个工作区标题

- **GIVEN** 用户在桌面工作台中同时看到节点库、画布、Unity 区和 Bottom Panel
- **WHEN** 区域以默认状态显示
- **THEN** 四个区域标题使用同一 14px / 600 主文字层级
- **AND** Canvas 的运行状态是独立 11px 元信息，而非与区域标题竞争的第二标题
- **AND** Bottom Panel 使用“工作流详情 / Workflow Details”作为容器标题，具体内容由 Inspector、日志、数据流和诊断页签说明

#### Scenario: 显示工业主操作

- **GIVEN** Unity 区存在可执行的预览工序
- **WHEN** 用户查看 Unity 区标题行
- **THEN** 主操作以图标加文字的方式出现
- **AND** 维护/恢复操作不与该主操作并列争夺层级

### Requirement: 虚拟加工区的信息层级与证据边界

右侧虚拟加工区 SHALL 仅表达“当前选中 VM 的预览操作与可验证工序状态”，不再作为第二套 workflow 配置或完整诊断面板。其固定层级依次为：模块标签“虚拟加工 / Virtual Machining”；区域标题“Unity 加工场景 / Unity Machining Scene”；当前 VM 上下文；唯一主操作“执行预览工序 / Execute preview process”；可折叠的工序证据和高级入口；最后才是 Unity 场景 HUD。

当前 VM 是上下文而非第三个区域标题：标签使用 11px / 500 弱化文字，VM 名称使用 13px / 600 主文字；展开信息只保留本次操作必要的 session、result 与 artifact 摘要。可定位 ID 可使用 11px 技术字体，普通说明不得滥用技术字体。厚度、误差范围、完整 artifact 元数据、原始 Unity 日志、bridge 兼容细节和完整诊断 SHALL 下沉至 Bottom Inspector 或 Unity Diagnostics，且不得与右侧逐条重复。

"执行预览工序" SHALL 是唯一视觉主操作；其可用性或阻塞原因紧随操作以 11px 弱化文字说明。"维护与兼容操作"与“几何数据” SHALL 是同级、同样式的折叠高级入口，不得与主操作竞争；其展开后的操作 SHALL 使用低铬辅助控件，而非重复的高显性边框按钮。“工序证据 / Operation evidence”是唯一二级区段标题；步骤名称使用 12px / 500，状态使用 11px / 600，短技术细节使用 10px 技术字体。运行中、失败或警告时证据可保持展开；终态证据可折叠，以保障 Unity 场景高度。

Unity 场景 HUD SHALL 只显示一条当前运行事实和可选加载进度，使用 11px / 600 的深色场景高对比文字。长原因、原始日志和兼容说明 SHALL 下沉到 Unity Diagnostics。除非 Unity 协议提供对应证据，HUD 和右侧状态不得宣称“Ready”“Stable”或“已确认 idle”。

#### Scenario: 查看当前 VM 的正常预览入口

- **GIVEN** 用户选择一个具有预测结果的 VM
- **WHEN** 用户打开右侧虚拟加工区
- **THEN** 用户先看到虚拟加工、Unity 加工场景、当前 VM 名称和唯一的预览主操作
- **AND** 维护与兼容操作、几何数据和工序证据不会与主操作并列堆叠
- **AND** 原始 Unity 日志仍在 Bottom Panel 的 Unity Diagnostics 中可访问

#### Scenario: 查看未确认 Unity idle 的完成结果

- **GIVEN** 已收到 machining-completed 回调并捕获 artifact，但 Unity idle 未被协议确认
- **WHEN** 用户查看右侧证据或 Unity HUD
- **THEN** 界面显示已知完成事实和未确认边界
- **AND** 不将 artifact 捕获渲染为 Unity 已稳定或下一轮预览已安全

### Requirement: 命令按作用域归属

系统 SHALL 将命令分为全局、画布、节点、Unity 工步和维护/恢复五类。UI 只能改变命令的呈现与入口；调用目标仍 SHALL 是既有 command handler 和 guard。

#### Scenario: 选择节点后操作

- **GIVEN** 用户在 Canvas 中选择一个节点
- **WHEN** 用户打开节点上下文菜单或 Inspector
- **THEN** 仅显示该节点作用域允许的命令
- **AND** 不改变既有运行/配置/删除 handler 的语义

#### Scenario: Unity 恢复操作

- **GIVEN** Unity runtime 报告 warning 或未确认状态
- **WHEN** 用户寻找恢复操作
- **THEN** Reload Runtime 和 Reset Scene 位于维护/恢复入口
- **AND** UI 明确说明其不是正常工步的一部分

### Requirement: 可访问性、国际化与可见范围

系统 SHALL 为新增 tabs、menu、splitter、图标按钮和状态提示提供适当的键盘焦点与 ARIA 语义。新增工作台文本 SHALL 具有中文和英文资源。窄屏、长流程与高缩放下，关键编辑、Unity 或 Inspector 内容 SHALL 不被不可达的 `overflow: hidden` 裁切。

#### Scenario: 切换语言

- **GIVEN** 用户切换到英文界面
- **WHEN** 工作台、Inspector 和 Unity 状态重新渲染
- **THEN** 新增 UI 文案完整切换为英文资源
- **AND** 不遗留混杂的硬编码中文状态文本

#### Scenario: 窄工作台

- **GIVEN** 可用宽度小于默认桌面布局
- **WHEN** 用户查看长 workflow 或打开 Bottom Panel
- **THEN** 用户可以滚动、折叠或调整区域以访问所有关键内容
- **AND** 不存在被固定最小尺寸与隐藏溢出共同裁切的节点或面板
