import assert from 'node:assert/strict'
import test from 'node:test'

import {
  activateVisualizationSession,
  addVisualizationSession,
  completeVisualizationSession,
  createVisualizationSession,
  createVisualizationSessionRetry,
  invalidateVisualizationSession,
  latestVisualizationSessionForNode,
  retireVisualizationSessionsForDeletedNodes,
  visualizationSessionDiagnostics,
} from '../runtime/workflowVisualizationSessions.js'

test('createVisualizationSession binds a Unity payload to a virtual node and result version', () => {
  const session = createVisualizationSession({
    created_at: '2026-06-18T00:00:00.000Z',
    created_by: 'workflow_auto_run',
    node_display_label: '#3 Virtual Machining',
    node_result_version_id: 'result-version-1',
    parameter_base_version_id: 'base-1',
    scene_payload: {
      type: 'virtual_machining_scene',
      workpiece: { length: 120 },
    },
    unity_payload: {
      points: [
        { error: 0.02, id: 'K1', x: 1, y: 2, z: 3 },
        { error: -0.04, id: 'K2', x: 4, y: 5, z: 6 },
      ],
      process: { radialDepth: 0.91 },
      toolpath: { segments: [{ mode: 'cut' }, { mode: 'rapid' }] },
    },
    virtual_node_id: 'virtual-7',
    visualization_session_id: 'vis-1',
  })

  assert.equal(session.visualization_session_id, 'vis-1')
  assert.equal(session.virtual_node_id, 'virtual-7')
  assert.equal(session.node_display_label, '#3 Virtual Machining')
  assert.equal(session.node_result_version_id, 'result-version-1')
  assert.equal(session.parameter_base_version_id, 'base-1')
  assert.deepEqual(session.scene_payload, {
    type: 'virtual_machining_scene',
    workpiece: { length: 120 },
  })
  assert.equal(session.status, 'ready')
  assert.equal(session.payload_summary.point_count, 2)
  assert.equal(session.payload_summary.max_abs_error, 0.04)
  assert.equal(session.payload_summary.radial_depth, 0.91)
  assert.equal(session.payload_summary.toolpath_segment_count, 2)
})

test('latestVisualizationSessionForNode returns the newest session for a virtual node', () => {
  const state = [
    createVisualizationSession({
      created_at: '2026-06-18T00:00:00.000Z',
      unity_payload: { points: [] },
      virtual_node_id: 'virtual-a',
      visualization_session_id: 'vis-old',
    }),
    createVisualizationSession({
      created_at: '2026-06-18T00:01:00.000Z',
      unity_payload: { points: [{ error: 0.01 }] },
      virtual_node_id: 'virtual-a',
      visualization_session_id: 'vis-new',
    }),
  ].reduce((nextState, session) => addVisualizationSession(nextState, session), { visualization_sessions: [] })

  const latest = latestVisualizationSessionForNode(state, 'virtual-a')

  assert.equal(latest.visualization_session_id, 'vis-new')
  assert.equal(latest.payload_summary.point_count, 1)
})

test('activateVisualizationSession marks one session as previewing and keeps others inactive', () => {
  const baseState = {
    visualization_sessions: [
      createVisualizationSession({ virtual_node_id: 'virtual-a', visualization_session_id: 'vis-a', unity_payload: { points: [] } }),
      createVisualizationSession({ virtual_node_id: 'virtual-b', visualization_session_id: 'vis-b', unity_payload: { points: [] } }),
    ],
  }

  const nextState = activateVisualizationSession(baseState, 'vis-b')

  assert.equal(nextState.active_visualization_session_id, 'vis-b')
  assert.equal(nextState.visualization_sessions.find((session) => session.visualization_session_id === 'vis-a').active, false)
  assert.equal(nextState.visualization_sessions.find((session) => session.visualization_session_id === 'vis-b').active, true)
  assert.equal(nextState.visualization_sessions.find((session) => session.visualization_session_id === 'vis-b').status, 'previewing')
})

test('invalidateVisualizationSession marks a preview session as untrusted after Unity runtime warnings', () => {
  const baseState = {
    active_visualization_session_id: 'vis-b',
    visualization_sessions: [
      createVisualizationSession({ virtual_node_id: 'virtual-a', visualization_session_id: 'vis-a', unity_payload: { points: [] } }),
      createVisualizationSession({ virtual_node_id: 'virtual-b', visualization_session_id: 'vis-b', unity_payload: { points: [] } }),
    ],
  }

  const nextState = invalidateVisualizationSession(baseState, 'vis-b', {
    now: () => '2026-06-18T00:02:00.000Z',
    runtime_warning: 'PlayerLoop internal function has been called recursively',
  })
  const invalidated = nextState.visualization_sessions.find((session) => session.visualization_session_id === 'vis-b')

  assert.equal(nextState.active_visualization_session_id, null)
  assert.equal(invalidated.active, false)
  assert.equal(invalidated.status, 'invalidated')
  assert.equal(invalidated.runtime_warning, 'PlayerLoop internal function has been called recursively')
  assert.equal(invalidated.invalidated_at, '2026-06-18T00:02:00.000Z')
})

test('activateVisualizationSession does not revive an invalidated session', () => {
  const baseState = invalidateVisualizationSession({
    active_visualization_session_id: 'vis-b',
    visualization_sessions: [
      createVisualizationSession({ virtual_node_id: 'virtual-b', visualization_session_id: 'vis-b', unity_payload: { points: [] } }),
    ],
  }, 'vis-b', {
    now: () => '2026-06-18T00:02:00.000Z',
  })

  const nextState = activateVisualizationSession(baseState, 'vis-b')
  const session = nextState.visualization_sessions[0]

  assert.equal(nextState.active_visualization_session_id, null)
  assert.equal(session.active, false)
  assert.equal(session.status, 'invalidated')
})

test('completeVisualizationSession ignores a late completion for an invalidated session', () => {
  const invalidated = invalidateVisualizationSession({
    active_visualization_session_id: 'vis-b',
    visualization_sessions: [
      createVisualizationSession({ virtual_node_id: 'virtual-b', visualization_session_id: 'vis-b', unity_payload: { points: [] } }),
    ],
  }, 'vis-b', {
    now: () => '2026-06-18T00:02:00.000Z',
  })

  const nextState = completeVisualizationSession(invalidated, 'vis-b')

  assert.equal(nextState.visualization_sessions[0].status, 'invalidated')
  assert.equal(nextState.visualization_sessions[0].active, false)
})

test('terminal completion clears active ownership and ignores duplicate completion callbacks', () => {
  const active = activateVisualizationSession({
    visualization_sessions: [
      createVisualizationSession({
        unity_payload: { points: [] },
        virtual_node_id: 'virtual-a',
        visualization_session_id: 'vis-active',
      }),
    ],
  }, 'vis-active')

  const completed = completeVisualizationSession(active, 'vis-active')
  const duplicate = completeVisualizationSession(completed, 'vis-active')

  assert.equal(completed.active_visualization_session_id, null)
  assert.equal(completed.visualization_sessions[0].active, false)
  assert.equal(completed.visualization_sessions[0].status, 'completed')
  assert.equal(duplicate.active_visualization_session_id, null)
  assert.equal(duplicate.visualization_sessions[0].status, 'completed')
})

test('createVisualizationSessionRetry gives an invalidated preview a new ownership token without changing its evidence', () => {
  const invalidated = invalidateVisualizationSession({
    active_visualization_session_id: 'vis-old',
    visualization_sessions: [
      createVisualizationSession({
        node_display_label: '#3 Virtual Machining',
        node_result_version_id: 'result-version-3',
        scene_payload: { workpiece: { thickness: 6 } },
        unity_payload: { points: [{ error: 0.01 }] },
        virtual_node_id: 'virtual-3',
        visualization_session_id: 'vis-old',
      }),
    ],
  }, 'vis-old')

  const retried = createVisualizationSessionRetry(invalidated, 'vis-old', {
    node_display_label: '#3 VM — rerun',
    now: () => '2026-07-14T05:10:00.000Z',
    visualizationSessionId: () => 'vis-retry',
  })

  assert.equal(retried.state.active_visualization_session_id, null)
  assert.equal(retried.state.visualization_sessions.length, 2)
  assert.equal(retried.state.visualization_sessions[0].status, 'invalidated')
  assert.equal(retried.session.visualization_session_id, 'vis-retry')
  assert.equal(retried.session.preview_session_id, 'vis-retry')
  assert.equal(retried.session.status, 'ready')
  assert.equal(retried.session.active, false)
  assert.equal(retried.session.node_display_label, '#3 VM — rerun')
  assert.deepEqual(retried.session.unity_payload, { points: [{ error: 0.01 }] })
  assert.deepEqual(retried.session.scene_payload, { workpiece: { thickness: 6 } })
})

test('retireVisualizationSessionsForDeletedNodes clears live ownership but preserves completed evidence', () => {
  const nextState = retireVisualizationSessionsForDeletedNodes({
    active_geometry_artifact_refs: {
      'virtual-a': 'geo-a',
      'virtual-b': 'geo-b',
    },
    active_visualization_session_id: 'vis-running',
    visualization_sessions: [
      createVisualizationSession({
        active: true,
        status: 'previewing',
        unity_payload: { points: [] },
        virtual_node_id: 'virtual-a',
        visualization_session_id: 'vis-running',
      }),
      createVisualizationSession({
        active: false,
        status: 'completed',
        unity_payload: { points: [] },
        virtual_node_id: 'virtual-a',
        visualization_session_id: 'vis-completed',
      }),
      createVisualizationSession({
        active: false,
        status: 'ready',
        unity_payload: { points: [] },
        virtual_node_id: 'virtual-b',
        visualization_session_id: 'vis-other',
      }),
    ],
  }, ['virtual-a'], {
    now: () => '2026-07-14T05:00:00.000Z',
  })

  const running = nextState.visualization_sessions.find((session) => session.visualization_session_id === 'vis-running')
  const completed = nextState.visualization_sessions.find((session) => session.visualization_session_id === 'vis-completed')
  const other = nextState.visualization_sessions.find((session) => session.visualization_session_id === 'vis-other')

  assert.equal(nextState.active_visualization_session_id, null)
  assert.deepEqual(nextState.active_geometry_artifact_refs, { 'virtual-b': 'geo-b' })
  assert.equal(running.active, false)
  assert.equal(running.status, 'deleted')
  assert.equal(running.deleted_at, '2026-07-14T05:00:00.000Z')
  assert.equal(completed.status, 'completed')
  assert.equal(other.status, 'ready')
})

test('visualizationSessionDiagnostics includes source identity for event logs and UI labels', () => {
  const session = createVisualizationSession({
    node_display_label: '#5 Virtual Machining',
    node_result_version_id: 'result-version-5',
    unity_payload: {
      points: [{ error: 0.012 }],
      process: { radialDepth: 1 },
      toolpath: { segments: [] },
    },
    virtual_node_id: 'virtual-5',
    visualization_session_id: 'vis-5',
  })

  assert.equal(
    visualizationSessionDiagnostics(session),
    '#5 Virtual Machining / virtual-5 / result-version-5 / points=1 / radialDepth=1',
  )
})
