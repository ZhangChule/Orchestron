import assert from 'node:assert/strict'
import test from 'node:test'

import {
  VM_ERROR_RESULT_CSV_COLUMNS,
  createVmErrorResultAnalysis,
  serializeVmErrorResultCsv,
} from '../ui/vmErrorResultAnalysis.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function nodeById(fixture, nodeId) {
  return fixture.graph.nodes.find((node) => node.id === nodeId)
}

test('VM error analysis projects the current prediction table without changing its inputs', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  const originalNode = clone(vmNode)
  const originalWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.kind, 'vm-wall-error-result-analysis')
  assert.equal(analysis.availability, 'available')
  assert.deepEqual(analysis.vm, {
    id: 'vm-wall-error-1',
    label: 'VM B · wall-error prediction',
  })
  assert.deepEqual(analysis.prediction, {
    coordinateSpace: 'workpieceLocalMm',
    executionIndex: null,
    hasCurrentResult: true,
    hasPointTable: true,
    modelVersion: 'wall-error-model-fixture-v1',
    nodeResultVersionId: 'vm-wall-error-result-v2',
    parameterBaseVersionId: 'parameter-base-v2',
    resultCreatedAt: '2026-07-13T08:30:00.000Z',
    stale: false,
    staleReason: null,
  })
  assert.deepEqual(analysis.session, {
    visualizationSessionId: 'visualization-vm-wall-error-1',
  })
  assert.deepEqual(analysis.summary, {
    maxAbsDesignSurfaceErrorMm: 0.08,
    meanAbsDesignSurfaceErrorMm: 0.07,
    pointCount: 2,
    validDesignSurfaceErrorCount: 2,
  })
  assert.deepEqual(analysis.rows, [
    {
      absDesignSurfaceErrorMm: 0.08,
      computedActualThicknessMm: 5.08,
      designSurfaceErrorMm: 0.08,
      executionRadialDepthMm: 0.92,
      executionSurfaceErrorMm: 0.12,
      pointId: 'wall-point-001',
      sourceIndex: 0,
      stiffnessNPerMm: 38.4,
      xMm: 12.5,
      yMm: 8.25,
      zMm: 3.5,
    },
    {
      absDesignSurfaceErrorMm: 0.06,
      computedActualThicknessMm: 4.94,
      designSurfaceErrorMm: -0.06,
      executionRadialDepthMm: 0.92,
      executionSurfaceErrorMm: 0.1,
      pointId: 'wall-point-002',
      sourceIndex: 1,
      stiffnessNPerMm: 41.2,
      xMm: 25,
      yMm: 8.25,
      zMm: 3.5,
    },
  ])
  assert.deepEqual(vmNode, originalNode)
  assert.deepEqual(fixture.workflowState, originalWorkflowState)
})

test('VM error analysis does not treat Canvas-cached points as a current prediction result', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  const originalNode = clone(vmNode)
  delete fixture.workflowState.node_results[vmNode.id]
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'no-current-result')
  assert.deepEqual(analysis.prediction, {
    coordinateSpace: null,
    executionIndex: null,
    hasCurrentResult: false,
    hasPointTable: false,
    modelVersion: null,
    nodeResultVersionId: null,
    parameterBaseVersionId: null,
    resultCreatedAt: null,
    stale: false,
    staleReason: null,
  })
  assert.deepEqual(analysis.rows, [])
  assert.deepEqual(analysis.summary, {
    maxAbsDesignSurfaceErrorMm: null,
    meanAbsDesignSurfaceErrorMm: null,
    pointCount: 0,
    validDesignSurfaceErrorCount: 0,
  })
  assert.deepEqual(vmNode, originalNode)
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis exposes version metadata without inventing a historical point table', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  delete fixture.workflowState.node_results[vmNode.id]
  vmNode.data = { type: 'wall_error' }
  const inputWorkflowState = clone(fixture.workflowState)
  const inputNode = clone(vmNode)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'metadata-only')
  assert.deepEqual(analysis.prediction, {
    coordinateSpace: null,
    executionIndex: null,
    hasCurrentResult: false,
    hasPointTable: false,
    modelVersion: null,
    nodeResultVersionId: 'vm-wall-error-result-v2',
    parameterBaseVersionId: null,
    resultCreatedAt: null,
    stale: false,
    staleReason: null,
  })
  assert.deepEqual(analysis.rows, [])
  assert.deepEqual(vmNode, inputNode)
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis keeps a stale current prediction readable despite Unity session warnings', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  const version = fixture.workflowState.node_result_versions
    .find((candidate) => candidate.node_result_version_id === fixture.vm.latestResult.node_result_version_id)
  version.stale = true
  version.stale_reason = 'upstream parameters changed'
  fixture.workflowState.visualization_sessions[0].runtime_warning = 'Unity runtime warning'
  fixture.workflowState.visualization_sessions[0].status = 'invalidated'
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'stale')
  assert.equal(analysis.prediction.stale, true)
  assert.equal(analysis.prediction.staleReason, 'upstream parameters changed')
  assert.equal(analysis.prediction.hasPointTable, true)
  assert.equal(analysis.rows.length, 2)
  assert.equal(analysis.summary.maxAbsDesignSurfaceErrorMm, 0.08)
  assert.equal(analysis.session.visualizationSessionId, 'visualization-vm-wall-error-1')
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis reports an empty current point table without using cached points', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints = []
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'empty')
  assert.equal(analysis.prediction.hasCurrentResult, true)
  assert.equal(analysis.prediction.hasPointTable, true)
  assert.equal(analysis.prediction.coordinateSpace, null)
  assert.deepEqual(analysis.rows, [])
  assert.deepEqual(analysis.summary, {
    maxAbsDesignSurfaceErrorMm: null,
    meanAbsDesignSurfaceErrorMm: null,
    pointCount: 0,
    validDesignSurfaceErrorCount: 0,
  })
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis keeps missing optional values empty while nonmatrix IDs remain in source order', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints = [
    {
      design_surface_error: null,
      id: 'missing-values',
      x: null,
    },
    {
      design_surface_error: -0.03,
      id: 'complete-error',
      x: 4,
      y: 5,
      z: 6,
    },
  ]
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.deepEqual(analysis.rows, [
    {
      absDesignSurfaceErrorMm: null,
      computedActualThicknessMm: null,
      designSurfaceErrorMm: null,
      executionRadialDepthMm: null,
      executionSurfaceErrorMm: null,
      pointId: 'missing-values',
      sourceIndex: 0,
      stiffnessNPerMm: null,
      xMm: null,
      yMm: null,
      zMm: null,
    },
    {
      absDesignSurfaceErrorMm: 0.03,
      computedActualThicknessMm: null,
      designSurfaceErrorMm: -0.03,
      executionRadialDepthMm: null,
      executionSurfaceErrorMm: null,
      pointId: 'complete-error',
      sourceIndex: 1,
      stiffnessNPerMm: null,
      xMm: 4,
      yMm: 5,
      zMm: 6,
    },
  ])
  assert.deepEqual(analysis.summary, {
    maxAbsDesignSurfaceErrorMm: 0.03,
    meanAbsDesignSurfaceErrorMm: 0.03,
    pointCount: 2,
    validDesignSurfaceErrorCount: 1,
  })
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis orders matrix point IDs numerically and exports that readonly row order', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints = [
    { design_surface_error: 900, id: 'nonmatrix-first', x: 90, y: 0, z: 90 },
    { design_surface_error: -800, id: 'K10_J1_I2', x: 80, y: 0, z: 80 },
    { design_surface_error: 700, id: 'K2_J1_I1', x: 70, y: 0, z: 70 },
    { design_surface_error: -600, id: 'K1_J2_I1', x: 60, y: 0, z: 60 },
    { design_surface_error: 500, id: 'K1_J1_I1', x: 50, y: 0, z: 50 },
    { design_surface_error: -400, id: 'K01_J01_I01', x: 40, y: 0, z: 40 },
    { design_surface_error: 300, id: 'K1_J1_I1', x: 30, y: 0, z: 30 },
    { design_surface_error: -200, id: 'K1_J1_I1_suffix', x: 20, y: 0, z: 20 },
    { design_surface_error: 100, id: null, x: 10, y: 0, z: 10 },
  ]
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })
  const expectedPointIds = [
    'K1_J1_I1',
    'K01_J01_I01',
    'K1_J1_I1',
    'K2_J1_I1',
    'K1_J2_I1',
    'K10_J1_I2',
    'nonmatrix-first',
    'K1_J1_I1_suffix',
    null,
  ]
  const exported = serializeVmErrorResultCsv(analysis, {
    now: new Date('2026-07-15T12:34:56.000Z'),
  })

  assert.deepEqual(analysis.rows.map((row) => row.pointId), expectedPointIds)
  assert.deepEqual(analysis.rows.map((row) => row.sourceIndex), [4, 5, 6, 2, 3, 1, 0, 7, 8])
  assert.deepEqual(analysis.rows.map((row) => row.zMm), [50, 40, 30, 70, 60, 80, 90, 20, 10])
  assert.deepEqual(
    exported.csv.split('\r\n').slice(1).map((line) => line.split(',')[12] || null),
    expectedPointIds,
  )
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis reads compatible point field names without transforming their values', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  const result = fixture.workflowState.node_results[vmNode.id].result
  delete result.wallErrorPoints
  result.wall_error_points = [{
    computedActualThickness: 5.3,
    coordinateSpace: 'workpieceLocalMm',
    designSurfaceError: -0.125,
    executionRadialDepth: 0.81,
    executionSurfaceError: 0.17,
    point_id: 'legacy-point-1',
    stiffness: 30,
    x: 1.5,
    y: 2.5,
    z: 3.5,
  }]
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'available')
  assert.equal(analysis.prediction.coordinateSpace, 'workpieceLocalMm')
  assert.deepEqual(analysis.rows, [{
    absDesignSurfaceErrorMm: 0.125,
    computedActualThicknessMm: 5.3,
    designSurfaceErrorMm: -0.125,
    executionRadialDepthMm: 0.81,
    executionSurfaceErrorMm: 0.17,
    pointId: 'legacy-point-1',
    sourceIndex: 0,
    stiffnessNPerMm: 30,
    xMm: 1.5,
    yMm: 2.5,
    zMm: 3.5,
  }])
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis accepts a legacy direct result record without reading Unity payload points', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  fixture.workflowState.node_results[vmNode.id] = clone(fixture.vm.latestResult)
  fixture.workflowState.visualization_sessions[0].unity_payload.points[0].x = 999
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'available')
  assert.equal(analysis.rows.length, 2)
  assert.equal(analysis.rows[0].xMm, 12.5)
  assert.equal(analysis.rows[0].designSurfaceErrorMm, 0.08)
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis follows the executor result envelope version instead of requiring a duplicate result field', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  const record = fixture.workflowState.node_results[vmNode.id]
  delete record.result.node_result_version_id
  record.result_version_id = 'vm-wall-error-result-v2'
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.prediction.nodeResultVersionId, 'vm-wall-error-result-v2')
  assert.equal(analysis.prediction.executionIndex, null)
  assert.equal(analysis.session.visualizationSessionId, 'visualization-vm-wall-error-1')
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis preserves every nonmatrix point in source order in a large current table', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints = Array.from(
    { length: 1001 },
    (_, sourceIndex) => ({
      design_surface_error: sourceIndex % 2 === 0 ? sourceIndex / 100 : -sourceIndex / 100,
      id: `large-point-${sourceIndex}`,
      x: sourceIndex,
      y: 0,
      z: 0,
    }),
  )
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'available')
  assert.equal(analysis.rows.length, 1001)
  assert.equal(analysis.summary.pointCount, 1001)
  assert.equal(analysis.rows[0].pointId, 'large-point-0')
  assert.equal(analysis.rows.at(-1).pointId, 'large-point-1000')
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis keeps a current result with no point table as metadata only', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  delete fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints
  const inputWorkflowState = clone(fixture.workflowState)

  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(analysis.availability, 'metadata-only')
  assert.deepEqual(analysis.prediction, {
    coordinateSpace: null,
    executionIndex: null,
    hasCurrentResult: true,
    hasPointTable: false,
    modelVersion: 'wall-error-model-fixture-v1',
    nodeResultVersionId: 'vm-wall-error-result-v2',
    parameterBaseVersionId: 'parameter-base-v2',
    resultCreatedAt: '2026-07-13T08:30:00.000Z',
    stale: false,
    staleReason: null,
  })
  assert.deepEqual(analysis.rows, [])
  assert.deepEqual(analysis.summary, {
    maxAbsDesignSurfaceErrorMm: null,
    meanAbsDesignSurfaceErrorMm: null,
    pointCount: 0,
    validDesignSurfaceErrorCount: 0,
  })
  assert.deepEqual(fixture.workflowState, inputWorkflowState)
})

test('VM error analysis serializes the current prediction in fixed machine columns without Unity payload coordinates', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  fixture.workflowState.visualization_sessions[0].unity_payload.points[0].x = 999
  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: fixture.workflowState,
  })

  const exported = serializeVmErrorResultCsv(analysis, {
    now: new Date('2026-07-15T12:34:56.000Z'),
  })

  assert.deepEqual(VM_ERROR_RESULT_CSV_COLUMNS, [
    'workflow_id', 'run_id', 'vm_node_id', 'vm_node_label', 'node_result_version_id',
    'execution_index', 'model_version', 'result_created_at', 'result_stale', 'stale_reason',
    'parameter_base_version_id', 'visualization_session_id', 'point_id',
    'x_mm', 'y_mm', 'z_mm', 'stiffness_n_per_mm', 'design_surface_error_mm',
    'execution_surface_error_mm', 'computed_actual_thickness_mm', 'execution_radial_depth_mm',
  ])
  assert.equal(
    exported.filename,
    'industrial-workbench-fixture-v1__VM-B-wall-error-prediction__wall-error__vm-wall-error-result-v2__20260715T123456Z.csv',
  )
  assert.equal(exported.csv.split('\r\n')[0], VM_ERROR_RESULT_CSV_COLUMNS.join(','))
  assert.match(exported.csv, /industrial-workbench-fixture-v1,run-industrial-fixture-1,vm-wall-error-1/)
  assert.match(exported.csv, /wall-point-001,12\.5,8\.25,3\.5,38\.4,0\.08,0\.12,5\.08,0\.92/)
  assert.doesNotMatch(exported.csv, /999/)
})

test('VM error analysis refuses CSV serialization when the current VM has no complete point table', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  delete fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints
  const analysis = createVmErrorResultAnalysis({ vmNode, workflowState: fixture.workflowState })

  assert.throws(
    () => serializeVmErrorResultCsv(analysis, { now: new Date('2026-07-15T12:34:56.000Z') }),
    /complete current VM point table/i,
  )
})
