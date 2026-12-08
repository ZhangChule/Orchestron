import assert from 'node:assert/strict'
import test from 'node:test'

import { graphCardStatusDescriptor } from '../ui/graphCardStatus.js'
import { createGraphPresentation } from '../ui/graphPresentation.js'
import { graphRuntimeStatusByNodeId } from '../ui/graphRuntimeStatus.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

test('runtime status projection recognizes completed WTC and Logic results without a top-level status', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const workflowState = {
    node_result_versions: [
      { node_id: 'wtc-process-1', node_result_version_id: 'wtc-result-1', stale: false },
      { node_id: 'logic-quality-gate-1', node_result_version_id: 'logic-result-1', stale: false },
    ],
    node_results: {
      'logic-quality-gate-1': { ok: true },
      'wtc-process-1': { ok: true, raw_response: { status: 'succeeded' } },
    },
  }

  const statusByNodeId = graphRuntimeStatusByNodeId(workflowState)
  const presentation = createGraphPresentation({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    selection: fixture.selection,
    statusByNodeId,
  })

  assert.equal(statusByNodeId['wtc-process-1'], 'succeeded')
  assert.equal(statusByNodeId['logic-quality-gate-1'], 'succeeded')
  assert.equal(presentation.cards.find((card) => card.canonicalNodeId === 'wtc-process-1')?.status, 'succeeded')
  assert.equal(presentation.cards.find((card) => card.canonicalNodeId === 'logic-quality-gate-1')?.status, 'succeeded')
  assert.deepEqual(graphCardStatusDescriptor(statusByNodeId['wtc-process-1']), {
    labelKey: 'canvas.cardStatus.completed',
    tone: 'success',
  })
})

test('runtime status projection keeps failure and stale evidence ahead of a successful envelope', () => {
  const statusByNodeId = graphRuntimeStatusByNodeId({
    node_result_versions: [
      { node_id: 'failed-node', node_result_version_id: 'failed-result', stale: false },
      { node_id: 'stale-node', node_result_version_id: 'stale-result', stale: true },
    ],
    node_results: {
      'failed-node': { ok: true, raw_response: { status: 'succeeded' }, status: 'failed' },
      'stale-node': { ok: true, raw_response: { status: 'succeeded' } },
    },
  })

  assert.equal(statusByNodeId['failed-node'], 'failed')
  assert.equal(statusByNodeId['stale-node'], 'stale')
})

test('runtime status projection keeps the existing virtual-session status overlay', () => {
  const statusByNodeId = graphRuntimeStatusByNodeId({
    node_result_versions: [{ node_id: 'virtual-1', node_result_version_id: 'virtual-result', stale: false }],
    node_results: { 'virtual-1': { ok: true } },
    visualization_sessions: [{ status: 'ready', virtual_node_id: 'virtual-1' }],
  })

  assert.equal(statusByNodeId['virtual-1'], 'ready')
})
