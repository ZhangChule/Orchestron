export const DIAGNOSTIC_SOURCES = Object.freeze([
  'all',
  'runtime',
  'session',
  'result',
  'artifact',
  'run',
])

export const DIAGNOSTIC_SEVERITIES = Object.freeze([
  'all',
  'error',
  'warning',
  'info',
])

const ERROR_STATUSES = new Set([
  'error',
  'failed',
  'failure',
  'invalidated',
  'runtime_unstable',
  'timeout',
  'timed_out',
])

const WARNING_STATUSES = new Set([
  'blocked',
  'warning',
])

function nonEmptyString(value) {
  const text = String(value ?? '').trim()
  return text || null
}

function statusSeverity(status) {
  const normalized = nonEmptyString(status)?.toLowerCase() ?? ''
  if (ERROR_STATUSES.has(normalized)) return 'error'
  if (WARNING_STATUSES.has(normalized)) return 'warning'
  return 'info'
}

function diagnosticTarget({ nodeId = null, sessionId = null } = {}) {
  return {
    canvas: Boolean(nodeId),
    inspector: Boolean(nodeId),
    unity: Boolean(nodeId || sessionId),
  }
}

function createItem({
  detail = null,
  id,
  nodeId = null,
  sessionId = null,
  severity,
  source,
  titleCode,
}) {
  return {
    detail: nonEmptyString(detail),
    id,
    nodeId: nonEmptyString(nodeId),
    sessionId: nonEmptyString(sessionId),
    severity,
    source,
    target: diagnosticTarget({ nodeId, sessionId }),
    titleCode,
  }
}

function runtimeDiagnostic(previewRuntimeStatus) {
  const status = nonEmptyString(previewRuntimeStatus?.status)
  const warning = nonEmptyString(previewRuntimeStatus?.last_runtime_warning)
  const guardReason = nonEmptyString(previewRuntimeStatus?.block_reason)
  const statusDerivedSeverity = statusSeverity(status)
  const severity = statusDerivedSeverity === 'info' && (warning || guardReason) ? 'warning' : statusDerivedSeverity
  if (!warning && !guardReason && severity === 'info') return null
  return createItem({
    detail: warning ?? guardReason ?? status,
    id: `runtime:${status ?? 'warning'}:${previewRuntimeStatus?.visualization_session_id ?? previewRuntimeStatus?.current_session_id ?? 'none'}`,
    nodeId: previewRuntimeStatus?.node_id ?? previewRuntimeStatus?.virtual_node_id ?? null,
    sessionId: previewRuntimeStatus?.visualization_session_id ?? previewRuntimeStatus?.current_session_id ?? null,
    severity: severity === 'info' ? 'warning' : severity,
    source: 'runtime',
    titleCode: 'runtime-status',
  })
}

function technicalGuardDiagnostic(technicalPreviewShortcut) {
  if (technicalPreviewShortcut?.terminalState !== 'guard-rejected') return null
  const reason = nonEmptyString(technicalPreviewShortcut?.reason)
  if (!reason) return null
  const nodeId = technicalPreviewShortcut?.nodeId ?? null
  const sessionId = technicalPreviewShortcut?.sessionId ?? null
  return createItem({
    detail: reason,
    id: `runtime:technical-guard:${nodeId ?? 'none'}:${sessionId ?? 'none'}`,
    nodeId,
    sessionId,
    severity: 'warning',
    source: 'runtime',
    titleCode: 'guard-reason',
  })
}

function sessionDiagnostic(session) {
  const severity = statusSeverity(session?.status)
  if (severity === 'info') return null
  const sessionId = session?.visualization_session_id ?? session?.preview_session_id ?? null
  return createItem({
    detail: session?.runtime_warning ?? session?.status ?? null,
    id: `session:${sessionId ?? 'none'}:${session?.status ?? 'unknown'}`,
    nodeId: session?.virtual_node_id ?? null,
    sessionId,
    severity,
    source: 'session',
    titleCode: 'session-status',
  })
}

function staleResultDiagnostic(result) {
  if (result?.stale !== true) return null
  const versionId = result?.node_result_version_id ?? 'unknown'
  return createItem({
    detail: result?.stale_reason ?? versionId,
    id: `result:${result?.node_id ?? 'none'}:${versionId}`,
    nodeId: result?.node_id ?? null,
    severity: 'warning',
    source: 'result',
    titleCode: 'result-stale',
  })
}

function staleArtifactDiagnostic(artifact) {
  if (artifact?.stale !== true) return null
  const artifactId = artifact?.artifact_id ?? 'unknown'
  return createItem({
    detail: artifact?.stale_reason ?? artifactId,
    id: `artifact:${artifactId}`,
    nodeId: artifact?.source_node_id ?? null,
    sessionId: artifact?.source_visualization_session_id ?? null,
    severity: 'warning',
    source: 'artifact',
    titleCode: 'artifact-stale',
  })
}

function eventSeverity(event) {
  const explicit = nonEmptyString(event?.severity ?? event?.level)?.toLowerCase()
  if (['error', 'warning', 'info'].includes(explicit)) return explicit
  const eventType = nonEmptyString(event?.event_type)?.toLowerCase() ?? ''
  if (/(fail|error|invalidat|timeout)/.test(eventType)) return 'error'
  if (/(warn|stale|guard|block)/.test(eventType)) return 'warning'
  return 'info'
}

function runDiagnostic(event, index) {
  const severity = eventSeverity(event)
  if (severity === 'info') return null
  const payload = event?.payload ?? {}
  const eventType = event?.event_type ?? 'event'
  return createItem({
    detail: event?.summary ?? eventType,
    id: `run:${eventType}:${event?.node_id ?? payload?.node_id ?? 'none'}:${index}`,
    nodeId: event?.node_id ?? payload?.node_id ?? null,
    sessionId: payload?.visualization_session_id ?? event?.visualization_session_id ?? null,
    severity,
    source: 'run',
    titleCode: 'run-event',
  })
}

function workflowStatusDiagnostic(workflowState) {
  const status = nonEmptyString(workflowState?.status)?.toLowerCase() ?? ''
  if (!['error', 'failed', 'failure'].includes(status)) return null
  return createItem({
    detail: status,
    id: `run:workflow-status:${status}`,
    severity: 'error',
    source: 'run',
    titleCode: 'workflow-status',
  })
}

export function filterDiagnosticItems(items = [], { severity = 'all', source = 'all' } = {}) {
  const selectedSeverity = DIAGNOSTIC_SEVERITIES.includes(severity) ? severity : 'all'
  const selectedSource = DIAGNOSTIC_SOURCES.includes(source) ? source : 'all'
  return items.filter((item) => (
    (selectedSeverity === 'all' || item.severity === selectedSeverity)
    && (selectedSource === 'all' || item.source === selectedSource)
  ))
}

function diagnosticSummary(items) {
  return {
    errorCount: items.filter((item) => item.severity === 'error').length,
    infoCount: items.filter((item) => item.severity === 'info').length,
    totalCount: items.length,
    warningCount: items.filter((item) => item.severity === 'warning').length,
  }
}

/**
 * Builds a read-only list of actionable diagnostic evidence. It does not
 * translate, mutate WorkflowState, or infer a Unity runtime lifecycle state.
 */
export function createDiagnosticsPresentation({
  previewRuntimeStatus = {},
  technicalPreviewShortcut = null,
  workflowState = {},
} = {}) {
  const items = [
    runtimeDiagnostic(previewRuntimeStatus),
    technicalGuardDiagnostic(technicalPreviewShortcut),
    ...(workflowState?.visualization_sessions ?? []).map(sessionDiagnostic),
    ...(workflowState?.node_result_versions ?? []).map(staleResultDiagnostic),
    ...(workflowState?.geometry_artifacts ?? []).map(staleArtifactDiagnostic),
    workflowStatusDiagnostic(workflowState),
    ...(workflowState?.event_log ?? []).map(runDiagnostic),
  ].filter(Boolean)

  return {
    items,
    summary: diagnosticSummary(items),
  }
}
