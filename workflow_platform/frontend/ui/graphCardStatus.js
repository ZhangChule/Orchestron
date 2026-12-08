function normalizedStatus(status) {
  return typeof status === 'string' ? status.trim().toLowerCase() : ''
}

export function graphCardStatusDescriptor(status) {
  const value = normalizedStatus(status)
  if (!value) return { labelKey: 'canvas.cardStatus.notRun', tone: 'neutral' }
  if (['busy', 'loading', 'machining', 'previewing', 'running'].includes(value)) {
    return { labelKey: 'canvas.cardStatus.running', tone: 'info' }
  }
  if (['completed', 'succeeded'].includes(value)) {
    return { labelKey: 'canvas.cardStatus.completed', tone: 'success' }
  }
  if (['prepared'].includes(value)) {
    return { labelKey: 'canvas.cardStatus.prepared', tone: 'info' }
  }
  if (['ready'].includes(value)) {
    return { labelKey: 'canvas.cardStatus.resultAvailable', tone: 'info' }
  }
  if (['preview_requestable', 'ready_for_next_preview'].includes(value)) {
    return { labelKey: 'canvas.cardStatus.previewRequestable', tone: 'info' }
  }
  if (value === 'invalidated') {
    return { labelKey: 'canvas.cardStatus.invalidated', tone: 'danger' }
  }
  if (['error', 'failed'].includes(value)) {
    return { labelKey: 'canvas.cardStatus.failure', tone: 'danger' }
  }
  if (value === 'runtime_unstable') {
    return { labelKey: 'canvas.cardStatus.runtimeUnstable', tone: 'danger' }
  }
  if (['stale', 'warning'].includes(value)) {
    return { labelKey: 'canvas.cardStatus.attention', tone: 'warning' }
  }
  return { labelKey: 'canvas.cardStatus.unknown', tone: 'neutral' }
}
