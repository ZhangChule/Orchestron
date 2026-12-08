import assert from 'node:assert/strict'
import test from 'node:test'

import { createInspectorPresentation } from '../ui/inspectorPresentation.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function nodeById(fixture, nodeId) {
  return fixture.graph.nodes.find((node) => node.id === nodeId)
}

test('process Inspector presents one canonical target with Overview/Input/Process/Output tabs and does not mutate runtime state', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const originalNode = clone(nodeById(fixture, 'wtc-process-1'))
  const originalWorkflowState = clone(fixture.workflowState)

  const presentation = createInspectorPresentation({
    activeInspectorTab: 'output',
    canonicalNode: nodeById(fixture, 'wtc-process-1'),
    workflowState: fixture.workflowState,
  })

  assert.equal(presentation.target.id, 'wtc-process-1')
  assert.equal(presentation.target.kind, 'process')
  assert.equal(presentation.activeTab, 'output')
  assert.deepEqual(presentation.tabs.map((tab) => tab.id), ['overview', 'input', 'process', 'output'])
  assert.deepEqual(presentation.sections.map((section) => section.id), ['overview', 'input', 'process', 'output'])
  assert.deepEqual(presentation.action, {
    preserveBottomPanelTab: true,
    targetId: 'wtc-process-1',
    type: 'inspect-node',
  })
  assert.equal(presentation.actions.some((action) => action.type === 'export'), false)
  assert.deepEqual(nodeById(fixture, 'wtc-process-1'), originalNode)
  assert.deepEqual(fixture.workflowState, originalWorkflowState)
})

test('Inspector Overview distinguishes the persistent node name from the stable technical ID', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const expectedIdentity = [
    ['wtc-process-1', 'Wall thickness compensation'],
    ['logic-quality-gate-1', 'Quality gate'],
    ['vm-wall-error-1', 'VM B · wall-error prediction'],
  ]

  for (const [nodeId, nodeName] of expectedIdentity) {
    const presentation = createInspectorPresentation({
      canonicalNode: nodeById(fixture, nodeId),
      workflowState: fixture.workflowState,
    })
    const overview = presentation.sections.find((section) => section.id === 'overview')
    const fields = Object.fromEntries(overview.items.map((entry) => [entry.key, entry.value]))

    assert.equal(fields.nodeName, nodeName)
    assert.equal(fields.nodeId, nodeId)
  }
})

test('VM Inspector presents parameters, an openable read-only prediction result, and Unity session context without export', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const presentation = createInspectorPresentation({
    activeInspectorTab: 'prediction-result',
    canonicalNode: nodeById(fixture, 'vm-wall-error-1'),
    workflowState: fixture.workflowState,
  })

  assert.equal(presentation.target.kind, 'virtual')
  assert.equal(presentation.activeTab, 'prediction-result')
  assert.deepEqual(presentation.tabs.map((tab) => tab.id), ['overview', 'parameters', 'prediction-result', 'unity-session'])
  assert.deepEqual(presentation.sections.map((section) => section.id), ['overview', 'parameters', 'prediction-result', 'unity-session'])
  assert.deepEqual(
    presentation.actions.find((action) => action.type === 'open-result-analysis'),
    { availability: 'openable', enabled: true, type: 'open-result-analysis' },
  )
  assert.equal(presentation.actions.some((action) => action.type === 'export'), false)
})

test('VM Inspector carries existing authored, execution, prediction, and session facts without mutating its inputs', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vm = nodeById(fixture, 'vm-wall-error-1')
  vm.params = {
    ...vm.params,
    material: { name: 'Ti-6Al-4V' },
    model_version: 'wall-error-model-fixture-v1',
    process: {
      axial_depth: 1.2,
      cutting_mode: 'down_milling',
      feed_rate: 64,
      radial_depth: 0.8,
      spindle_speed: 5000,
    },
    stiffness_file_name: 'stiffness.txt',
    tool: { diameter: 6, id: 'ball-end-6' },
    toolpath: {
      coordinateSpace: 'workpieceLocalMm',
      segments: [{ mode: 'cut' }, { mode: 'cut' }],
    },
    workpiece_source: { mode: 'upstream_node', upstream_virtual_node_id: 'vm-upstream-1' },
  }
  fixture.workflowState.parameter_base_versions = [{
    base_version_id: 'parameter-base-v3',
    parameters: { radial_depth: 0.92 },
    source_patch_ids: ['patch-wtc-1'],
    virtual_node_id: vm.id,
  }]
  const originalNode = clone(vm)
  const originalWorkflowState = clone(fixture.workflowState)

  const presentation = createInspectorPresentation({
    activeInspectorTab: 'parameters',
    canonicalNode: vm,
    workflowState: fixture.workflowState,
  })
  const fields = (sectionId) => Object.fromEntries(
    presentation.sections.find((section) => section.id === sectionId).items.map((entry) => [entry.key, entry.value]),
  )
  const parameters = fields('parameters')
  const prediction = fields('prediction-result')
  const unitySession = fields('unity-session')

  assert.deepEqual(
    {
      axialDepth: parameters.axialDepth,
      designRadialDepth: parameters.designRadialDepth,
      executionRadialDepth: parameters.executionRadialDepth,
      feedRate: parameters.feedRate,
      material: parameters.material,
      runtimeBaseVersion: parameters.runtimeBaseVersion,
      sourcePatchIds: parameters.sourcePatchIds,
      spindleSpeed: parameters.spindleSpeed,
      stiffnessFile: parameters.stiffnessFile,
      toolDiameter: parameters.toolDiameter,
      toolId: parameters.toolId,
      toolpathSegmentCount: parameters.toolpathSegmentCount,
      workpieceReference: parameters.workpieceReference,
      workpieceSource: parameters.workpieceSource,
    },
    {
      axialDepth: '1.2',
      designRadialDepth: '0.8',
      executionRadialDepth: '0.92',
      feedRate: '64',
      material: 'Ti-6Al-4V',
      runtimeBaseVersion: 'parameter-base-v3',
      sourcePatchIds: 'patch-wtc-1',
      spindleSpeed: '5000',
      stiffnessFile: 'stiffness.txt',
      toolDiameter: '6',
      toolId: 'ball-end-6',
      toolpathSegmentCount: '2',
      workpieceReference: 'vm-upstream-1',
      workpieceSource: 'upstream_node',
    },
  )
  assert.deepEqual(
    {
      averageAbsDesignSurfaceError: prediction.averageAbsDesignSurfaceError,
      pointCount: prediction.pointCount,
      resultCreatedAt: prediction.resultCreatedAt,
      resultStale: prediction.resultStale,
    },
    {
      averageAbsDesignSurfaceError: '0.07',
      pointCount: '2',
      resultCreatedAt: '2026-07-13T08:30:00.000Z',
      resultStale: 'false',
    },
  )
  assert.deepEqual(
    {
      sessionCreatedAt: unitySession.sessionCreatedAt,
      sessionParameterBaseVersion: unitySession.sessionParameterBaseVersion,
      sessionResultVersion: unitySession.sessionResultVersion,
      sessionSource: unitySession.sessionSource,
    },
    {
      sessionCreatedAt: '2026-07-13T08:31:00.000Z',
      sessionParameterBaseVersion: 'parameter-base-v2',
      sessionResultVersion: 'vm-wall-error-result-v2',
      sessionSource: 'workflow_auto_run',
    },
  )
  assert.deepEqual(vm, originalNode)
  assert.deepEqual(fixture.workflowState, originalWorkflowState)
})

test('VM Inspector reports ready only as unconfirmed session evidence and uses the current session artifact only', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const presentation = createInspectorPresentation({
    activeInspectorTab: 'unity-session',
    canonicalNode: nodeById(fixture, 'vm-wall-error-1'),
    workflowState: fixture.workflowState,
  })
  const unitySession = presentation.sections.find((section) => section.id === 'unity-session')

  assert.equal(unitySession.items.find((entry) => entry.key === 'sessionStatus').value, 'session-evidence-unconfirmed')
  assert.notEqual(unitySession.items.find((entry) => entry.key === 'sessionStatus').value, 'ready')
  assert.equal(unitySession.items.find((entry) => entry.key === 'geometryArtifactId').value, '--')

  const currentSessionFixture = createIndustrialWorkbenchFixture()
  currentSessionFixture.workflowState.visualization_sessions[0].geometry_artifact_id = 'geometry-current-session'
  currentSessionFixture.workflowState.active_geometry_artifact_refs['vm-wall-error-1'] = 'geometry-wrong-active-ref'
  const currentSessionPresentation = createInspectorPresentation({
    activeInspectorTab: 'unity-session',
    canonicalNode: nodeById(currentSessionFixture, 'vm-wall-error-1'),
    workflowState: currentSessionFixture.workflowState,
  })
  const currentSession = currentSessionPresentation.sections.find((section) => section.id === 'unity-session')

  assert.equal(currentSession.items.find((entry) => entry.key === 'geometryArtifactId').value, 'geometry-current-session')
})

test('Logic Inspector presents Overview, Condition, and I-O without mutating selected inputs', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const logicNode = nodeById(fixture, 'logic-quality-gate-1')
  const originalNode = clone(logicNode)
  const originalWorkflowState = clone(fixture.workflowState)

  const presentation = createInspectorPresentation({
    activeInspectorTab: 'condition',
    canonicalNode: logicNode,
    workflowState: fixture.workflowState,
  })

  assert.equal(presentation.target.kind, 'logic')
  assert.equal(presentation.activeTab, 'condition')
  assert.deepEqual(presentation.tabs.map((tab) => tab.id), ['overview', 'condition', 'io'])
  assert.deepEqual(presentation.sections.map((section) => section.id), ['overview', 'condition', 'io'])
  assert.deepEqual(logicNode, originalNode)
  assert.deepEqual(fixture.workflowState, originalWorkflowState)
})

test('Inspector falls back to Overview when a tab is not available on the canonical node type', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const presentation = createInspectorPresentation({
    activeInspectorTab: 'unity-session',
    canonicalNode: nodeById(fixture, 'wtc-process-1'),
    workflowState: fixture.workflowState,
  })

  assert.equal(presentation.activeTab, 'overview')
})

test('Inspector keeps read-only result and I-O explanatory values as stable presentation codes', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const virtualPresentation = createInspectorPresentation({
    activeInspectorTab: 'prediction-result',
    canonicalNode: nodeById(fixture, 'vm-wall-error-1'),
    workflowState: fixture.workflowState,
  })
  const logicPresentation = createInspectorPresentation({
    activeInspectorTab: 'io',
    canonicalNode: nodeById(fixture, 'logic-quality-gate-1'),
    workflowState: fixture.workflowState,
  })

  assert.equal(
    virtualPresentation.sections.find((section) => section.id === 'prediction-result').items.find((entry) => entry.key === 'availability').value,
    'read-only-current-vm-result-analysis',
  )
  assert.equal(
    logicPresentation.sections.find((section) => section.id === 'io').items.find((entry) => entry.key === 'runtimeModel').value,
    'logic-io-retained',
  )
})

test('Process Inspector derives Input and Output facts from the real retained group members', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const presentation = createInspectorPresentation({
    activeInspectorTab: 'input',
    canonicalNode: nodeById(fixture, 'wtc-process-1'),
    workflowState: {
      ...fixture.workflowState,
      workflowNodes: fixture.graph.nodes,
    },
  })
  const input = presentation.sections.find((section) => section.id === 'input')
  const output = presentation.sections.find((section) => section.id === 'output')

  assert.deepEqual(input.items, [
    { key: 'inputNodeId', value: 'wtc-input-1' },
    { key: 'inputLabel', value: 'WTC input' },
    { key: 'inputArtifactRole', value: 'process_input' },
  ])
  assert.deepEqual(output.items, [
    { key: 'outputNodeId', value: 'wtc-output-1' },
    { key: 'outputLabel', value: 'WTC output' },
    { key: 'outputArtifactRole', value: 'process_output' },
    { key: 'latestResultVersion', value: '--' },
    { key: 'resultStatus', value: '--' },
  ])
})
