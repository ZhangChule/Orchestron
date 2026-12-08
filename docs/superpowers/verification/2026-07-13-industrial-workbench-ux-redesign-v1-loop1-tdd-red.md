# 工业工作台 UX 重设计 v1：Loop 1 TDD RED 持久转录

> 审计说明：这是本实施会话中、创建 fixture 之前终端 RED 结果的持久转录。本文在 GREEN 后落盘，文件元数据不能独立证明 RED 早于实现；时序依据为本会话实现记录。本文不是当时实时创建的日志，也不声称保存完整原始 stack trace。

## 命令

```text
node --test workflow_platform/frontend/tests/industrialWorkbenchInvariants.test.mjs
```

## 捕获结果摘要

- 进程退出：非零（`1`）。
- 错误类型：`ERR_MODULE_NOT_FOUND`。
- 缺失模块（相对路径）：`workflow_platform/frontend/tests/fixtures/industrialWorkbenchFixture.mjs`。

终端输出摘要如下：

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'D:\PhD\ARPPL_code\workflow_platform\frontend\tests\fixtures\industrialWorkbenchFixture.mjs' imported from D:\PhD\ARPPL_code\workflow_platform\frontend\tests\industrialWorkbenchInvariants.test.mjs
```

该 RED 仅证明预先编写的测试在 fixture 尚不存在时因 import 缺失而失败；它不是 runtime、backend、Unity 或产品代码失败的证据。
