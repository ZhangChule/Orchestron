export const SNAPSHOT_SCHEMA_VERSION = 'workflow-platform-run-snapshot.v2'
export const SUPPORTED_SNAPSHOT_SCHEMA_VERSIONS = Object.freeze([
  'workflow-platform-run-snapshot.v1',
  SNAPSHOT_SCHEMA_VERSION,
])

export function createRunSnapshot(input = {}, options = {}) {
  const workflowState = normalizeWorkflowState(input.workflowState ?? {})
  const timestamp = timestampFrom(options.now)
  return {
    active_geometry_artifact_refs: cloneValue(workflowState.active_geometry_artifact_refs ?? {}),
    app_version: input.appVersion ?? 'workflow-platform-frontend',
    event_log: cloneValue(workflowState.event_log ?? []),
    exported_at: timestamp,
    geometry_artifacts: cloneValue(workflowState.geometry_artifacts ?? []),
    initial_process_parameter_base: cloneValue(workflowState.initial_process_parameter_base ?? {}),
    node_result_versions: cloneValue(workflowState.node_result_versions ?? []),
    node_results: cloneValue(workflowState.node_results ?? {}),
    parameter_base_versions: cloneValue(workflowState.parameter_base_versions ?? []),
    parameter_patches: cloneValue(workflowState.parameter_patches ?? []),
    process_parameters: cloneValue(workflowState.process_parameters ?? {}),
    run_mode: input.runMode ?? workflowState.run_mode ?? 'run_all',
    runtime_version: input.runtimeVersion ?? 'workflow-runtime-v0',
    run_history: cloneValue(workflowState.run_history ?? []),
    runtime_metrics: cloneValue(workflowState.runtime_metrics ?? {}),
    schema_version: SNAPSHOT_SCHEMA_VERSION,
    timestamp,
    visualization_sessions: cloneValue(workflowState.visualization_sessions ?? []),
    workflow_graph: {
      edges: cloneValue(input.edges ?? []),
      nodes: cloneValue(input.nodes ?? []),
      selected_node_id: input.selectedNodeId ?? null,
    },
    workflow_state: workflowState,
  }
}

export function parseRunSnapshot(snapshot) {
  const parsed = typeof snapshot === 'string' ? JSON.parse(snapshot) : cloneValue(snapshot)
  if (parsed?.schema_version && !SUPPORTED_SNAPSHOT_SCHEMA_VERSIONS.includes(parsed.schema_version)) {
    throw new Error(`Unsupported snapshot schema: ${parsed?.schema_version ?? 'missing'}`)
  }
  parsed.schema_version = parsed.schema_version ?? 'legacy'
  if (!Array.isArray(parsed.workflow_graph?.nodes) || !Array.isArray(parsed.workflow_graph?.edges)) {
    throw new Error('Snapshot workflow_graph must include nodes and edges arrays.')
  }
  return parsed
}

export function restoreRunSnapshot(snapshot) {
  const parsed = parseRunSnapshot(snapshot)
  const normalizedWorkflowState = normalizeWorkflowState({
    ...(parsed.workflow_state ?? {}),
    event_log: cloneValue(parsed.workflow_state?.event_log ?? parsed.event_log ?? []),
    active_geometry_artifact_refs: cloneValue(parsed.workflow_state?.active_geometry_artifact_refs ?? parsed.active_geometry_artifact_refs ?? {}),
    geometry_artifacts: cloneValue(parsed.workflow_state?.geometry_artifacts ?? parsed.geometry_artifacts ?? []),
    initial_process_parameter_base: cloneValue(parsed.workflow_state?.initial_process_parameter_base ?? parsed.initial_process_parameter_base ?? {}),
    node_result_versions: cloneValue(parsed.workflow_state?.node_result_versions ?? parsed.node_result_versions ?? []),
    node_results: cloneValue(parsed.workflow_state?.node_results ?? parsed.node_results ?? {}),
    parameter_base_versions: cloneValue(parsed.workflow_state?.parameter_base_versions ?? parsed.parameter_base_versions ?? parsed.workflow_state?.process_parameter_base_versions ?? []),
    parameter_patches: cloneValue(parsed.workflow_state?.parameter_patches ?? parsed.parameter_patches ?? []),
    process_parameters: cloneValue(parsed.workflow_state?.process_parameters ?? parsed.process_parameters ?? {}),
    run_history: cloneValue(parsed.workflow_state?.run_history ?? parsed.run_history ?? []),
    runtime_metrics: cloneValue(parsed.workflow_state?.runtime_metrics ?? parsed.runtime_metrics ?? {}),
    visualization_sessions: cloneValue(parsed.workflow_state?.visualization_sessions ?? parsed.visualization_sessions ?? []),
  })
  const workflowState = terminateSnapshotPreviewOwnership(
    normalizedWorkflowState,
    parsed.exported_at ?? parsed.timestamp ?? null,
  )

  return {
    edges: cloneValue(parsed.workflow_graph.edges),
    nodes: cloneValue(parsed.workflow_graph.nodes),
    runMode: parsed.run_mode ?? workflowState.run_mode ?? 'run_all',
    selectedNodeId: parsed.workflow_graph.selected_node_id ?? parsed.workflow_graph.nodes[0]?.id ?? null,
    workflowState,
  }
}

function terminateSnapshotPreviewOwnership(workflowState, restoredAt) {
  const activeSessionId = workflowState.active_visualization_session_id ?? null
  const visualizationSessions = (workflowState.visualization_sessions ?? []).map((session) => {
    const cloned = cloneValue(session)
    const status = String(cloned.status ?? '').toLowerCase()
    const isLiveSession = cloned.active === true
      || cloned.visualization_session_id === activeSessionId
      || ['busy', 'preparing', 'previewing', 'running'].includes(status)
    if (!isLiveSession) return cloned
    return {
      ...cloned,
      active: false,
      invalidated_at: cloned.invalidated_at ?? restoredAt ?? undefined,
      runtime_warning: cloned.runtime_warning ?? 'Preview activity was not resumed after snapshot restore.',
      status: 'invalidated',
    }
  })
  return {
    ...workflowState,
    active_visualization_session_id: null,
    preview_runtime_status: {
      block_reason: null,
      current_session_id: null,
      last_runtime_warning: null,
      node_id: null,
      requires_rerun_node_id: null,
      safe_to_preview: true,
      status: 'preview_requestable',
      visualization_session_id: null,
    },
    status: workflowState.status === 'running' ? 'paused' : workflowState.status,
    visualization_sessions: visualizationSessions,
  }
}

function timestampFrom(now) {
  if (typeof now === 'function') return now()
  return new Date().toISOString()
}

function normalizeWorkflowState(workflowState) {
  const cloned = cloneValue(workflowState ?? {})
  return {
    ...cloned,
    active_geometry_artifact_refs: cloneValue(cloned.active_geometry_artifact_refs ?? {}),
    event_log: cloneValue(cloned.event_log ?? []),
    geometry_artifacts: cloneValue(cloned.geometry_artifacts ?? []),
    initial_process_parameter_base: cloneValue(cloned.initial_process_parameter_base ?? {}),
    node_result_versions: cloneValue(cloned.node_result_versions ?? []),
    node_results: cloneValue(cloned.node_results ?? {}),
    parameter_base_versions: cloneValue(cloned.parameter_base_versions ?? cloned.process_parameter_base_versions ?? []),
    parameter_patches: cloneValue(cloned.parameter_patches ?? []),
    process_parameters: cloneValue(cloned.process_parameters ?? {}),
    run_history: cloneValue(cloned.run_history ?? []),
    run_mode: cloned.run_mode ?? 'run_all',
    runtime_metrics: cloneValue(cloned.runtime_metrics ?? {}),
    visualization_sessions: cloneValue(cloned.visualization_sessions ?? []),
  }
}

function cloneValue(value) {
  if (value == null) return value
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value))
}
