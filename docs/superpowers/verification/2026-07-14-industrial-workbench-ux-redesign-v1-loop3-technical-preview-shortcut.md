# Loop 3.2：技术快捷操作 · 执行预览工序

日期：2026-07-14  
状态：待 localhost 人工 Gate；`tasks.md` 中的 3.2 在通过前保持未勾选。

## 本切片范围

为当前选中的、具有最新可用 prediction 的 VM 增加主操作“技术快捷操作 · 执行预览工序”。它只编排既有前端 handler：

```text
校验当前 prediction / guard
→ Prepare Scene（reset → import/load → clear → apply）
→ Start Cutting（StartMachiningJob → completed 等待）
→ 已有 completed 监听器捕获 TriDexel artifact
→ 报告终态证据
```

没有修改后端计算、wall-error 语义、workflow executor、GeometryArtifact/snapshot 契约、Unity bridge、Unity command queue 或 Unity Build。

## 安全语义

- 起始 guard、没有最新 prediction 或 `safe_to_preview !== true` 时，不调用任何既有 Unity handler。
- `Prepare Scene` 内部在 reset、import/load、clear、apply 之间复用既有 runtime/session 证据检查；warning、invalidated 或 timeout 出现后不再发送后续自动命令。
- 选中的 VM 或 visualization session 在准备期间改变时，不会启动加工。
- shortcut 不额外调用 `Apply Error Cloud`，避免重复清云/应用云。
- completed callback 与 artifact 捕获分开表达；捕获成功时终态为“artifact 已捕获；Unity idle 未确认”，不触发第二次 preview，也不把它表述为稳定或 Ready。

## 自动化与服务证据

```text
node --test workflow_platform/frontend/tests/*.mjs
350 passed, 0 failed

node --check workflow_platform/frontend/app.js
node --check workflow_platform/frontend/ui/technicalPreviewShortcut.js
openspec validate d20260713-workflow-industrial-workbench-ux-redesign-v1 --strict
git diff --check
```

严格 OpenSpec 校验和语法/patch 检查通过。工作区仅输出既有 CRLF 提示和环境既有 TLS 提示，未出现测试或 patch 错误。

本地服务已通过：

```text
docker compose -f workflow_platform/docker/compose.yml up -d --build
http://localhost:8080/health -> ok
```

入口页面已包含 `runTechnicalPreviewShortcut`、缓存版本 `workflow-platform-ia-ui-redesign-v22` 和完整英文默认名称；终端按 ISO-8859-1 解码 UTF-8 中点时显示为 `Â·`，浏览器以 HTML 的 UTF-8 meta 正确解析，不是页面文案回归。

## 单一 localhost Gate（最多三项）

打开 [http://localhost:8080/](http://localhost:8080/)，必要时硬刷新一次。

1. 在无当前可用 prediction、或 Unity 许可未确认时，确认“技术快捷操作 · 执行预览工序”不可点击，并且没有发起 Unity 操作。
2. 在具有当前 prediction 的 VM 上点击该操作，确认右侧状态按校验、准备场景、清云/应用云、加工/回调依次更新；不需要再单独点击 Apply Error Cloud。
3. 有 artifact 时，确认终态明确写为“artifact 已捕获；Unity idle 未确认”；如出现 warning / invalidated / timeout，确认它停在当前证据，不继续自动加工。

请以“通过 / 调整 / 停止”回复。通过后才勾选 3.2；本轮不会开始 3.3。
