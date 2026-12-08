import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  createDiagnosticsPresentation,
  filterDiagnosticItems,
} from '../ui/diagnosticsPresentation.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

test('diagnostics presentation projects existing runtime, session, result, artifact, and run evidence without mutating it', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.visualization_sessions[0].status = 'invalidated'
  fixture.workflowState.visualization_sessions[0].runtime_warning = 'Unity reported a recoverable runtime error.'
  fixture.workflowState.geometry_artifacts[1].stale = true
  fixture.workflowState.geometry_artifacts[1].stale_reason = 'upstream geometry changed'
  fixture.workflowState.event_log.push({
    event_type: 'visualization_preview_failed',
    node_id: 'vm-wall-error-1',
    summary: 'Unity machining callback was not received.',
    timestamp: '2026-07-13T08:31:10.000Z',
  })
  const before = JSON.parse(JSON.stringify(fixture))

  const view = createDiagnosticsPresentation({
    previewRuntimeStatus: {
      last_runtime_warning: 'RuntimeError: memory access out of bounds',
      node_id: 'vm-wall-error-1',
      status: 'runtime_unstable',
      visualization_session_id: 'visualization-vm-wall-error-1',
    },
    workflowState: fixture.workflowState,
  })

  assert.equal(view.summary.errorCount, 3)
  assert.equal(view.summary.warningCount, 2)
  assert.deepEqual(view.items.map((item) => item.source), [
    'runtime',
    'session',
    'result',
    'artifact',
    'run',
  ])
  assert.deepEqual(view.items[0], {
    detail: 'RuntimeError: memory access out of bounds',
    id: 'runtime:runtime_unstable:visualization-vm-wall-error-1',
    nodeId: 'vm-wall-error-1',
    sessionId: 'visualization-vm-wall-error-1',
    severity: 'error',
    source: 'runtime',
    target: { canvas: true, inspector: true, unity: true },
    titleCode: 'runtime-status',
  })
  assert.deepEqual(fixture, before)
})

test('diagnostics presentation filters existing items by independent source and severity without changing the projection', () => {
  const fixture = createIndustrialWorkbenchFixture()
  fixture.workflowState.node_result_versions.at(-2).stale = true
  fixture.workflowState.node_result_versions.at(-2).stale_reason = 'superseded by current result'
  fixture.workflowState.event_log.push({
    event_type: 'node_warning',
    node_id: 'vm-wall-error-1',
    summary: 'The prediction is stale.',
  })

  const view = createDiagnosticsPresentation({ workflowState: fixture.workflowState })

  assert.deepEqual(
    filterDiagnosticItems(view.items, { severity: 'warning', source: 'result' }).map((item) => item.id),
    ['result:vm-wall-error-1:vm-wall-error-result-v1'],
  )
  assert.deepEqual(
    filterDiagnosticItems(view.items, { severity: 'warning', source: 'run' }).map((item) => item.id),
    ['run:node_warning:vm-wall-error-1:1'],
  )
  assert.equal(filterDiagnosticItems(view.items, { severity: 'error', source: 'result' }).length, 0)
})

test('diagnostics presentation records a failed workflow as existing run evidence but not a busy runtime as a problem', () => {
  const view = createDiagnosticsPresentation({
    previewRuntimeStatus: { status: 'busy' },
    workflowState: { event_log: [], status: 'failed' },
  })

  assert.deepEqual(view.items, [{
    detail: 'failed',
    id: 'run:workflow-status:failed',
    nodeId: null,
    sessionId: null,
    severity: 'error',
    source: 'run',
    target: { canvas: false, inspector: false, unity: false },
    titleCode: 'workflow-status',
  }])
})

test('diagnostics presentation exposes an existing runtime guard reason without inferring Unity readiness', () => {
  const view = createDiagnosticsPresentation({
    previewRuntimeStatus: {
      block_reason: 'runtime_faulted_requires_explicit_recovery',
      current_session_id: 'visualization-vm-wall-error-1',
      node_id: 'vm-wall-error-1',
      status: 'runtime_unstable',
    },
  })

  assert.deepEqual(view.items, [{
    detail: 'runtime_faulted_requires_explicit_recovery',
    id: 'runtime:runtime_unstable:visualization-vm-wall-error-1',
    nodeId: 'vm-wall-error-1',
    sessionId: 'visualization-vm-wall-error-1',
    severity: 'error',
    source: 'runtime',
    target: { canvas: true, inspector: true, unity: true },
    titleCode: 'runtime-status',
  }])
})

test('diagnostics presentation projects a blocked technical shortcut as a read-only guard item', () => {
  const view = createDiagnosticsPresentation({
    technicalPreviewShortcut: {
      nodeId: 'vm-wall-error-1',
      reason: 'preview-permission-unconfirmed',
      sessionId: 'visualization-vm-wall-error-1',
      terminalState: 'guard-rejected',
    },
  })

  assert.deepEqual(view.items, [{
    detail: 'preview-permission-unconfirmed',
    id: 'runtime:technical-guard:vm-wall-error-1:visualization-vm-wall-error-1',
    nodeId: 'vm-wall-error-1',
    sessionId: 'visualization-vm-wall-error-1',
    severity: 'warning',
    source: 'runtime',
    target: { canvas: true, inspector: true, unity: true },
    titleCode: 'guard-reason',
  }])
})
