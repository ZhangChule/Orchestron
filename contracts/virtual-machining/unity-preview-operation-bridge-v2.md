# Unity Preview Operation Bridge v2

> 状态：2026-07-14 双方并行开发的基线。当前 `workflow-unity-interface-integration-v1` Build 不具备本协议；前端不得向它探测或发送 v2 receiver。

## 目标

将一次正常 VM preview 收敛为两个网页到 Unity 的命令和两个有身份的 Unity 回调：

```text
Frontend PrepareSceneInput(operation)
  -> Unity Reset + ImportTriDexelImage / LoadWorkpieceAndTool
  -> UnitySceneInputReady(operation)
  -> Frontend StartMachiningJob(operation)
  -> UnityMachiningCompleted(operation, TriDexel artifact)
```

浏览器 **不得** 通过 canvas 像素、DOM、固定 80ms/750ms 等待或 `SendMessage` 返回值判断场景已加载。只有 Unity 发出的、严格匹配当前 operation 的 `UnitySceneInputReady` 才能允许前端发送 `StartMachiningJob`。

## 标识与关联

每次用户发起 preview 生成一个新的 `operation_id`；它不复用既有 `visualization_session_id`。

| 字段 | 生成方 | 用途 |
| --- | --- | --- |
| `operation_id` | Frontend | 区分同一 VM/session 的每一次 preview attempt |
| `visualization_session_id` | Frontend workflow | 关联现有预测结果、artifact 与诊断 |
| `runtime_instance_id` | Frontend WebGL widget | 区分 Reload 前后的 Unity instance，拒绝旧实例迟到回调 |
| `node_result_version_id` | Frontend workflow | 追溯本次 prediction 结果 |
| `geometry_artifact_id` | Frontend workflow | 追溯导入的上游 TriDexel（无上游时为 `null`） |

Unity 必须原样回传前三个字段。任一字段不匹配的 callback 一律忽略，不得完成、失败或污染当前 session。

## Frontend → Unity

### `PrepareSceneInput`

这是正常工序的唯一场景准备命令。Unity 内部按顺序执行 `ResetToInitialScene`，再根据 `input.mode` 调用 `ImportTriDexelImage` 或 `LoadWorkpieceAndTool`；网页不再逐条编排或等待这些内部调用。

```json
{
  "protocol_version": "unity-preview-operation.v1",
  "operation_id": "op-...",
  "visualization_session_id": "vis-...",
  "runtime_instance_id": "unity-runtime-...",
  "node_result_version_id": "result-version-...",
  "geometry_artifact_id": "geo-...",
  "input": {
    "mode": "tridexel | parametric",
    "triDexelImageBase64": "... or null",
    "scene": { "...": "existing scene payload when parametric" }
  }
}
```

`StartMachiningJob` 继续接收既有 machining payload，但 v2 时必须附带相同的 operation context。它是唯一的加工入口；网页不得调用 `StartMaterialRemovalPreview`。

误差云图是本次 job 的临时 Unity mesh：由 `StartMachiningJob` 使用 payload 内当前 prediction points 创建，并在本 job 收尾或下一次 `ResetToInitialScene` 中释放。网页不再发送 `ShowWallErrorField`、clear 或 apply 命令，也不保留这些普通操作控件。

网页的“导出已捕获 TriDexel”只下载已经由匹配的 `UnityMachiningCompleted` 归属并写入 `GeometryArtifact` 的数据；不得为了手动导出额外调用 `ExportTriDexelImage`、重启 session 或占用下一次完成回调。

## Unity → Frontend

### `UnitySceneInputReady`

Unity 仅在 Reset 和 Import/Load 已完成、当前 workpiece 已绑定且可以安全开始 `StartMachiningJob` 时发送：

```json
{
  "protocol_version": "unity-preview-operation.v1",
  "phase": "scene_input_ready",
  "operation_id": "op-...",
  "visualization_session_id": "vis-...",
  "runtime_instance_id": "unity-runtime-...",
  "input_mode": "tridexel | parametric"
}
```

它是语义 ACK，不是“Unity 画面看起来像加载完成”的替代描述。若该 event 缺失、超时或 identity 不匹配，前端释放 busy、显示“未收到 Unity SceneInputReady”，但绝不调用 `StartMachiningJob` 或静默降级为 legacy。

### `UnityMachiningCompleted`

它只表示**成功**完成的加工终态，且必须发生在以下工作之后：程序完成、TriDexel export 已完成、临时 error cloud/本次 job 资源已清理、Unity 已可接受下一次 `PrepareSceneInput`。

```json
{
  "protocol_version": "unity-preview-operation.v1",
  "phase": "machining_completed",
  "operation_id": "op-...",
  "visualization_session_id": "vis-...",
  "runtime_instance_id": "unity-runtime-...",
  "triDexelImageBase64": "..."
}
```

`triDexelImageBase64` 为空不是成功：Unity 应改发 `UnityPreviewOperationFailed`，携带相同 identity、稳定 `error_code` 与开发者可读 `message`。旧的 `UnityMaterialRemovalPreviewCompleted` 不再作为终态依据或兼容回退。

## 误差点坐标契约（由 Unity 明确）

在把 error cloud 移入 `StartMachiningJob` 前，Unity 侧必须书面确认以下事实；前端不得推测：

1. `points[].x/y/z` 的坐标框架、原点、轴向、左右手性与单位；
2. `error` 的单位、正负号和它表示 design surface 还是 execution surface；
3. 每点 `execution_radial_depth` 是否已包含在坐标变换中；
4. imported TriDexel 的实体坐标与 prediction point 坐标如何对齐；
5. Unity 内部 error-cloud mesh 创建、替换与释放的所有权。

当前前端存在两套不一致转换：`StartMachiningJob` payload 会转换 prediction point 坐标，而旧 `ShowWallErrorField` 发送原坐标。v2 在 Unity 给出上述契约前不得假定二者可以直接复用。

## 发布与兼容

- 新 Unity Build 应随 loader/data/framework/wasm 原子发布一个版本化 `Build/bridge-manifest.json`，声明 `protocol_version`、`build_id` 和 `preview-operation-v1` capability。
- 前端只在 manifest 明确匹配时启用 v2；没有 manifest 的当前 Build 保持 legacy diagnostic mode，不能标为场景已确认或安全可 preview。
- 新 Build 必须更新全部 asset URL 的 content hash/build id；`Reload Runtime` 只重建当前页面加载的 instance，不是 Build 升级机制。

## 最小验收

1. VM1 → VM2 → VM3 中，每个 `StartMachiningJob` 之前都有同 identity 的 `UnitySceneInputReady`。
2. 迟到 callback、旧 runtime callback 或另一 VM 的 callback 不会改变当前 session。
3. `UnityMachiningCompleted` 返回后立即执行下一次 `PrepareSceneInput` 不触发残留 error cloud、PlayerLoop 重入或旧 scene 复用。
4. Unity 的内存记录能证明每轮 Reset / job 完成后 mesh/GFX 资源回到可接受基线；不能仅靠增大 WebGL 内存掩盖增长。
