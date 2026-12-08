import test from 'node:test'
import assert from 'node:assert/strict'

import {
  previewRuntimeStatusLabel,
  previewRuntimeStatusTone,
  previewRuntimeWarningDetail,
  shortPreviewNodeLabel,
} from '../ui/previewRuntimeStatusView.js'

const english = (key) => ({
  'diagnostics.none': 'none',
  'diagnostics.detail.runtimeWarning': 'warning',
  'diagnostics.detail.session': 'session',
  'virtual.previewStatus.busy': 'Unity Preview Status: Preview running: {node}',
  'virtual.previewStatus.invalidated': 'Unity Preview Status: Preview interrupted; reload Unity runtime',
  'virtual.previewStatus.previewRequestable': 'Unity Preview Status: Preview command available; Unity idle unconfirmed',
  'virtual.previewStatus.reloading': 'Unity Preview Status: Reloading Unity runtime',
  'virtual.previewStatus.runtimeUnstable': 'Unity Preview Status: Runtime faulted; reload Unity runtime',
  'virtual.previewStatus.sceneInputConfirmed': 'Unity Preview Status: Scene input confirmed; preview command available',
  'virtual.previewStatus.sceneInputUnconfirmed': 'Unity Preview Status: Scene input command sent; Unity confirmation unavailable',
}[key] ?? key)

test('previewRuntimeStatusLabel maps Unity runtime states to operator messages', () => {
  assert.equal(previewRuntimeStatusLabel({ status: 'preview_requestable' }, english), 'Unity Preview Status: Preview command available; Unity idle unconfirmed')
  assert.equal(previewRuntimeStatusLabel({ status: 'ready_for_next_preview' }, english), 'Unity Preview Status: Preview command available; Unity idle unconfirmed')
  assert.equal(previewRuntimeStatusLabel({ node_id: 'virtual-machining-3', status: 'busy' }, english), 'Unity Preview Status: Preview running: VM3')
  assert.equal(previewRuntimeStatusLabel({ status: 'reloading' }, english), 'Unity Preview Status: Reloading Unity runtime')
  assert.equal(previewRuntimeStatusLabel({ status: 'runtime_unstable' }, english), 'Unity Preview Status: Runtime faulted; reload Unity runtime')
  assert.equal(previewRuntimeStatusLabel({ status: 'invalidated' }, english), 'Unity Preview Status: Preview interrupted; reload Unity runtime')
})

test('previewRuntimeStatusLabel retains an English fallback without a translator', () => {
  assert.equal(
    previewRuntimeStatusLabel({ node_id: 'virtual-machining-3', status: 'busy' }),
    'Unity Preview Status: Preview running: VM3',
  )
})

test('preview runtime localization translates platform status text while retaining raw Unity warnings', () => {
  const chinese = (key) => ({
    'diagnostics.detail.runtimeWarning': '运行时警告',
    'diagnostics.detail.session': '会话',
    'virtual.previewStatus.busy': 'Unity 预览状态：正在预览：{node}',
    'virtual.previewStatus.invalidated': 'Unity 预览状态：预览已中断；请重新加载 Unity 运行时',
    'virtual.previewStatus.previewRequestable': 'Unity 预览状态：可执行预览命令；Unity 空闲状态未确认',
    'virtual.previewStatus.reloading': 'Unity 预览状态：正在重新加载 Unity 运行时',
    'virtual.previewStatus.runtimeUnstable': 'Unity 预览状态：运行时故障；请重新加载 Unity 运行时',
    'virtual.previewStatus.sceneInputConfirmed': 'Unity 预览状态：场景输入已确认；可执行预览命令',
    'virtual.previewStatus.sceneInputUnconfirmed': 'Unity 预览状态：已发送场景输入命令；Unity 确认不可用',
  }[key] ?? key)

  assert.equal(
    previewRuntimeStatusLabel({ node_id: 'virtual-machining-3', status: 'busy' }, chinese),
    'Unity 预览状态：正在预览：VM3',
  )
  assert.equal(
    previewRuntimeWarningDetail({
      current_session_id: 'vis-1',
      last_runtime_warning: 'table index is out of bounds',
    }, chinese),
    '运行时警告=table index is out of bounds | 会话=vis-1',
  )
})

test('previewRuntimeStatusTone returns a compact UI tone', () => {
  assert.equal(previewRuntimeStatusTone({ status: 'busy' }), 'running')
  assert.equal(previewRuntimeStatusTone({ status: 'reloading' }), 'running')
  assert.equal(previewRuntimeStatusTone({ frontend_command_allowed: true, status: 'preview_requestable' }), 'neutral')
  assert.equal(previewRuntimeStatusTone({ status: 'preview_requestable', safe_to_preview: false }), 'error')
  assert.equal(previewRuntimeStatusTone({ status: 'runtime_unstable' }), 'error')
})

test('previewRuntimeWarningDetail exposes selected runtime warning context', () => {
  assert.equal(previewRuntimeWarningDetail({ last_runtime_warning: null }, english), 'none')
  assert.match(previewRuntimeWarningDetail({
    current_session_id: 'vis-1',
    last_runtime_warning: 'table index is out of bounds',
    requires_rerun_node_id: 'virtual-machining-2',
    widget_runtime: { block_reason: 'runtime_teardown_pending' },
  }, english), /table index is out of bounds/)
})

test('shortPreviewNodeLabel stays deterministic', () => {
  assert.equal(shortPreviewNodeLabel('virtual-machining-4'), 'VM4')
  assert.equal(shortPreviewNodeLabel('node-x', '#7 Virtual Machining Platform'), 'VM7')
})
