import { resolveGeometryArtifactForVirtualNode } from '../runtime/workflowGeometryArtifacts.js'

export const UNITY_OPERATOR_STEP_IDS = Object.freeze([
  'process-solution',
  'input-entity',
  'scene-input',
  'machining',
  'tridexel-archive',
])

function finiteNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function nodeLabel(node) {
  const label = typeof node?.label === 'string' ? node.label.trim() : ''
  return label || node?.id || null
}

function latestSession(workflowState, nodeId) {
  return (workflowState?.visualization_sessions ?? [])
    .filter((candidate) => candidate?.virtual_node_id === nodeId)
    .at(-1) ?? null
}

function latestPrediction(workflowState, node) {
  const record = workflowState?.node_results?.[node.id] ?? null
  const result = record?.result ?? record ?? null
  const version = (workflowState?.node_result_versions ?? [])
    .filter((candidate) => candidate?.node_id === node.id)
    .at(-1) ?? null
  const points = result?.wallErrorPoints
    ?? result?.wall_error_points
    ?? result?.points
    ?? node?.data?.wallErrorPoints
    ?? []
  return {
    points: Array.isArray(points) ? points : [],
    record,
    result,
    version,
    versionId: result?.node_result_version_id
      ?? version?.node_result_version_id
      ?? null,
  }
}

function designSurfaceLegend(points) {
  const errors = points
    .map((point) => finiteNumber(point?.design_surface_error ?? point?.designSurfaceError))
    .filter((value) => value != null)
  return {
    maxMm: errors.length ? Math.max(...errors) : null,
    minMm: errors.length ? Math.min(...errors) : null,
    pointCount: points.length,
    semantic: 'design-surface-error',
    unit: 'mm',
  }
}

function outputArtifact(workflowState, sessionId) {
  if (!sessionId) return null
  return (workflowState?.geometry_artifacts ?? [])
    .filter((artifact) => artifact?.artifact_type === 'tridexel_image'
      && artifact?.source_visualization_session_id === sessionId
      && artifact?.data_base64)
    .at(-1) ?? null
}

function resultEvidenceState(prediction, session) {
  const status = String(prediction?.record?.status ?? prediction?.result?.status ?? '').toLowerCase()
  const stale = prediction?.result?.stale === true || prediction?.version?.stale === true
  if (['error', 'failed', 'failure'].includes(status)) return 'failed'
  if (stale) return 'stale'
  if (status === 'succeeded' || prediction?.points?.length > 0) return 'result-available'
  if (prediction?.versionId || session?.node_result_version_id) return 'result-recorded'
  return 'blocked'
}

function preparedScene(workflowState, nodes, selectedNode, preparedSessionId, selectedSessionId) {
  const session = preparedSessionId
    ? (workflowState?.visualization_sessions ?? [])
      .find((candidate) => candidate?.visualization_session_id === preparedSessionId) ?? null
    : null
  const ownerNode = session?.virtual_node_id
    ? nodes.find((candidate) => candidate?.id === session.virtual_node_id) ?? null
    : null
  return {
    isCurrent: Boolean(session && session.visualization_session_id === selectedSessionId),
    isSelectedVm: Boolean(session && session.virtual_node_id === selectedNode.id),
    ownerLabel: session ? (session.node_display_label ?? nodeLabel(ownerNode)) : null,
    ownerNodeId: session?.virtual_node_id ?? null,
    sessionId: session?.visualization_session_id ?? null,
  }
}

function thicknessSummary(node, prediction, session) {
  const resultSemantics = prediction?.result?.thickness_semantics
    ?? prediction?.result?.thicknessSemantics
    ?? node?.data?.thicknessSemantics
    ?? session?.scene_payload?.thickness_semantics
    ?? session?.scene_payload?.thicknessSemantics
    ?? {}
  const process = node?.params?.process ?? {}
  return {
    designSurfaceMm: finiteNumber(
      resultSemantics.design_surface_thickness
      ?? resultSemantics.designSurfaceThickness
      ?? process.design_surface_thickness
      ?? node?.params?.design_surface_thickness
      ?? session?.unity_payload?.workpiece?.thickness,
    ),
    executionSurfaceMm: finiteNumber(
      resultSemantics.execution_surface_thickness
      ?? resultSemantics.executionSurfaceThickness,
    ),
  }
}

function previewStatusTargetsSelectedVm(previewRuntimeStatus, selectedNode, session) {
  const nodeIds = [previewRuntimeStatus?.node_id, previewRuntimeStatus?.virtual_node_id]
    .filter((value) => typeof value === 'string' && value)
  const sessionIds = [previewRuntimeStatus?.current_session_id, previewRuntimeStatus?.visualization_session_id]
    .filter((value) => typeof value === 'string' && value)
  const selectedNodeId = selectedNode?.id ?? null
  const selectedSessionId = session?.visualization_session_id ?? null

  if (nodeIds.length === 0 && sessionIds.length === 0) return false
  if (nodeIds.some((id) => id !== selectedNodeId) || sessionIds.some((id) => id !== selectedSessionId)) return false
  return nodeIds.includes(selectedNodeId) || sessionIds.includes(selectedSessionId)
}

function sessionRuntimeOperation(session) {
  const status = String(session?.status ?? '').toLowerCase()
  if (status === 'invalidated') return 'invalidated'
  if (status === 'timeout' || status === 'timed_out') return 'timeout'
  if (['error', 'failed', 'failure'].includes(status)) return 'failed'
  if (status === 'previewing') return 'awaiting-completed-callback'
  if (status === 'completed') return 'completed-callback-received'
  if (session?.runtime_warning) return 'warning'
  return 'session-recorded-unconfirmed'
}

function runtimeEvidence(previewRuntimeStatus, session, selectedNode, virtualPreviewInFlight) {
  const status = String(previewRuntimeStatus?.status ?? '').toLowerCase()
  const targetsSelectedVm = previewStatusTargetsSelectedVm(previewRuntimeStatus, selectedNode, session)
  const runtimeWarning = previewRuntimeStatus?.last_runtime_warning ?? null
  const globalStatus = ['runtime_unstable', 'reloading'].includes(status)
  const globalWarning = globalStatus
    ? { status, warning: runtimeWarning }
    : null

  if (targetsSelectedVm) {
    if (status === 'invalidated') {
      return { globalWarning, idleEvidence: 'unity-idle-unconfirmed', operation: 'invalidated', warning: runtimeWarning }
    }
    if (status === 'timeout' || status === 'timed_out') {
      return { globalWarning, idleEvidence: 'unity-idle-unconfirmed', operation: 'timeout', warning: runtimeWarning }
    }
    if (['error', 'failed', 'failure'].includes(status)) {
      return { globalWarning, idleEvidence: 'unity-idle-unconfirmed', operation: 'failed', warning: runtimeWarning }
    }
    if (status === 'warning' || runtimeWarning) {
      return { globalWarning, idleEvidence: 'unity-idle-unconfirmed', operation: 'warning', warning: runtimeWarning }
    }
    if (virtualPreviewInFlight || status === 'busy') {
      return { globalWarning, idleEvidence: 'unity-idle-unconfirmed', operation: 'awaiting-completed-callback', warning: null }
    }
  }

  return {
    globalWarning,
    idleEvidence: 'unity-idle-unconfirmed',
    operation: sessionRuntimeOperation(session),
    warning: session?.runtime_warning ?? null,
  }
}

function technicalPreviewShortcutEvidence(technicalPreviewShortcut, selectedNode, session) {
  const empty = {
    appliesToSelectedVm: false,
    evidence: null,
    reason: null,
    stage: null,
    terminalState: null,
  }
  if (!technicalPreviewShortcut || technicalPreviewShortcut.nodeId !== selectedNode?.id) return empty
  const selectedSessionId = session?.visualization_session_id ?? null
  if (technicalPreviewShortcut.sessionId && selectedSessionId && technicalPreviewShortcut.sessionId !== selectedSessionId) {
    return empty
  }
  return {
    appliesToSelectedVm: true,
    evidence: technicalPreviewShortcut.evidence ?? null,
    reason: technicalPreviewShortcut.reason ?? null,
    stage: technicalPreviewShortcut.stage ?? null,
    terminalState: technicalPreviewShortcut.terminalState ?? null,
  }
}

function step(id, state, evidence = {}) {
  return { evidence, id, state }
}

function unavailableView() {
  return {
    available: false,
    hud: {
      inputArtifact: { id: null, sourceMode: null, state: 'not-available' },
      outputArtifact: { id: null, state: 'not-available' },
      preparedScene: { isCurrent: false, isSelectedVm: false, ownerLabel: null, ownerNodeId: null, sessionId: null },
      result: { available: false, stale: null, versionId: null },
      session: { evidence: 'not-available', id: null },
      thickness: { designSurfaceMm: null, executionSurfaceMm: null },
    },
    legend: designSurfaceLegend([]),
    runtime: { globalWarning: null, idleEvidence: 'unity-idle-unconfirmed', operation: 'not-available', warning: null },
    selectedVm: null,
    shortcut: {
      appliesToSelectedVm: false,
      evidence: null,
      reason: null,
      stage: null,
      terminalState: null,
    },
    steps: UNITY_OPERATOR_STEP_IDS.map((id) => step(id, 'not-available')),
  }
}

/**
 * Projects existing workflow, artifact, and preview evidence into the Unity
 * operator dock. It never writes WorkflowState, changes bridge commands, or
 * turns command/completed evidence into an idle/stable conclusion.
 */
export function createUnityOperatorView({
  nodes = [],
  pendingGeometryCaptureSessionId = null,
  preparedVirtualSceneSessionId = null,
  previewRuntimeStatus = {},
  selectedNode = null,
  technicalPreviewShortcut = null,
  virtualPreviewInFlight = false,
  workflowState = {},
} = {}) {
  if (selectedNode?.type !== 'virtual' || !selectedNode.id) return unavailableView()

  const prediction = latestPrediction(workflowState, selectedNode)
  const session = latestSession(workflowState, selectedNode.id)
  const inputResolution = resolveGeometryArtifactForVirtualNode(workflowState, selectedNode)
  const inputArtifact = inputResolution?.artifact ?? null
  const currentScene = preparedScene(
    workflowState,
    nodes,
    selectedNode,
    preparedVirtualSceneSessionId,
    session?.visualization_session_id,
  )
  const capturedArtifact = outputArtifact(workflowState, session?.visualization_session_id)
  const runtime = runtimeEvidence(previewRuntimeStatus, session, selectedNode, virtualPreviewInFlight)
  const shortcut = technicalPreviewShortcutEvidence(technicalPreviewShortcut, selectedNode, session)
  const resultState = resultEvidenceState(prediction, session)
  const resultVersionId = prediction.versionId ?? session?.node_result_version_id ?? null
  const resultAvailable = resultState === 'result-available'
  const capturedArtifactIsStale = capturedArtifact?.stale === true
  const runtimeTargetsSelectedVm = previewStatusTargetsSelectedVm(previewRuntimeStatus, selectedNode, session)
  const sceneState = runtime.operation === 'invalidated'
    ? 'invalidated'
    : currentScene.sessionId
      ? (currentScene.isCurrent
        ? 'frontend-state-updated'
        : (currentScene.isSelectedVm ? 'prepared-for-other-session' : 'prepared-for-other-vm'))
      : runtimeTargetsSelectedVm && previewRuntimeStatus?.status === 'scene_input_unconfirmed'
        ? 'command-sent-unconfirmed'
      : 'not-prepared'
  const machiningState = runtime.operation === 'completed-callback-received'
    ? 'completed-callback-received'
    : ['awaiting-completed-callback', 'failed', 'invalidated', 'timeout', 'warning'].includes(runtime.operation)
      ? runtime.operation
      : currentScene.isCurrent
        ? 'not-started'
        : 'blocked'
  const archiveState = capturedArtifact
    ? (capturedArtifactIsStale ? 'stale' : 'artifact-captured')
    : pendingGeometryCaptureSessionId && pendingGeometryCaptureSessionId === session?.visualization_session_id
      ? 'awaiting-artifact-capture'
      : 'not-available'
  return {
    available: true,
    hud: {
      inputArtifact: {
        id: inputArtifact?.artifact_id ?? inputResolution?.geometry_artifact_id ?? null,
        sourceMode: inputResolution?.source_mode ?? null,
        state: inputResolution?.ok ? (inputArtifact ? 'artifact-available' : 'parametric-input') : 'blocked',
      },
      outputArtifact: {
        id: capturedArtifact?.artifact_id ?? null,
        state: capturedArtifact ? (capturedArtifactIsStale ? 'stale' : 'artifact-captured') : 'not-available',
      },
      preparedScene: currentScene,
      result: {
        available: resultAvailable,
        stale: prediction.result?.stale ?? prediction.version?.stale ?? null,
        staleReason: prediction.result?.stale_reason ?? prediction.version?.stale_reason ?? null,
        state: resultState,
        versionId: resultVersionId,
      },
      session: {
        evidence: runtime.operation,
        id: session?.visualization_session_id ?? null,
      },
      thickness: thicknessSummary(selectedNode, prediction, session),
    },
    legend: designSurfaceLegend(prediction.points),
    runtime,
    selectedVm: {
      id: selectedNode.id,
      label: nodeLabel(selectedNode),
    },
    shortcut,
    steps: [
      step('process-solution', resultState, {
        resultVersionId,
        stale: prediction.result?.stale ?? prediction.version?.stale ?? null,
      }),
      step('input-entity', inputResolution?.ok ? (inputArtifact ? 'artifact-available' : 'parametric-input') : 'blocked', {
        artifactId: inputArtifact?.artifact_id ?? inputResolution?.geometry_artifact_id ?? null,
        sourceMode: inputResolution?.source_mode ?? null,
        upstreamNodeId: inputResolution?.upstream_virtual_node_id ?? null,
      }),
      step('scene-input', sceneState, {
        ownerNodeId: currentScene.ownerNodeId,
        sessionId: currentScene.sessionId,
      }),
      step('machining', machiningState, {
        sessionId: session?.visualization_session_id ?? null,
      }),
      step('tridexel-archive', archiveState, {
        artifactId: capturedArtifact?.artifact_id ?? null,
        sessionId: session?.visualization_session_id ?? null,
      }),
    ],
  }
}
