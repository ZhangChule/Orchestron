import assert from 'node:assert/strict'
import test from 'node:test'

import { createVmErrorResultAnalysis } from '../ui/vmErrorResultAnalysis.js'
import {
  VM_ERROR_DEFAULT_COLUMNS,
  VM_ERROR_OPTIONAL_COLUMNS,
  createVmErrorResultsEditorView,
} from '../ui/resultsEditorView.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

function nodeById(fixture, nodeId) {
  return fixture.graph.nodes.find((node) => node.id === nodeId)
}

function analysisFor(fixture) {
  return createVmErrorResultAnalysis({
    vmNode: nodeById(fixture, fixture.vm.nodeId),
    workflowState: fixture.workflowState,
  })
}

test('Results editor keeps the current VM table compact until optional prediction fields are requested', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const analysis = analysisFor(fixture)

  const compact = createVmErrorResultsEditorView({ analysis })
  const expanded = createVmErrorResultsEditorView({ analysis, showOptionalColumns: true })

  assert.deepEqual(VM_ERROR_DEFAULT_COLUMNS.map((column) => column.key), [
    'pointId',
    'xMm',
    'yMm',
    'zMm',
    'designSurfaceErrorMm',
  ])
  assert.equal(
    VM_ERROR_DEFAULT_COLUMNS.find((column) => column.key === 'zMm').labelKey,
    'results.column.zMmBackendPrediction',
  )
  assert.deepEqual(VM_ERROR_OPTIONAL_COLUMNS.map((column) => column.key), [
    'executionSurfaceErrorMm',
    'computedActualThicknessMm',
    'executionRadialDepthMm',
    'stiffnessNPerMm',
  ])
  assert.equal(compact.kind, 'vm-error-results')
  assert.equal(compact.nodeId, fixture.vm.nodeId)
  assert.equal(compact.availability, 'available')
  assert.equal(compact.canExport, true)
  assert.deepEqual(compact.columns.map((column) => column.key), VM_ERROR_DEFAULT_COLUMNS.map((column) => column.key))
  assert.deepEqual(expanded.columns.map((column) => column.key), [
    ...VM_ERROR_DEFAULT_COLUMNS.map((column) => column.key),
    ...VM_ERROR_OPTIONAL_COLUMNS.map((column) => column.key),
  ])
  assert.equal(compact.rows[0].pointId, 'wall-point-001')
  assert.equal(compact.rows[0].executionSurfaceErrorMm, 0.12)
  assert.notEqual(compact.rows, analysis.rows)
})

test('Results editor keeps metadata-only and stale prediction states distinct from export availability', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const vmNode = nodeById(fixture, fixture.vm.nodeId)
  delete fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints

  const metadataOnly = createVmErrorResultsEditorView({ analysis: analysisFor(fixture) })
  assert.equal(metadataOnly.availability, 'metadata-only')
  assert.equal(metadataOnly.canExport, false)
  assert.deepEqual(metadataOnly.rows, [])

  fixture.workflowState.node_results[vmNode.id].result.wallErrorPoints = [{
    design_surface_error: 0.04,
    id: 'stale-point',
  }]
  fixture.workflowState.node_result_versions.at(-1).stale = true
  fixture.workflowState.node_result_versions.at(-1).stale_reason = 'upstream changed'
  const stale = createVmErrorResultsEditorView({ analysis: analysisFor(fixture) })

  assert.equal(stale.availability, 'stale')
  assert.equal(stale.canExport, true)
  assert.equal(stale.isStale, true)
  assert.equal(stale.staleReason, 'upstream changed')
})
