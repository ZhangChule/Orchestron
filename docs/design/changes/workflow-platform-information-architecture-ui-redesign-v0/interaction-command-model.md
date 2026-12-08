# 交互命令与信息结构模型

## 1. 本轮重新梳理的目标

当前页面的问题不是单个按钮位置不对，而是“信息展示”和“命令触发”混在了一起：

- Inspector 同时承担状态摘要、节点配置入口、运行入口、VM preview 入口；
- Virtual Machining 右侧面板既是 Unity 场景，又承载 artifact、preview、runtime 恢复等命令；
- Top / Canvas toolbar 中仍有全局命令、节点命令、调试命令混排的风险；
- 节点右键、Inspector、Virtual Dock、Bottom Panel 中部分命令语义重复；
- 用户不知道某个命令是作用于全局 workflow、选中节点、某条 link、某个 VM preview session，还是只是在查看信息。

因此本 change 的下一阶段不应继续单点移动控件，而应先建立命令归属规则。

## 2. 总原则

### 2.1 信息展示与命令触发分离

- **Inspector 是 selected object 的只读摘要与配置说明，不应成为主要命令面板。**
- **命令应靠近其作用对象：**
  - 全局 workflow 命令在 Top Command Bar；
  - 节点命令在节点右键菜单；
  - 连线命令在 link 右键菜单；
  - VM preview session 命令在 Virtual Machining widget；
  - 调试输出与历史信息在 Bottom Panel。
- Inspector 中可以保留少量“打开配置”的引导型入口，但不应重复承载 Run / Preview / Open App 等实际操作命令。

### 2.2 命令必须显式表达作用域

每个命令都应能回答：

```text
这个命令作用于谁？
- whole workflow
- selected node
- selected edge
- selected virtual machining node
- current Unity preview session
- current run snapshot
```

如果用户无法从按钮所在位置理解作用域，则该按钮位置不合理。

### 2.3 节点右键是节点行为的主入口

节点右键菜单应成为节点级命令的主要位置：

```text
Node context menu
├── Configure Node
├── Run From This Node
├── Open App（仅 process app 节点可用）
├── Preview Cutting（仅 VM 节点且已有 wall-error result 时可用）
├── Duplicate Node（后续可选）
└── Delete Node
```

当前 `Run Workflow` 文案容易误导，因为在节点右键中它实际更像 `Run From This Node`。后续 build 应改名并保持行为一致。

### 2.4 Link 右键是连线行为的主入口

连线行为不应出现在节点菜单里。连线右键菜单建议为：

```text
Link context menu
├── Delete Link
└── Inspect Dataflow（后续可选）
```

其中 `Inspect Dataflow` 后续可用于显示：该 link 传递的 result version、geometry artifact、parameter patch 或 stale reason。

### 2.5 Virtual Machining widget 是 preview session 命令的唯一主入口

VM 的计算执行与 Unity 预览要继续区分：

```text
VM node command
├── Run From This Node：执行 wall-error prediction / workflow runtime
└── Configure Node：配置工件、刀具、工艺、刚度

Virtual Machining widget command
├── Prepare Scene
├── Apply Current VM Error Cloud
├── Start Cutting
├── Reset Scene
├── Reload Runtime
├── Import TriDexel Artifact
└── Export TriDexel Artifact
```

`Preview Cutting` 可以作为节点右键的快捷命令，但它不应继续作为 Inspector 内的常驻按钮。若保留快捷命令，应明确它调用的是 Virtual Machining widget 中的 preview flow。

## 3. 模块职责重新定义

| 模块 | 应展示的信息 | 应承载的命令 | 不应承载的命令 |
| --- | --- | --- | --- |
| Top Command Bar | 当前 workflow 状态、运行状态、API/language | Run All、Run From Selected、Arrange Canvas、Import/Export Snapshot | Configure Node、Open App、Preview Cutting、Clear Links |
| Nodes | 可添加的 Process / Logic / Virtual 节点类型 | Add / Drag node | Run、Preview、Snapshot |
| Canvas | workflow graph、选中状态、连线、节点编号、stale 视觉状态 | 节点右键、连线右键、画布视图类命令 | 节点配置表单、运行历史详情 |
| Node context menu | 当前节点可执行动作 | Configure、Run From This Node、Open App、Preview Cutting、Delete | 全局 Clear Links、Snapshot |
| Link context menu | 当前 link identity | Delete Link、后续 Inspect Dataflow | 全局 Clear Links |
| Inspector | selected node / edge 的只读摘要、config summary、result summary、stale reason | 可选：Open Configure Dialog | Run、Preview Cutting、Open App、Delete |
| Virtual Machining | selected VM、session、Unity runtime、scene、artifact、preview 状态 | Prepare Scene、Apply Error Cloud、Start Cutting、Reset Scene、Reload Runtime、TriDexel Import/Export | Run Workflow、node config 表单 |
| Bottom Panel | Event Log、Dataflow State、Unity Diagnostics、Run Output | 切换 tab、复制/导出诊断信息（后续） | 节点运行、Preview Cutting、Configure Node |

## 4. Inspector 的目标状态

Inspector 应从“操作面板”收敛为“上下文解释器”。

目标内容：

```text
Inspector
├── Header
│   ├── display number / label
│   ├── node_id
│   ├── node type
│   └── stale / runnable status
├── Config Summary
│   └── 只读摘要，点击 Configure Node 由节点右键或小型链接触发
├── Result Summary
│   ├── latest result version
│   ├── input fingerprint
│   └── stale reason
└── Dataflow Summary
    ├── upstream links
    ├── downstream links
    ├── consumed artifacts / patches
    └── produced artifacts / results
```

Inspector 中不应长期保留：

- Run Workflow；
- Preview Cutting；
- Open App；
- Send to Virtual；
- Delete / Clear 类破坏性命令。

如果为了过渡保留某些按钮，应在任务中标记为 temporary compatibility，并在下一阶段移除。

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

## 6. 对当前实现的直接影响

下一轮 build 不应大规模重构 UI，而应做一个小切片：

```text
Command ownership cleanup v1
├── 移除 Inspector 内执行类按钮
├── 节点右键菜单改名与按类型动态显示
├── VM 右键增加 Preview Cutting 快捷入口
├── Virtual Machining widget 保留 preview session 命令主入口
├── Inspector 改为只读摘要 + Configure hint
└── 增加 source-level regression tests
```

非目标：

- 不改变 workflow runtime 执行语义；
- 不改变 Unity Build；
- 不改变 wall-error prediction；
- 不重做完整 dock layout；
- 不引入新的前端框架；
- 不删除现有可用功能，只调整入口归属与文案。
