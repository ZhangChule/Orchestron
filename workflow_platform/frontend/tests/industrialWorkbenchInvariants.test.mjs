import assert from 'node:assert/strict'
import test from 'node:test'

import { buildUnityMachiningJobPayload } from '../runtime/unityPreviewAdapter.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

test('industrial workbench fixture factory returns independent deep copies', () => {
  const first = createIndustrialWorkbenchFixture()
  const second = createIndustrialWorkbenchFixture()

  assert.deepEqual(first.graph.edges, second.graph.edges)
  assert.notEqual(first, second)
  assert.notEqual(first.graph, second.graph)
  assert.notEqual(first.graph.nodes, second.graph.nodes)
  assert.notEqual(first.vm.latestResult.wallErrorPoints, second.vm.latestResult.wallErrorPoints)
  assert.ok(first.unityAdapterInput, 'fixture exposes an explicit Unity adapter input')

  first.graph.nodes[0].label = 'mutated only in the first copy'
  first.vm.latestResult.wallErrorPoints[0].design_surface_error = 999
  first.snapshot.document.workflow_graph.nodes[0].id = 'mutated-snapshot-node'
  first.artifacts.triDexel.geometry_metadata.workpiece.thickness = 999
  first.visualizationSession.scene_payload.workpiece.height = 999
  first.visualizationSession.unity_payload.process.radialDepth = 999
  first.unityAdapterInput.request.process.radial_depth = 999
  first.unityAdapterInput.points[0].error = 999
  first.unityAdapterPayload.process.radialDepth = 999
  first.unityAdapterPayload.points[0].x = 999

  assert.notEqual(second.graph.nodes[0].label, 'mutated only in the first copy')
  assert.notEqual(second.vm.latestResult.wallErrorPoints[0].design_surface_error, 999)
  assert.notEqual(second.snapshot.document.workflow_graph.nodes[0].id, 'mutated-snapshot-node')
  assert.notEqual(second.artifacts.triDexel.geometry_metadata.workpiece.thickness, 999)
  assert.notEqual(second.visualizationSession.scene_payload.workpiece.height, 999)
  assert.notEqual(second.visualizationSession.unity_payload.process.radialDepth, 999)
  assert.notEqual(second.unityAdapterInput.request.process.radial_depth, 999)
  assert.notEqual(second.unityAdapterInput.points[0].error, 999)
  assert.notEqual(second.unityAdapterPayload.process.radialDepth, 999)
  assert.notEqual(second.unityAdapterPayload.points[0].x, 999)
})

test('industrial workbench fixture preserves the real process group and external graph edges', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const processGroupNodes = fixture.graph.nodes.filter((node) => node.groupId === 'wtc-process-group-1')

  assert.deepEqual(processGroupNodes.map((node) => node.type), [
    'processInput',
    'process',
    'processOutput',
  ])
  assert.deepEqual(processGroupNodes.map((node) => node.id), [
    'wtc-input-1',
    'wtc-process-1',
    'wtc-output-1',
  ])
  assert.deepEqual(
    fixture.graph.edges.filter((edge) => edge.scope === 'internal').map(({ from, to }) => ({ from, to })),
    [
      { from: 'wtc-input-1', to: 'wtc-process-1' },
      { from: 'wtc-process-1', to: 'wtc-output-1' },
    ],
  )
  assert.deepEqual(
    fixture.graph.edges.filter((edge) => edge.scope === 'external').map(({ from, to }) => ({ from, to })),
    [
      { from: 'logic-quality-gate-1', to: 'wtc-input-1' },
      { from: 'wtc-output-1', to: 'vm-upstream-1' },
      { from: 'vm-upstream-1', to: 'vm-wall-error-1' },
    ],
  )
  assert.equal(fixture.selection.canonicalNodeId, 'wtc-process-1')
  assert.equal(fixture.selection.selectedNodeId, 'wtc-process-1')
  assert.deepEqual(fixture.groupDelete, {
    expectedNodeIds: ['wtc-input-1', 'wtc-process-1', 'wtc-output-1'],
    groupId: 'wtc-process-group-1',
  })
  assert.equal(fixture.graph.nodes.find((node) => node.id === 'logic-quality-gate-1').type, 'logic')
  assert.equal(fixture.graph.nodes.find((node) => node.id === 'vm-upstream-1').type, 'virtual')
  assert.equal(fixture.graph.nodes.find((node) => node.id === 'vm-wall-error-1').type, 'virtual')
  assert.deepEqual(Object.keys(fixture.vm.byNodeId), ['vm-upstream-1', 'vm-wall-error-1'])
  assert.equal(fixture.layout.arrangeInput.edges.length, fixture.graph.edges.length)
  for (const node of fixture.graph.nodes) {
    assert.equal(typeof node.x, 'number')
    assert.equal(typeof node.y, 'number')
    assert.equal(Object.hasOwn(node, 'position'), false)
  }
  for (const node of fixture.layout.arrangeInput.nodes) {
    assert.equal(typeof node.x, 'number')
    assert.equal(typeof node.y, 'number')
    assert.equal(Object.hasOwn(node, 'position'), false)
  }
  for (const node of fixture.snapshot.document.workflow_graph.nodes) {
    assert.equal(typeof node.x, 'number')
    assert.equal(typeof node.y, 'number')
    assert.equal(Object.hasOwn(node, 'position'), false)
  }
})

test('industrial workbench fixture freezes VM results, artifacts, snapshot, and Unity payload evidence', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = fixture.graph.nodes.find((node) => node.id === 'vm-wall-error-1')
  const snapshot = JSON.parse(fixture.snapshot.json)

  assert.equal(fixture.baseline.baseRef, 'b6e45c9fecddedb47353a2145d29eea268b884e6')
  assert.equal(fixture.baseline.branch, 'feat/orchestron-functionblock-workflow')
  assert.equal(fixture.baseline.commitAllowed, false)
  assert.equal(fixture.vm.latestResult.stale, false)
  assert.equal(fixture.vm.staleResult.stale, true)
  assert.equal(fixture.vm.staleResult.stale_reason, 'upstream parameter base changed')
  assert.equal(fixture.vm.latestResult.wallErrorPoints.length, 2)
  assert.deepEqual(vmNode.data.wallErrorPoints, fixture.vm.latestResult.wallErrorPoints)
  assert.equal(fixture.wallError.request.endpoint, '/prediction/wall-error')
  assert.equal(fixture.wallError.response.result.points.length, 2)
  assert.equal(fixture.wallError.summary.point_count, 2)
  assert.equal(fixture.artifacts.predictionOnly.artifact_type, 'current_thickness_field')
  assert.equal(fixture.artifacts.predictionOnly.summary.prediction_only, true)
  assert.equal(fixture.artifacts.triDexel.artifact_type, 'tridexel_image')
  assert.equal(fixture.artifacts.triDexel.restorable, true)
  assert.equal(fixture.visualizationSession.visualization_session_id, 'visualization-vm-wall-error-1')
  assert.equal(snapshot.workflow_graph.selected_node_id, fixture.selection.selectedNodeId)
  assert.equal(snapshot.workflow_state.workflow_id, fixture.graph.workflowId)
  assert.equal(snapshot.workflow_state.node_results['vm-wall-error-1'].result.wallErrorPoints.length, 2)
  assert.deepEqual(fixture.snapshot.restoreExpectation, {
    selectedNodeId: 'wtc-process-1',
    workflowStatus: 'completed',
  })

  const predictionPoint = fixture.vm.latestResult.wallErrorPoints[0]
  const unityPoint = fixture.unityAdapterPayload.points[0]
  assert.equal(predictionPoint.coordinate_space, 'workpieceLocalMm')
  assert.notEqual(predictionPoint.x, unityPoint.x)
  assert.notEqual(predictionPoint.y, unityPoint.y)
  assert.notEqual(predictionPoint.z, unityPoint.z)
})

test('industrial workbench fixture keeps the Unity machining job payload aligned with the real adapter', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const expectedPayload = buildUnityMachiningJobPayload(fixture.unityAdapterInput ?? {})

  assert.deepEqual(fixture.unityAdapterPayload, expectedPayload)
  assert.deepEqual(
    fixture.unityAdapterInput.points,
    fixture.vm.latestResult.wallErrorPoints.map((point) => ({
      error: point.design_surface_error,
      execution_radial_depth: point.execution_radial_depth,
      id: point.id,
      stiffness: point.stiffness,
      x: point.x,
      y: point.y,
      z: point.z,
    })),
  )
  assert.deepEqual(fixture.visualizationSession.unity_payload, {
    ...fixture.unityAdapterPayload,
    node_display_label: fixture.visualizationSession.node_display_label,
    node_result_version_id: fixture.vm.latestResult.node_result_version_id,
    parameter_base_version_id: fixture.vm.latestResult.parameter_base_version_id,
    source_node_id: fixture.vm.nodeId,
    visualization_source: {
      node_display_label: fixture.visualizationSession.node_display_label,
      node_id: fixture.vm.nodeId,
      node_result_version_id: fixture.vm.latestResult.node_result_version_id,
    },
  })
})
