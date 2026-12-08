export const VISUALIZATION_SESSION_SCHEMA_VERSION = 'workflow-visualization-session.v1'

export function createVisualizationSession(input = {}) {
  const unityPayload = cloneValue(input.unity_payload ?? input.unityPayload ?? {})
  const sessionId = input.visualization_session_id
    ?? input.visualizationSessionId?.()
    ?? createVisualizationSessionId()
  return {
    active: input.active ?? false,
    created_at: input.created_at ?? timestampFrom(input.now),
    created_by: input.created_by ?? 'manual_preview',
    node_display_label: input.node_display_label ?? input.nodeDisplayLabel ?? input.virtual_node_id ?? null,
    geometry_artifact_id: input.geometry_artifact_id ?? input.geometryArtifactId ?? null,
    node_result_version_id: input.node_result_version_id ?? input.nodeResultVersionId ?? null,
    parameter_base_version_id: input.parameter_base_version_id ?? input.parameterBaseVersionId ?? null,
    payload_schema_version: input.payload_schema_version ?? VISUALIZATION_SESSION_SCHEMA_VERSION,
    payload_summary: summarizeUnityPayload(unityPayload),
    preview_session_id: input.preview_session_id ?? input.previewSessionId ?? sessionId,
    runtime_warning: input.runtime_warning ?? input.runtimeWarning ?? null,
    scene_payload: cloneValue(input.scene_payload ?? input.scenePayload ?? null),
    status: input.status ?? 'ready',
    unity_payload: unityPayload,
    unity_payload_ref: input.unity_payload_ref ?? input.unityPayloadRef ?? null,
    virtual_node_id: input.virtual_node_id ?? input.virtualNodeId ?? null,
    visualization_session_id: sessionId,
  }
}

export function createVisualizationSessionRetry(state, sessionId, options = {}) {
  const source = (state.visualization_sessions ?? [])
    .find((session) => session.visualization_session_id === sessionId)
  if (!source || !requiresFreshPreviewSession(source)) {
    return {
      created: false,
      session: cloneValue(source ?? null),
      state: cloneValue(state),
    }
  }
  const retry = createVisualizationSession({
    active: false,
    created_by: options.created_by ?? options.createdBy ?? 'manual_preview_retry',
    geometry_artifact_id: source.geometry_artifact_id ?? null,
    node_display_label: options.node_display_label ?? options.nodeDisplayLabel ?? source.node_display_label,
    node_result_version_id: source.node_result_version_id ?? null,
    now: options.now,
    parameter_base_version_id: source.parameter_base_version_id ?? null,
    payload_schema_version: source.payload_schema_version ?? VISUALIZATION_SESSION_SCHEMA_VERSION,
    runtime_warning: null,
    scene_payload: source.scene_payload ?? null,
    status: 'ready',
    unity_payload: source.unity_payload ?? {},
    unity_payload_ref: source.unity_payload_ref ?? null,
    virtual_node_id: source.virtual_node_id ?? null,
    visualization_session_id: options.visualization_session_id
      ?? options.visualizationSessionId?.(),
  })
  return {
    created: true,
    session: retry,
    state: {
      ...state,
      active_visualization_session_id: state.active_visualization_session_id === sessionId
        ? null
        : state.active_visualization_session_id ?? null,
      visualization_sessions: [
        ...(state.visualization_sessions ?? []).map(cloneValue),
        retry,
      ],
    },
  }
}

export function addVisualizationSession(state, session) {
  return {
    ...state,
    visualization_sessions: [
      ...(state.visualization_sessions ?? []),
      cloneValue(session),
    ],
  }
}

export function latestVisualizationSessionForNode(state, virtualNodeId) {
  const matches = (state.visualization_sessions ?? [])
    .filter((session) => session.virtual_node_id === virtualNodeId)
  return cloneValue(matches.at(-1) ?? null)
}

export function findVisualizationSession(state, sessionId) {
  return cloneValue((state.visualization_sessions ?? [])
    .find((session) => session.visualization_session_id === sessionId) ?? null)
}

export function activateVisualizationSession(state, sessionId, options = {}) {
  const timestamp = timestampFrom(options.now)
  const target = (state.visualization_sessions ?? [])
    .find((session) => session.visualization_session_id === sessionId)
  if (isTerminalPreviewSession(target)) {
    return {
      ...state,
      active_visualization_session_id: state.active_visualization_session_id === sessionId
        ? null
        : state.active_visualization_session_id ?? null,
      updated_at: timestamp,
      visualization_sessions: (state.visualization_sessions ?? []).map((session) => {
        if (session.visualization_session_id !== sessionId) return cloneValue(session)
        return {
          ...cloneValue(session),
          active: false,
          updated_at: timestamp,
        }
      }),
    }
  }
  return {
    ...state,
    active_visualization_session_id: sessionId,
    updated_at: timestamp,
    visualization_sessions: (state.visualization_sessions ?? []).map((session) => {
      const active = session.visualization_session_id === sessionId
      return {
        ...cloneValue(session),
        active,
        status: active ? 'previewing' : (session.status === 'previewing' ? 'ready' : session.status),
        updated_at: active ? timestamp : session.updated_at,
      }
    }),
  }
}

function isTerminalPreviewSession(session) {
  return isTerminalPreviewStatus(session?.status)
}

function isTerminalPreviewStatus(status) {
  return ['cancelled', 'completed', 'deleted', 'failed', 'invalidated', 'timed_out', 'timeout'].includes(status)
}

function requiresFreshPreviewSession(session) {
  return isTerminalPreviewSession(session)
}

export function completeVisualizationSession(state, sessionId, options = {}) {
  return setVisualizationSessionStatus(state, sessionId, 'completed', options)
}

export function failVisualizationSession(state, sessionId, options = {}) {
  return setVisualizationSessionStatus(state, sessionId, 'failed', options)
}

export function invalidateVisualizationSession(state, sessionId, options = {}) {
  const timestamp = timestampFrom(options.now)
  return {
    ...state,
    active_visualization_session_id: state.active_visualization_session_id === sessionId ? null : state.active_visualization_session_id ?? null,
    updated_at: timestamp,
    visualization_sessions: (state.visualization_sessions ?? []).map((session) => {
      if (session.visualization_session_id !== sessionId) return session
      return {
        ...cloneValue(session),
        active: false,
        invalidated_at: timestamp,
        runtime_warning: options.runtime_warning ?? options.runtimeWarning ?? session.runtime_warning ?? null,
        status: 'invalidated',
        updated_at: timestamp,
      }
    }),
  }
}

export function retireVisualizationSessionsForDeletedNodes(state, nodeIds, options = {}) {
  const removedNodeIds = new Set((Array.isArray(nodeIds) ? nodeIds : [nodeIds])
    .filter((nodeId) => typeof nodeId === 'string' && nodeId))
  if (!removedNodeIds.size) return cloneValue(state)

  const timestamp = timestampFrom(options.now)
  const activeSessionId = state.active_visualization_session_id ?? null
  const visualizationSessions = (state.visualization_sessions ?? []).map((session) => {
    if (!removedNodeIds.has(session.virtual_node_id)) return cloneValue(session)
    const cloned = cloneValue(session)
    const completed = String(cloned.status ?? '').toLowerCase() === 'completed'
    return {
      ...cloned,
      active: false,
      deleted_at: cloned.deleted_at ?? timestamp,
      status: completed ? cloned.status : 'deleted',
      updated_at: timestamp,
    }
  })

  const activeGeometryArtifactRefs = Object.fromEntries(
    Object.entries(state.active_geometry_artifact_refs ?? {})
      .filter(([nodeId]) => !removedNodeIds.has(nodeId)),
  )
  const activeSessionWasRemoved = visualizationSessions.some((session) => (
    session.visualization_session_id === activeSessionId
      && removedNodeIds.has(session.virtual_node_id)
  ))

  return {
    ...state,
    active_geometry_artifact_refs: activeGeometryArtifactRefs,
    active_visualization_session_id: activeSessionWasRemoved ? null : activeSessionId,
    updated_at: timestamp,
    visualization_sessions: visualizationSessions,
  }
}

export function visualizationSessionDiagnostics(session) {
  if (!session) return ''
  const summary = session.payload_summary ?? {}
  const parts = [
    session.node_display_label,
    session.virtual_node_id,
    session.node_result_version_id,
    `points=${summary.point_count ?? 0}`,
  ].filter(Boolean)
  if (summary.radial_depth != null) parts.push(`radialDepth=${summary.radial_depth}`)
  return parts.join(' / ')
}

export function summarizeUnityPayload(payload = {}) {
  const points = Array.isArray(payload.points) ? payload.points : []
  const errors = points
    .map((point) => Number(point.error))
    .filter(Number.isFinite)
  const absErrors = errors.map(Math.abs)
  return removeUndefined({
    error_max: errors.length ? Math.max(...errors) : null,
    error_min: errors.length ? Math.min(...errors) : null,
    max_abs_error: absErrors.length ? Math.max(...absErrors) : null,
    point_count: points.length,
    radial_depth: numberOrNull(payload.process?.radialDepth ?? payload.process?.radial_depth),
    toolpath_segment_count: Array.isArray(payload.toolpath?.segments) ? payload.toolpath.segments.length : null,
  })
}

function setVisualizationSessionStatus(state, sessionId, status, options = {}) {
  const timestamp = timestampFrom(options.now)
  const target = (state.visualization_sessions ?? [])
    .find((session) => session.visualization_session_id === sessionId)
  const targetIsTerminal = isTerminalPreviewSession(target)
  const nextStatusIsTerminal = isTerminalPreviewStatus(status)
  return {
    ...state,
    active_visualization_session_id: (targetIsTerminal || nextStatusIsTerminal) && state.active_visualization_session_id === sessionId
      ? null
      : state.active_visualization_session_id ?? null,
    updated_at: timestamp,
    visualization_sessions: (state.visualization_sessions ?? []).map((session) => {
      if (session.visualization_session_id !== sessionId) return session
      if (isTerminalPreviewSession(session)) {
        return {
          ...cloneValue(session),
          active: false,
        }
      }
      return {
        ...cloneValue(session),
        active: nextStatusIsTerminal ? false : session.active,
        error: options.error ?? session.error ?? null,
        status,
        updated_at: timestamp,
      }
    }),
  }
}

function numberOrNull(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function removeUndefined(value) {
  if (Array.isArray(value)) return value.map(removeUndefined)
  if (!value || typeof value !== 'object') return value
  return Object.entries(value).reduce((next, [key, item]) => {
    if (item !== undefined && item !== null) next[key] = removeUndefined(item)
    return next
  }, {})
}

function timestampFrom(now) {
  if (typeof now === 'function') return now()
  return new Date().toISOString()
}

function createVisualizationSessionId() {
  return `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function cloneValue(value) {
  if (value == null) return value
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value))
}
