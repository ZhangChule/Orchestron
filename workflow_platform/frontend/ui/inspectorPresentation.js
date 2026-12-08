import { virtualNodeRuntimeParameterView } from '../runtime/workflowParameterBase.js'

function text(value, fallback = '--') {
  if (value == null || value === '') return fallback
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value)
}

function tab(id) {
  return { id, labelKey: `inspector.tab.${id}` }
}

function section(id, items) {
  return { id, items, titleKey: `inspector.tab.${id}` }
}

function item(key, value) {
  return { key, value: text(value) }
}

function nodeName(node) {
  const label = typeof node?.label === 'string' ? node.label.trim() : ''
  return label || node?.manifest?.name || node?.processKind || node?.id
}

function canonicalKind(node) {
  if (node?.type === 'logic') return 'logic'
  if (node?.type === 'virtual') return 'virtual'
  return 'process'
}

function latestNodeResult(workflowState, nodeId) {
  const nodeResult = workflowState?.node_results?.[nodeId]
  const versions = (workflowState?.node_result_versions ?? []).filter((candidate) => candidate?.node_id === nodeId)
  return {
    record: nodeResult ?? null,
    version: versions.at(-1) ?? null,
  }
}

function latestSession(workflowState, nodeId) {
  return (workflowState?.visualization_sessions ?? [])
    .filter((session) => session?.virtual_node_id === nodeId)
    .at(-1) ?? null
}

function sourceReference(source = {}) {
  if (source?.mode === 'upstream_node') return source.upstream_virtual_node_id
  if (source?.mode === 'file') return source.file_name ?? source.geometry_artifact_id
  return source?.preset ?? source?.geometry_artifact_id
}

function pointCount(node, prediction) {
  const points = node?.data?.wallErrorPoints ?? prediction?.wallErrorPoints ?? prediction?.points
  if (Array.isArray(points)) return points.length
  return node?.data?.summary?.point_count ?? prediction?.point_count
}

function predictionValue(result) {
  return result?.record?.result ?? result?.record ?? {}
}

function sessionEvidenceStatus(status) {
  const value = typeof status === 'string' ? status.trim().toLowerCase() : ''
  if (!value) return null
  if (value === 'ready') return 'session-evidence-unconfirmed'
  if (value === 'completed') return 'session-evidence-completed'
  if (value === 'invalidated') return 'session-evidence-invalidated'
  if (['error', 'failed', 'runtime_unstable'].includes(value)) return 'session-evidence-failed'
  return 'session-evidence-recorded'
}

function processGroupMembers(workflowState, groupId) {
  const workflowNodes = workflowState?.workflowNodes ?? workflowState?.workflow_graph?.nodes ?? []
  if (!Array.isArray(workflowNodes) || !groupId) return {}
  return workflowNodes.reduce((members, node) => {
    if (node?.groupId === groupId) members[node.type] = node
    return members
  }, {})
}

function processPresentation(node, workflowState) {
  const result = latestNodeResult(workflowState, node.id)
  const members = processGroupMembers(workflowState, node.groupId)
  const input = members.processInput
  const output = members.processOutput
  const tabs = ['overview', 'input', 'process', 'output'].map(tab)
  return {
    actions: [],
    sections: [
      section('overview', [
        item('nodeName', nodeName(node)),
        item('nodeId', node.id),
        item('groupId', node.groupId),
        item('processKind', node.processKind),
        item('workflowStatus', workflowState?.status),
      ]),
      section('input', [
        item('inputNodeId', input?.id),
        item('inputLabel', input?.label),
        item('inputArtifactRole', input?.data?.artifact_role ?? input?.data?.type),
      ]),
      section('process', [
        item('processKind', node.processKind),
        item('method', node.params?.method),
        item('modelVersion', node.params?.model_version),
      ]),
      section('output', [
        item('outputNodeId', output?.id),
        item('outputLabel', output?.label),
        item('outputArtifactRole', output?.data?.artifact_role ?? output?.data?.type),
        item('latestResultVersion', result.version?.node_result_version_id),
        item('resultStatus', result.record?.status),
      ]),
    ],
    tabs,
  }
}

function virtualPresentation(node, workflowState) {
  const result = latestNodeResult(workflowState, node.id)
  const session = latestSession(workflowState, node.id)
  const params = node.params ?? {}
  const process = params.process ?? {}
  const tool = params.tool ?? {}
  const source = params.workpiece_source ?? {}
  const runtimeView = virtualNodeRuntimeParameterView(node, workflowState)
  const prediction = predictionValue(result)
  const summary = node.data?.summary ?? prediction.summary ?? {}
  const sourcePatchIds = runtimeView?.source_patch_ids ?? []
  const tabs = ['overview', 'parameters', 'prediction-result', 'unity-session'].map(tab)
  return {
    actions: [{ availability: 'openable', enabled: true, type: 'open-result-analysis' }],
    sections: [
      section('overview', [
        item('nodeName', nodeName(node)),
        item('nodeId', node.id),
        item('workflowStatus', workflowState?.status),
        item('latestResultVersion', result.version?.node_result_version_id),
        item('modelVersion', params.model_version),
        item('resultStatus', result.record?.status),
      ]),
      section('parameters', [
        item('workpieceSource', source.mode),
        item('workpieceReference', sourceReference(source)),
        item('material', params.material?.name ?? params.material),
        item('toolId', tool.id ?? tool.name),
        item('toolDiameter', tool.diameter ?? tool.diameter_mm),
        item('spindleSpeed', process.spindle_speed),
        item('feedRate', process.feed_rate),
        item('axialDepth', process.axial_depth),
        item('designRadialDepth', runtimeView?.design_parameters?.radial_depth ?? process.radial_depth),
        item('executionRadialDepth', runtimeView?.execution_parameters?.radial_depth),
        item('runtimeBaseVersion', runtimeView?.base_version_id),
        item('sourcePatchIds', sourcePatchIds.length ? sourcePatchIds.join(', ') : null),
        item('stiffnessFile', params.stiffness_file_name),
        item('toolpathSegmentCount', params.toolpath?.segments?.length),
      ]),
      section('prediction-result', [
        item('availability', 'read-only-current-vm-result-analysis'),
        item('resultStatus', result.record?.status),
        item('latestResultVersion', result.version?.node_result_version_id),
        item('resultCreatedAt', prediction.result_created_at ?? result.version?.result_created_at),
        item('resultStale', prediction.stale ?? result.version?.stale),
        item('pointCount', pointCount(node, prediction)),
        item('averageAbsDesignSurfaceError', summary.average_abs_design_surface_error),
      ]),
      section('unity-session', [
        item('sessionId', session?.visualization_session_id),
        item('sessionStatus', sessionEvidenceStatus(session?.status)),
        item('geometryArtifactId', session?.geometry_artifact_id),
        item('sessionResultVersion', session?.node_result_version_id),
        item('sessionParameterBaseVersion', session?.parameter_base_version_id),
        item('sessionCreatedAt', session?.created_at),
        item('sessionSource', session?.created_by),
        item('sessionWarning', session?.runtime_warning),
      ]),
    ],
    tabs,
  }
}

function logicPresentation(node, workflowState) {
  const tabs = ['overview', 'condition', 'io'].map(tab)
  return {
    actions: [],
    sections: [
      section('overview', [
        item('nodeName', nodeName(node)),
        item('nodeId', node.id),
        item('logicKind', node.logicKind),
        item('workflowStatus', workflowState?.status),
      ]),
      section('condition', [
        item('condition', node.data?.condition),
        item('metricPath', node.params?.metricPath),
        item('operator', node.params?.operator),
        item('threshold', node.params?.threshold),
      ]),
      section('io', [
        item('runtimeModel', 'logic-io-retained'),
      ]),
    ],
    tabs,
  }
}

/**
 * Projects the selected runtime node into a read-only Inspector model. It
 * neither switches Bottom Panel tabs nor changes workflow state.
 */
export function createInspectorPresentation({ canonicalNode = null, workflowState = {}, activeInspectorTab = null } = {}) {
  if (!canonicalNode?.id) {
    return {
      action: null,
      actions: [],
      activeTab: null,
      sections: [],
      tabs: [],
      target: null,
    }
  }

  const kind = canonicalKind(canonicalNode)
  const model = kind === 'logic'
    ? logicPresentation(canonicalNode, workflowState)
    : kind === 'virtual'
      ? virtualPresentation(canonicalNode, workflowState)
      : processPresentation(canonicalNode, workflowState)
  const activeTab = model.tabs.some((candidate) => candidate.id === activeInspectorTab)
    ? activeInspectorTab
    : 'overview'

  return {
    action: {
      preserveBottomPanelTab: true,
      targetId: canonicalNode.id,
      type: 'inspect-node',
    },
    actions: model.actions,
    activeTab,
    sections: model.sections,
    tabs: model.tabs,
    target: {
      id: canonicalNode.id,
      kind,
      label: text(canonicalNode.label ?? canonicalNode.manifest?.name ?? canonicalNode.id),
    },
  }
}
