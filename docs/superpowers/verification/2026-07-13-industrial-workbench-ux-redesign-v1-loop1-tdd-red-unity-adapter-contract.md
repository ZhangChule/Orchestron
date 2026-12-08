# 工业工作台 UX 重设计 v1：Loop 1 Unity Adapter Fixture RED 持久转录

> 审计说明：这是本实施会话中，在修正 fixture 前运行新增 adapter 合同断言的结果摘要。本文在随后 GREEN 前后落盘；文件元数据不能独立证明 RED 早于修正，时序依据为本会话实现记录。本文不声称保存完整原始 stack trace。

## 命令

```text
node --test workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs
```

## 捕获结果摘要

- 进程退出：非零（`1`）。
- 失败 1：`fixture exposes an explicit Unity adapter input`；旧 fixture 没有 `unityAdapterInput`。
- 失败 2：`fixture keeps the Unity machining job payload aligned with the real adapter` 的严格深度比较失败。
  - 旧 `unityAdapterPayload` 使用了编造的 `coordinate_space`、`visualization_session_id` 和转换后坐标。
  - 实际 `buildUnityMachiningJobPayload({})` 输出为 `unity-machining-job-v1` schema、`unity_machining_job` type、`workflow_platform` source、规范化 process/workpiece/toolpath 字段及空 points。

该 RED 证明旧 fixture 的 Unity payload 并非由现有 adapter 合同推导，且缺少显式 adapter 输入。它不表示 adapter、backend、Unity runtime 或产品代码需要修改；修复范围仅限纯测试 fixture 与断言。
