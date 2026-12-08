import assert from 'node:assert/strict'
import test from 'node:test'

import {
  UNITY_PREVIEW_SCHEMA_VERSION,
  appendPreviewOperationToMachiningJobPayload,
  buildUnityMachiningJobPayload,
  buildUnitySceneInputPayload,
} from '../runtime/unityPreviewAdapter.js'
import { createPreviewOperation } from '../runtime/unityPreviewOperationProtocol.js'

test('buildUnityMachiningJobPayload creates a StartMachiningJob payload with toolpath and metadata', () => {
  const payload = buildUnityMachiningJobPayload({
    points: [
      { id: 'K1_J1_I1', x: 12, y: 40, z: 60, stiffness: 266.9, error: 0.012 },
    ],
    request: {
      process: {
        axial_depth: 10,
        cutting_mode: 'down_milling',
        feed_rate: 64,
        radial_depth: 1,
        spindle_speed: 5000,
      },
      workpiece: {
        base_height: 15,
        base_width: 120,
        height: 55,
        length: 120,
        thickness: 6,
      },
    },
    sourceNodeId: 'virtual-1',
  })

  assert.equal(payload.payload_schema_version, UNITY_PREVIEW_SCHEMA_VERSION)
  assert.equal(payload.preview_level, 'operation')
  assert.equal(payload.source_node_id, 'virtual-1')
  assert.equal(payload.process.radialDepth, 1)
  assert.equal(payload.toolpath.coordinateSpace, 'workpieceLocalMm')
  assert.ok(payload.toolpath.segments.some((segment) => segment.mode === 'cut'))
  assert.deepEqual(payload.points[0], {
    error: 0.012,
    id: 'K1_J1_I1',
    stiffness: 266.9,
    x: 39,
    y: 60,
    z: -12,
  })
})

test('buildUnityMachiningJobPayload keeps backend x on the validated Unity z sign convention', () => {
  const payload = buildUnityMachiningJobPayload({
    points: [
      { id: 'K1_J1_I1', x: 0, y: 3, z: 55, stiffness: 352.1, error: 0.083 },
      { id: 'K13_J4_I1', x: 120, y: 3, z: 15, stiffness: 442.1, error: 0.066 },
    ],
    request: {
      process: {
        axial_depth: 10,
        cutting_mode: 'down_milling',
        feed_rate: 48,
        radial_depth: 1,
        spindle_speed: 7200,
      },
      workpiece: {
        base_height: 15,
        base_width: 120,
        height: 55,
        length: 120,
        thickness: 6,
      },
    },
    toolpath: {
      coordinateSpace: 'workpieceLocalMm',
      start: { x: 0, y: 50, z: -8 },
      segments: [{ mode: 'cut', to: { x: -54, y: 30, z: 128 } }],
    },
  })

  assert.equal(Math.abs(payload.points[0].z), 0)
  assert.equal(payload.points[1].z, -120)
  assert.ok(payload.points.every((point) => point.z <= 0 && point.z >= -128))
})

test('buildUnityMachiningJobPayload preserves a supplied operation-level toolpath', () => {
  const customToolpath = {
    coordinateSpace: 'workpieceLocalMm',
    segments: [{ mode: 'cut', spindleRpm: 3000, speedMmPerSec: 15, to: { x: 1, y: 2, z: 3 } }],
    start: { x: 0, y: 0, z: 0 },
  }
  const payload = buildUnityMachiningJobPayload({
    points: [],
    request: {
      process: {
        axial_depth: 8,
        cutting_mode: 'up_milling',
        feed_rate: 40,
        radial_depth: 0.8,
        spindle_speed: 6000,
      },
      workpiece: {
        base_height: 16,
        base_width: 64,
        height: 56,
        length: 120,
        thickness: 3,
      },
    },
    toolpath: customToolpath,
  })

  assert.deepEqual(payload.toolpath, customToolpath)
})

test('buildUnityMachiningJobPayload prefers geometry artifact metadata for workpiece dimensions', () => {
  const payload = buildUnityMachiningJobPayload({
    geometry_metadata: {
      coordinate_space: 'workpieceLocalMm',
      workpiece: {
        base_height: 15,
        base_width: 120,
        height: 55,
        length: 120,
        thickness: 6,
      },
    },
    points: [],
    request: {
      process: {
        axial_depth: 8,
        cutting_mode: 'down_milling',
        feed_rate: 40,
        radial_depth: 1,
        spindle_speed: 6000,
      },
      workpiece: {
        base_height: 12,
        base_width: 64,
        height: 42,
        length: 88,
        thickness: 3,
      },
    },
  })

  assert.deepEqual(payload.workpiece, {
    baseHeight: 15,
    baseWidth: 120,
    height: 55,
    length: 120,
    thickness: 6,
  })
})

test('buildUnityMachiningJobPayload uses artifact design surface thickness for imported geometry', () => {
  const payload = buildUnityMachiningJobPayload({
    geometry_metadata: {
      coordinate_space: 'workpieceLocalMm',
      design_surface_thickness: 5,
      workpiece: {
        base_height: 15,
        base_width: 120,
        height: 55,
        length: 120,
        thickness: 6,
      },
    },
    points: [],
    request: {
      process: {
        axial_depth: 8,
        cutting_mode: 'down_milling',
        feed_rate: 40,
        radial_depth: 1,
        spindle_speed: 6000,
      },
      workpiece: {
        base_height: 12,
        base_width: 64,
        height: 42,
        length: 88,
        thickness: 3,
      },
    },
  })

  assert.deepEqual(payload.workpiece, {
    baseHeight: 15,
    baseWidth: 120,
    height: 55,
    length: 120,
    thickness: 5,
  })
})

test('buildUnityMachiningJobPayload uses per-point execution radial depth for point placement', () => {
  const payload = buildUnityMachiningJobPayload({
    points: [
      { id: 'K1_J1_I1', x: 0, y: 40, z: 60, stiffness: 300, error: 0.02, execution_radial_depth: 0.25 },
      { id: 'K2_J1_I1', x: 10, y: 40, z: 60, stiffness: 320, error: 0.03, execution_radial_depth: 0.75 },
    ],
    request: {
      process: {
        axial_depth: 8,
        cutting_mode: 'down_milling',
        feed_rate: 40,
        radial_depth: 0.5,
        spindle_speed: 6000,
      },
      workpiece: {
        base_height: 15,
        base_width: 120,
        height: 55,
        length: 120,
        thickness: 6,
      },
    },
  })

  assert.equal(payload.points[0].x, 39.75)
  assert.equal(payload.points[1].x, 39.25)
})

test('buildUnityMachiningJobPayload adds operation identity only for the v2 preview path', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-v2',
    runtimeInstanceId: 'runtime-v2',
    visualizationSessionId: 'vis-v2',
  })
  const legacyPayload = buildUnityMachiningJobPayload({ points: [], request: {} })
  const v2Payload = buildUnityMachiningJobPayload({
    points: [],
    previewOperation: operation,
    request: {},
  })

  assert.equal(legacyPayload.operation_id, undefined)
  assert.equal(legacyPayload.runtime_instance_id, undefined)
  assert.equal(legacyPayload.visualization_session_id, undefined)
  assert.equal(v2Payload.operation_id, 'op-v2')
  assert.equal(v2Payload.protocol_version, 'unity-preview-operation.v1')
  assert.equal(v2Payload.runtime_instance_id, 'runtime-v2')
  assert.equal(v2Payload.visualization_session_id, 'vis-v2')
})

test('appendPreviewOperationToMachiningJobPayload preserves an already transformed job payload', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-existing-job',
    runtimeInstanceId: 'runtime-existing-job',
    visualizationSessionId: 'vis-existing-job',
  })
  const job = {
    points: [{ x: 39, y: 60, z: -12 }],
    process: { radialDepth: 1 },
  }

  const payload = appendPreviewOperationToMachiningJobPayload(job, operation)

  assert.deepEqual(payload.points, job.points)
  assert.notEqual(payload, job)
  assert.equal(payload.operation_id, 'op-existing-job')
})

test('buildUnitySceneInputPayload carries either the upstream TriDexel artifact or parametric scene under one operation', () => {
  const operation = createPreviewOperation({
    createOperationId: () => 'op-scene',
    runtimeInstanceId: 'runtime-scene',
    visualizationSessionId: 'vis-scene',
  })
  const artifactPayload = buildUnitySceneInputPayload({
    geometryArtifact: { artifact_id: 'geo-1', data_base64: 'tri-dexel-data' },
    nodeResultVersionId: 'result-1',
    operation,
  })
  const parametricPayload = buildUnitySceneInputPayload({
    nodeResultVersionId: 'result-2',
    operation,
    scenePayload: { workpiece: { thickness: 6 } },
  })

  assert.deepEqual(artifactPayload.input, {
    mode: 'tridexel',
    scene: null,
    triDexelImageBase64: 'tri-dexel-data',
  })
  assert.equal(artifactPayload.geometry_artifact_id, 'geo-1')
  assert.equal(artifactPayload.operation_id, 'op-scene')
  assert.deepEqual(parametricPayload.input, {
    mode: 'parametric',
    scene: { workpiece: { thickness: 6 } },
    triDexelImageBase64: null,
  })
})
