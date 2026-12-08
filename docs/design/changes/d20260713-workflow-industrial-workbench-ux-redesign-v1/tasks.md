# 工业工作台 UX 重设计 v1：目标对齐的直接实施清单

> **目标交互基准：** [industrial-workbench-v2.html](../../mockups/245-1783917360/industrial-workbench-v2.html)。它是静态伴随稿，约束工作台区域、信息层级、主操作和结果分析画面；示例数据、搜索框、“更多”菜单和三维画面细节不构成未经定义的功能需求。
>
> **固定边界：** 不修改后端计算、wall-error/厚度语义、GeometryArtifact/snapshot、workflow executor、process app 或 Unity Build/C#。前端可消费已声明的 Preview Operation Bridge v2；Unity 的回调、内存、PlayerLoop 与 WebGL 修复属于 `workflow-tridexel-geometry-dataflow`，不以额外前端状态或延时伪造解决。
>
> **执行方式：** 不使用 Loop Engineering、固定时长或人工 Gate。每项直接按“失败测试或 fixture → 最小实现 → 自动化回归 → 必要时一次人工核验”完成。本 change 不提交；当前混合工作区的无关改动不得覆盖、回退或错误归属。

## 当前对齐判断

| 伴随稿目标 | 已完成基础 | 仍需完成 |
| --- | --- | --- |
| VS Code 式分区与可调布局 | 左/中/右/底分区、splitter、折叠、布局持久化、基础 i18n/ARIA | 固定 Workflow Nodes 侧栏、本地线性图标、标题/侧栏/状态栏密度收敛；不保留没有独立视图语义的 Activity Bar |
| Canvas 只表达依赖，Inspector 解释对象 | Process 复合投影、等尺度卡片、canonical selection、VM/Process/Logic Inspector | 结果页从 VM Inspector 进入同一编辑区 |
| Unity 为一个主操作和五段工业证据 | 旧 build / operation-v1 兼容编排、一个主操作、idle 不夸大 | 五阶段紧凑呈现、日志与细节下沉、Problems 可定位诊断 |
| 当前 VM 的误差分析与 CSV | 预测结果、`wallErrorPoints`、artifact/session 事实已存在 | 独立 Results 编辑区、表格、更多列、确定性 CSV、空/stale 状态 |

## 已完成且继续保留的基础

- [x] A1. 建立只读 `GraphPresentation`：真实 `processInput → process → processOutput` 在 Canvas 投影为一个 Process Card；真实 graph、snapshot、布局、selection 和 executor 输入不变。
- [x] A2. 收敛 Canvas 与 Bottom Inspector 的职责：图卡只显示识别、摘要、状态和端口；Configure 保持编辑入口；Inspector 承载 Process I/O、VM 参数/预测/会话和 Logic 条件。
- [x] A3. 保留可调整工作台骨架、语言资源、键盘/ARIA 和窄屏可访问基础，不引入任意 dock engine。
- [x] A4. 收敛 Unity 正常预览：legacy 为 `Reset → Import/Load → StartMachiningJob`，operation-v1 为 `PrepareSceneInput → SceneInputReady → StartMachiningJob → MachiningCompleted`；网页不发送独立 error-cloud 命令，也不调用 `StartMaterialRemovalPreview`。
- [x] A5. 统一“命令/回调/前端更新/Unity idle 未确认”的状态语义；完成回调捕获 artifact 不等同于 Unity runtime stable。
- [x] A6. 以本次伴随稿重新校准 proposal、design、delta specs 和本清单：移除 Loop/Gate，修正五阶段 Unity 表达、Results 入口和 v2 bridge 边界。

## 直接实施任务

### 1. 当前 VM 的结果分析数据投影

- [x] 1.1 新建 `workflow_platform/frontend/ui/vmErrorResultAnalysis.js` 及对应测试。只从当前 VM 最新 prediction result 的 `wallErrorPoints` 和既有元数据派生只读 view model；不得重新计算误差、厚度、坐标或写入 WorkflowState。
- [x] 1.2 在该投影中提供默认五列（测点 ID、预测后端 X/Y/Z mm、设计面误差 mm）、严格 `K<k>_J<j>_I<i>` 的 I→J→K 数值升序、测点数/最大绝对误差/平均绝对误差摘要，以及按需展开的执行面误差、推导实际厚度、执行径向切深、刚度。非矩阵 ID 排在最后并保持源顺序；不得把 Z 表述为 Unity 世界坐标，也不得插值或重新计算坐标。
- [x] 1.3 覆盖无结果、仅有历史元数据、完整点表 stale、空点表和大点表的纯展示状态；预测有效性与 Unity preview/session 状态必须独立。

### 2. Results 编辑区与确定性 CSV

- [x] 2.1 在 `app.js`、`index.html`、`styles.css` 和既有 UI binding 中实现同一编辑区的“结果分析 → 误差结果表”模式：仅由当前 VM Inspector 的“预测结果”进入，可返回 Canvas，并保持 canonical selection、Canvas 视图和 Bottom Panel 状态。
- [x] 2.2 启用 VM Inspector 的结果入口；移除 Activity Bar 中禁用的 `Results (planned)` 占位，不把 Results 伪装成独立全局模块。
- [x] 2.3 在 `vmErrorResultAnalysis` 的纯数据边界实现 CSV 序列化与测试，文件名为 `<workflow>__<vm-node>__wall-error__<result-version>__<timestamp>.csv`，使用既有 prediction 坐标和规定 machine columns；浏览器下载失败只产生可见提示，不改变结果或 WorkflowState。

### 3. 伴随稿中的工作台导航与视觉层级

- [x] 3.1 移除没有独立视图语义的 Activity Bar；左侧固定为 Workflow Nodes，Run 保持顶部全局命令，Artifacts 与 Problems 保持 Bottom Panel 的只读详情，不增加第二套导航或状态。
- [x] 3.2 以本地 SVG 线性图标替换 Unicode 占位图形；收敛标题栏、Explorer 式侧栏、Canvas 局部上下文、Bottom Panel 命名和 Status Bar，使全局事实不重复局部 session/diagnostic 细节。
- [x] 3.3 保留已有全局命令、Run From Selected、splitter 和布局持久化；不凭视觉稿虚构 command palette、完整搜索、任意 dock 或未定义的“更多”菜单功能。
- [x] 3.4 将 Process、四类 Logic 与 Virtual Machining 改为统一拖拽模板；工艺拖入仍创建真实 input/process/output，Logic/VM 拖入创建原子节点。节点库底部保留唯一创建提示；动态 Bottom/Unity/UI 状态在中英文切换时同步刷新，原始 Unity 日志保持原文。
- [x] 3.5 按版式契约收敛产品身份、四区标题、字阶/字色、深色状态栏与虚拟加工区层级；不改变既有 workflow、Unity 命令、guard 或诊断数据语义。

### 4. Unity 信息收敛与可定位 Problems

- [x] 4.1 将 `unityOperatorView`/相关 DOM 收敛为伴随稿的五阶段：工艺求解、输入实体准备、场景复核、仿真加工、TriDexel 实体归档；保留一个主要操作，维护/恢复折叠，移除第六个“下游交接”阶段。
- [x] 4.2 将原始 Unity log、完整 guard 原因、历史 artifact 和兼容细节下沉到 Bottom Inspector/Diagnostics；右侧只保留当前 VM、结果/输入上下文、当前工步证据、场景和一条已知事实，不声称 idle 或稳定。
- [x] 4.3 新建 `workflow_platform/frontend/ui/diagnosticsPresentation.js` 及测试，从既有 event、run output、dataflow、session/runtime 和 guard 原因派生只读 `DiagnosticItem`；支持来源/严重度筛选及跳转 Canvas、对应 Inspector 或 Unity 区，不改变 event schema 或 WorkflowState。

### 5. 一次性结束前验证

- [x] 5.1 补齐 Results/CSV、固定节点库/拖拽、五阶段 Unity 和 Problems 跳转的 unit、DOM 与回归测试；验证 selection、snapshot、prediction、GeometryArtifact 和 Unity payload 没有语义漂移。
- [ ] 5.2 进行一次人工视觉核验：桌面、窄屏和高缩放下对照伴随稿的主工作台与 Results 两个画面；检查图标、信息层级、折叠、键盘/ARIA 和中英文。
- [ ] 5.3 更新本 change 的完成证据与未解决外部依赖；只有上述前端任务具有证据后，才决定是否执行 `/comet-verify`。

## 外部 Unity 依赖（不阻塞上述任务）

- 当前 Unity build 没有 `SceneInputReady` 时，legacy 路径只能如实显示“场景输入命令已发送、内部未确认”。
- 多 VM 的内存增长、GFX/mesh 释放、WASM out-of-bounds、PlayerLoop 递归以及 `MachiningCompleted` 的清理/可重入承诺，按 `contracts/virtual-machining/unity-preview-operation-bridge-v2.md` 转交 `workflow-tridexel-geometry-dataflow`。
- Unity 发布 operation-v1 后，再单独验证 identity 匹配、SceneInputReady、终态清理和内存基线；这不是本 change 的 UX 完成条件。

## 本 change 的完成定义

工程师可以在一个可调整的工作台中：从固定 Workflow Nodes 侧栏拖拽创建节点并在 Inspector 审查其详情；对当前 VM 从 Inspector 打开结果分析、以 I→J→K 顺序审阅预测后端坐标误差表并导出正确 CSV；从顶部命令和 Bottom Panel 访问运行、产物与 Problems；在右侧看到一个不夸大 Unity 状态的五阶段工序和一个主操作。所有这些前端交互不改变计算、数据契约或 Unity runtime 语义。
