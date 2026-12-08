export const UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION = 'unity-preview-operation.v1'

const OPERATION_V1_CAPABILITY = 'preview-operation-v1'

export function createPreviewOperation({
  createOperationId = defaultOperationId,
  runtimeInstanceId,
  visualizationSessionId,
} = {}) {
  const runtimeInstance = requiredIdentifier(runtimeInstanceId, 'runtimeInstanceId')
  const visualizationSession = requiredIdentifier(visualizationSessionId, 'visualizationSessionId')
  const operationId = requiredIdentifier(createOperationId(), 'operationId')

  return Object.freeze({
    operation_id: operationId,
    protocol_version: UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
    runtime_instance_id: runtimeInstance,
    visualization_session_id: visualizationSession,
  })
}

export function resolvePreviewBridgeMode(manifest) {
  const capabilities = Array.isArray(manifest?.capabilities) ? manifest.capabilities : []
  if (
    manifest?.protocol_version === UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION
    && capabilities.includes(OPERATION_V1_CAPABILITY)
  ) {
    return 'operation-v1'
  }
  return 'legacy'
}

export function resolveSceneInputReadiness({ bridgeMode, detail, operation } = {}) {
  if (bridgeMode !== 'operation-v1') return { status: 'legacy-unconfirmed' }
  if (!isMatchingPreviewOperationEvent(detail, operation, 'scene_input_ready')) return { status: 'unconfirmed' }
  return { status: 'confirmed' }
}

export function isMatchingPreviewOperationEvent(detail, operation, phase = null) {
  if (!detail || !operation) return false
  return detail.protocol_version === UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION
    && (phase == null || detail.phase === phase)
    && detail.operation_id === operation.operation_id
    && detail.runtime_instance_id === operation.runtime_instance_id
    && detail.visualization_session_id === operation.visualization_session_id
}

export function applyPreviewOperationContext(payload, operation) {
  if (!operation) return payload
  return {
    ...payload,
    operation_id: operation.operation_id,
    protocol_version: operation.protocol_version,
    runtime_instance_id: operation.runtime_instance_id,
    visualization_session_id: operation.visualization_session_id,
  }
}

function requiredIdentifier(value, label) {
  const identifier = String(value ?? '').trim()
  if (!identifier) throw new TypeError(`${label} is required for Unity preview operation correlation.`)
  return identifier
}

function defaultOperationId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `op-${crypto.randomUUID()}`
  }
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
