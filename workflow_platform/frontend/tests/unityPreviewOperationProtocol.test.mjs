import assert from 'node:assert/strict'
import test from 'node:test'

import {
  UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
  applyPreviewOperationContext,
  createPreviewOperation,
  isMatchingPreviewOperationEvent,
  resolvePreviewBridgeMode,
  resolveSceneInputReadiness,
} from '../runtime/unityPreviewOperationProtocol.js'

test('missing Unity preview bridge capability remains legacy and cannot imply scene readiness', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-legacy',
    runtimeInstanceId: 'runtime-1',
    visualizationSessionId: 'vis-1',
  })

  assert.equal(resolvePreviewBridgeMode(null), 'legacy')
  assert.deepEqual(
    resolveSceneInputReadiness({
      bridgeMode: 'legacy',
      detail: {
        operation_id: operation.operation_id,
        phase: 'scene_input_ready',
        protocol_version: UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
        runtime_instance_id: operation.runtime_instance_id,
        visualization_session_id: operation.visualization_session_id,
      },
      operation,
    }),
    { status: 'legacy-unconfirmed' },
  )
})

test('operation-v1 confirms SceneInputReady only when every operation identity matches', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-42',
    runtimeInstanceId: 'runtime-7',
    visualizationSessionId: 'vis-9',
  })
  const bridgeMode = resolvePreviewBridgeMode({
    capabilities: ['preview-operation-v1'],
    protocol_version: UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
  })

  assert.equal(bridgeMode, 'operation-v1')
  assert.deepEqual(
    resolveSceneInputReadiness({
      bridgeMode,
      detail: {
        operation_id: 'op-42',
        phase: 'scene_input_ready',
        protocol_version: UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
        runtime_instance_id: 'runtime-7',
        visualization_session_id: 'vis-9',
      },
      operation,
    }),
    { status: 'confirmed' },
  )
})

test('SceneInputReady from another operation remains unconfirmed and does not start a new job', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-current',
    runtimeInstanceId: 'runtime-1',
    visualizationSessionId: 'vis-current',
  })

  assert.deepEqual(
    resolveSceneInputReadiness({
      bridgeMode: 'operation-v1',
      detail: {
        operation_id: 'op-stale',
        phase: 'scene_input_ready',
        protocol_version: UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
        runtime_instance_id: 'runtime-1',
        visualization_session_id: 'vis-current',
      },
      operation,
    }),
    { status: 'unconfirmed' },
  )
})

test('operation-v1 terminal events require the same operation, session, runtime, protocol, and phase', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-complete',
    runtimeInstanceId: 'runtime-4',
    visualizationSessionId: 'vis-4',
  })
  const completed = {
    operation_id: 'op-complete',
    phase: 'machining_completed',
    protocol_version: UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
    runtime_instance_id: 'runtime-4',
    visualization_session_id: 'vis-4',
  }

  assert.equal(isMatchingPreviewOperationEvent(completed, operation, 'machining_completed'), true)
  assert.equal(isMatchingPreviewOperationEvent({ ...completed, runtime_instance_id: 'runtime-old' }, operation, 'machining_completed'), false)
  assert.equal(isMatchingPreviewOperationEvent({ ...completed, phase: 'scene_input_ready' }, operation, 'machining_completed'), false)
})

test('operation context augments v1 payloads without changing legacy payloads', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-payload',
    runtimeInstanceId: 'runtime-2',
    visualizationSessionId: 'vis-payload',
  })
  const legacyPayload = { points: [] }

  assert.equal(applyPreviewOperationContext(legacyPayload, null), legacyPayload)
  assert.deepEqual(applyPreviewOperationContext(legacyPayload, operation), {
    operation_id: 'op-payload',
    points: [],
    protocol_version: UNITY_PREVIEW_OPERATION_PROTOCOL_VERSION,
    runtime_instance_id: 'runtime-2',
    visualization_session_id: 'vis-payload',
  })
})
