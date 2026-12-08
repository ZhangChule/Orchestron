# Loop 2：Canvas 信息收敛与 VM Inspector 证据

日期：2026-07-13

范围：本次为一个 20 分钟、单一纵向切片。它只调整 Canvas 图卡的展示层和 Bottom Inspector 的只读投影；VM Configure 对话框不在改动范围内，继续保留原有参数编辑职责。

## RED → GREEN

先新增两条回归：

- Canvas 图卡必须使用 `GraphPresentation` 的名称与单行摘要，不能渲染 VM 模型、厚度、预览和误差点等技术 tags；固定高度卡片还必须有最终的 overflow 防护。
- VM Inspector 必须从既有 `node.params`、参数基线、prediction result 和 visualization session 中投影作者参数、执行参数、预测摘要和会话事实，且不得修改输入对象。

首次运行：

```text
node --test workflow_platform/frontend/tests/inspectorPresentation.test.mjs workflow_platform/frontend/tests/appRegression.test.mjs
```

结果：101 个测试中 2 个按预期失败，原因分别是 Canvas 仍使用 `spec.tags` / 旧技术 data attributes，以及 Inspector 缺少作者/执行/预测/会话字段。

实现后，同一命令为 `101 passed, 0 failed`；全量验证：

```text
node --check workflow_platform/frontend/app.js
node --test workflow_platform/frontend/tests/*.test.mjs
```

结果：语法检查通过，前端全量 `305 passed, 0 failed`。

## 已实现边界

- Canvas 卡片仅显示类型、用户名称、一行摘要、状态和端口；Process 复合卡片额外保留 Input / Process / Output 的 Inspector 页签导航。
- VM 技术参数从 Canvas 下沉至 Bottom Inspector 的参数、预测结果和 Unity 会话页签。它们只读取已有数据，未新增计算、导出、后端请求、snapshot 字段、executor 行为或 Unity payload。
- VM Configure 对话框没有被改动；它仍是编辑参数的入口，不与 Canvas 信息收敛混淆。
- Unity 会话继续把 `ready` 表示为“会话已记录；Unity 运行时未确认”，没有引入 Stable / Ready for next preview 的推断。
- `d20260713-workflow-industrial-workbench-ux-redesign-v1` 已记录 20 分钟单切片、单一 localhost Gate 和一轮修正上限的硬约束。

## 本地 Gate 前置状态

- Docker 本地服务已重建，`http://localhost:8080/health` 返回 `ok`。
- 页面已引用新的 `styles.css?v=workflow-platform-industrial-workbench-v5` 与 `app.js?v=workflow-platform-ia-ui-redesign-v15`，避免缓存旧壳层资源。

## 必需人工 Gate（尚未完成）

在 `http://localhost:8080/`：

1. 展开“示例 / 开发工具”，加载“闭环 Demo”，选择任一 VM；确认 Canvas 卡只显示类型、名称、一行摘要和状态，没有厚度、模型、会话或多行 tag 溢出。
2. 在 Bottom Inspector 依次查看“参数 / 预测结果 / Unity 会话”；确认参数页含工件来源、材料、刀具、工艺、设计/执行径向切深和参数基线，其他两页显示只读结果与会话证据。
3. 双击同一 VM；确认 Configure 对话框的既有编辑控件仍可用，未被 Canvas 收敛规则删减或替代。

## Gate 结论

2026-07-13，用户在 localhost Gate 后明确回复“通过”，并要求进入下一 Loop。Gate 检查保持了本切片的边界：Canvas 信息没有重新膨胀，VM Bottom Inspector 继续承载参数、预测与 Unity 会话事实，Configure 仍保留其编辑职责。

随后为名称与技术 ID 的一致呈现补入了一个独立的小切片：只新增可编辑的 `node.label`，不改 `node.id`、`params`、快照关联或计算输入。该切片的最新自动化复验为 `node --test workflow_platform/frontend/tests/*.mjs`，结果 `316 passed, 0 failed`；因此 Task 2.6 的 localhost 人工 Gate 已闭合。
