const ENGLISH_FALLBACKS = Object.freeze({
  'diagnostics.detail.block': 'block',
  'diagnostics.detail.lastError': 'last error',
  'diagnostics.detail.node': 'node',
  'diagnostics.detail.rerun': 'rerun',
  'diagnostics.detail.runtime': 'runtime',
  'diagnostics.detail.runtimeWarning': 'warning',
  'diagnostics.detail.session': 'session',
  'diagnostics.detail.status': 'status',
  'diagnostics.none': 'none',
  'virtual.previewStatus.busy': 'Unity Preview Status: Preview running: {node}',
  'virtual.previewStatus.invalidated': 'Unity Preview Status: Preview interrupted; reload Unity runtime',
  'virtual.previewStatus.previewRequestable': 'Unity Preview Status: Preview command available; Unity idle unconfirmed',
  'virtual.previewStatus.reloading': 'Unity Preview Status: Reloading Unity runtime',
  'virtual.previewStatus.runtimeUnstable': 'Unity Preview Status: Runtime faulted; reload Unity runtime',
  'virtual.previewStatus.sceneInputConfirmed': 'Unity Preview Status: Scene input confirmed; preview command available',
  'virtual.previewStatus.sceneInputUnconfirmed': 'Unity Preview Status: Scene input command sent; Unity confirmation unavailable',
})

function localizedText(translate, key) {
  return typeof translate === 'function' ? translate(key) : (ENGLISH_FALLBACKS[key] ?? key)
}

function interpolate(template, values = {}) {
  return String(template).replace(/\{(\w+)\}/g, (placeholder, key) => values[key] ?? placeholder)
}

function runtimeStatusMessageKey(status = {}) {
  if (status.status === 'busy') return 'virtual.previewStatus.busy'
  if (status.status === 'reloading') return 'virtual.previewStatus.reloading'
  if (status.status === 'runtime_unstable') return 'virtual.previewStatus.runtimeUnstable'
  if (status.status === 'invalidated') return 'virtual.previewStatus.invalidated'
  if (status.status === 'scene_input_confirmed') return 'virtual.previewStatus.sceneInputConfirmed'
  if (status.status === 'scene_input_unconfirmed') return 'virtual.previewStatus.sceneInputUnconfirmed'
  return 'virtual.previewStatus.previewRequestable'
}

export function previewRuntimeStatusLabel(status = {}, translate) {
  const label = status.node_short_label ?? shortPreviewNodeLabel(status.node_id ?? status.virtual_node_id, status.node_display_label)
  return interpolate(localizedText(translate, runtimeStatusMessageKey(status)), { node: label })
}

export function previewRuntimeStatusTone(status = {}) {
  const frontendCommandAllowed = status.frontend_command_allowed ?? status.safe_to_preview
  if (status.status === 'busy' || status.status === 'reloading') return 'running'
  if (['preview_requestable', 'ready_for_next_preview'].includes(status.status) && frontendCommandAllowed === false) return 'error'
  if (['preview_requestable', 'ready_for_next_preview', 'scene_input_confirmed', 'scene_input_unconfirmed'].includes(status.status)) return 'neutral'
  if (frontendCommandAllowed === true && !status.last_runtime_warning) return 'neutral'
  return 'error'
}

export function previewRuntimeWarningDetail(status = {}, translate) {
  const runtime = status.widget_runtime ?? {}
  const parts = []
  if (status.block_reason) parts.push(localizedText(translate, 'diagnostics.detail.block') + '=' + status.block_reason)
  if (runtime.block_reason && runtime.block_reason !== status.block_reason) parts.push(localizedText(translate, 'diagnostics.detail.runtime') + '=' + runtime.block_reason)
  if (runtime.last_error) parts.push(localizedText(translate, 'diagnostics.detail.lastError') + '=' + runtime.last_error)
  if (status.last_runtime_warning) parts.push(localizedText(translate, 'diagnostics.detail.runtimeWarning') + '=' + status.last_runtime_warning)
  if (status.current_session_id) parts.push(localizedText(translate, 'diagnostics.detail.session') + '=' + status.current_session_id)
  if (status.requires_rerun_node_id) parts.push(localizedText(translate, 'diagnostics.detail.rerun') + '=' + status.requires_rerun_node_id)
  if (status.node_id || status.virtual_node_id) parts.push(localizedText(translate, 'diagnostics.detail.node') + '=' + (status.node_id ?? status.virtual_node_id))
  return parts.join(' | ') || (status.status
    ? localizedText(translate, 'diagnostics.detail.status') + '=' + previewRuntimeStatusLabel(status, translate)
    : localizedText(translate, 'diagnostics.none'))
}

export function shortPreviewNodeLabel(nodeId, fallback = 'VM') {
  const match = String(nodeId ?? '').match(/virtual-machining-(\d+)/)
  if (match) return 'VM' + match[1]
  const fallbackMatch = String(fallback ?? '').match(/#?(\d+)/)
  if (fallbackMatch && /virtual/i.test(String(fallback ?? ''))) return 'VM' + fallbackMatch[1]
  return String(fallback ?? 'VM')
}
