import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createUnityOperatorView } from '../ui/unityOperatorView.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

function selectedVm(fixture) {
  return fixture.graph.nodes.find((node) => node.id === fixture.vm.nodeId)
}

function step(view, id) {
  return view.steps.find((candidate) => candidate.id === id)
}

test('Unity operator view maps prediction, input artifact, and design-surface evidence without treating an unprepared scene as complete', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const before = JSON.parse(JSON.stringify(fixture))

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    previewRuntimeStatus: { safe_to_preview: true, status: 'ready_for_next_preview' },
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.available, true)
  assert.deepEqual(view.selectedVm, {
    id: 'vm-wall-error-1',
    label: 'VM B · wall-error prediction',
  })
  assert.equal(view.hud.session.id, 'visualization-vm-wall-error-1')
  assert.equal(view.hud.result.versionId, 'vm-wall-error-result-v2')
  assert.equal(view.hud.inputArtifact.id, 'geometry-tridexel-vm-upstream-1')
  assert.equal(view.hud.outputArtifact.id, null)
  assert.equal(view.hud.preparedScene.ownerNodeId, null)
  assert.deepEqual(view.legend, {
    maxMm: 0.08,
    minMm: -0.06,
    pointCount: 2,
    semantic: 'design-surface-error',
    unit: 'mm',
  })
  assert.equal(step(view, 'process-solution').state, 'result-available')
  assert.equal(step(view, 'input-entity').state, 'artifact-available')
  assert.equal(step(view, 'scene-input').state, 'not-prepared')
  assert.equal(step(view, 'machining').state, 'blocked')
  assert.equal(step(view, 'tridexel-archive').state, 'not-available')
  assert.equal(view.runtime.idleEvidence, 'unity-idle-unconfirmed')
  assert.deepEqual(fixture, before)
})

test('Unity operator view keeps the right-rail industrial process to five evidence stages', () => {
  const fixture = createIndustrialWorkbenchFixture()

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.deepEqual(view.steps.map((item) => item.id), [
    'process-solution',
    'input-entity',
    'scene-input',
    'machining',
    'tridexel-archive',
  ])
  assert.equal(step(view, 'downstream-handoff'), undefined)
})

test('Unity operator view exposes a legacy scene-input command as unconfirmed rather than prepared', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    previewRuntimeStatus: {
      current_session_id: 'visualization-vm-wall-error-1',
      node_id: 'vm-wall-error-1',
      status: 'scene_input_unconfirmed',
    },
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(step(view, 'scene-input').state, 'command-sent-unconfirmed')
  assert.equal(step(view, 'machining').state, 'blocked')
})

test('Unity operator view reports captured TriDexel and completion evidence without inferring Unity idle', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.visualization_sessions[0].status = 'completed'
  fixture.workflowState.geometry_artifacts.push({
    artifact_id: 'geometry-tridexel-vm-wall-error-1',
    artifact_type: 'tridexel_image',
    data_base64: 'cHJldGVuZC10cmlkZXhlbA==',
    source_node_id: 'vm-wall-error-1',
    source_visualization_session_id: 'visualization-vm-wall-error-1',
  })

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    previewRuntimeStatus: { safe_to_preview: true, status: 'ready_for_next_preview' },
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.hud.outputArtifact.id, 'geometry-tridexel-vm-wall-error-1')
  assert.equal(step(view, 'machining').state, 'completed-callback-received')
  assert.equal(step(view, 'tridexel-archive').state, 'artifact-captured')
  assert.equal(view.runtime.idleEvidence, 'unity-idle-unconfirmed')
  assert.notEqual(step(view, 'machining').state, 'ready')
  assert.notEqual(step(view, 'machining').state, 'stable')
})

test('Unity operator view projects the selected VM technical shortcut terminal evidence without claiming idle', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.visualization_sessions[0].status = 'completed'
  fixture.workflowState.geometry_artifacts.push({
    artifact_id: 'geometry-tridexel-vm-wall-error-1',
    artifact_type: 'tridexel_image',
    data_base64: 'cHJldGVuZC10cmlkZXhlbA==',
    source_node_id: 'vm-wall-error-1',
    source_visualization_session_id: 'visualization-vm-wall-error-1',
  })

  const view = createUnityOperatorView({
    nodes: fixture.graph.nodes,
    selectedNode: selectedVm(fixture),
    technicalPreviewShortcut: {
      evidence: 'artifact-captured-unconfirmed-idle',
      nodeId: 'vm-wall-error-1',
      sessionId: 'visualization-vm-wall-error-1',
      stage: 'report-terminal-state',
      terminalState: 'artifact-captured-unconfirmed-idle',
    },
    workflowState: fixture.workflowState,
  })

  assert.deepEqual(view.shortcut, {
    appliesToSelectedVm: true,
    evidence: 'artifact-captured-unconfirmed-idle',
    reason: null,
    stage: 'report-terminal-state',
    terminalState: 'artifact-captured-unconfirmed-idle',
  })
  assert.equal(view.runtime.idleEvidence, 'unity-idle-unconfirmed')
  assert.doesNotMatch(JSON.stringify(view.shortcut), /stable|ready/i)
})

test('Unity operator view distinguishes a prepared-scene owner from the selected VM', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.visualization_sessions.push({
    visualization_session_id: 'visualization-vm-upstream-1',
    virtual_node_id: 'vm-upstream-1',
    node_display_label: 'VM A · upstream',
    status: 'completed',
  })

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    preparedVirtualSceneSessionId: 'visualization-vm-upstream-1',
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.deepEqual(view.hud.preparedScene, {
    isCurrent: false,
    isSelectedVm: false,
    ownerLabel: 'VM A · upstream',
    ownerNodeId: 'vm-upstream-1',
    sessionId: 'visualization-vm-upstream-1',
  })
  assert.equal(step(view, 'scene-input').state, 'prepared-for-other-vm')
})

test('Unity operator view does not treat an older prepared session for the same VM as the current prediction session', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.visualization_sessions.push({
    visualization_session_id: 'visualization-vm-wall-error-1-new',
    virtual_node_id: 'vm-wall-error-1',
    node_display_label: 'VM B · wall-error prediction',
    status: 'completed',
  })

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    preparedVirtualSceneSessionId: 'visualization-vm-wall-error-1',
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.hud.preparedScene.isSelectedVm, true)
  assert.equal(view.hud.preparedScene.isCurrent, false)
  assert.equal(step(view, 'scene-input').state, 'prepared-for-other-session')
})

test('Unity operator view keeps a stale prediction visible as evidence without calling it an available process solution', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.node_results['vm-wall-error-1'].result.stale = true
  fixture.workflowState.node_result_versions.at(-1).stale = true

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.hud.result.versionId, 'vm-wall-error-result-v2')
  assert.equal(view.hud.result.available, false)
  assert.equal(view.hud.result.stale, true)
  assert.equal(step(view, 'process-solution').state, 'stale')
})

test('Unity operator view keeps a stale captured TriDexel artifact auditable without adding a downstream-handoff stage', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.visualization_sessions[0].status = 'completed'
  fixture.workflowState.geometry_artifacts.push({
    artifact_id: 'geometry-tridexel-stale-vm-wall-error-1',
    artifact_type: 'tridexel_image',
    data_base64: 'c3RhbGUtdHJpZGV4ZWw=',
    source_node_id: 'vm-wall-error-1',
    source_visualization_session_id: 'visualization-vm-wall-error-1',
    stale: true,
  })
  fixture.graph.edges.push({ from: 'vm-wall-error-1', kind: 'dataflow', to: 'logic-quality-gate-1' })

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.hud.outputArtifact.id, 'geometry-tridexel-stale-vm-wall-error-1')
  assert.equal(view.hud.outputArtifact.state, 'stale')
  assert.equal(step(view, 'tridexel-archive').state, 'stale')
  assert.equal(step(view, 'downstream-handoff'), undefined)
})

test('Unity operator view retains a session result-version reference after a metadata-only restore', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.node_results = {}
  fixture.workflowState.node_result_versions = []
  selectedVm(fixture).data = {}

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.hud.result.versionId, 'vm-wall-error-result-v2')
  assert.equal(view.hud.result.available, false)
  assert.equal(step(view, 'process-solution').state, 'result-recorded')
})

test('Unity operator view does not attribute another VM session invalidation to the selected VM', () => {
  const fixture = createIndustrialWorkbenchFixture()

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    previewRuntimeStatus: {
      current_session_id: 'visualization-vm-upstream-1',
      node_id: 'vm-upstream-1',
      status: 'invalidated',
      visualization_session_id: 'visualization-vm-upstream-1',
    },
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.runtime.operation, 'session-recorded-unconfirmed')
  assert.equal(step(view, 'scene-input').state, 'not-prepared')
  assert.equal(step(view, 'machining').state, 'blocked')
})

test('Unity operator view does not present an unresolved prepared-scene id as another VM owner', () => {
  const fixture = createIndustrialWorkbenchFixture()

  const view = createUnityOperatorView({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    preparedVirtualSceneSessionId: 'visualization-no-longer-present',
    selectedNode: selectedVm(fixture),
    workflowState: fixture.workflowState,
  })

  assert.equal(view.hud.preparedScene.sessionId, null)
  assert.equal(view.hud.preparedScene.ownerNodeId, null)
  assert.equal(step(view, 'scene-input').state, 'not-prepared')
})
