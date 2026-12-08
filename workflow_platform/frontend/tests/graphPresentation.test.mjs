import assert from 'node:assert/strict'
import test from 'node:test'

import { createGraphDisplayIdentity, createGraphPresentation } from '../ui/graphPresentation.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function presentationForFixture(fixture, selection = fixture.selection) {
  return createGraphPresentation({
    edges: fixture.graph.edges,
    nodes: fixture.graph.nodes,
    selection,
    statusByNodeId: {
      'vm-wall-error-1': 'ready',
      'wtc-process-1': 'ready',
    },
  })
}

test('graph presentation is idempotent and never mutates the persisted graph inputs', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const originalGraph = clone(fixture.graph)
  const originalSelection = clone(fixture.selection)

  const first = presentationForFixture(fixture)
  const second = presentationForFixture(fixture)

  assert.deepEqual(first, second)
  assert.deepEqual(fixture.graph, originalGraph)
  assert.deepEqual(fixture.selection, originalSelection)
  for (const node of fixture.graph.nodes) {
    assert.equal(Object.hasOwn(node, 'cardId'), false)
    assert.equal(Object.hasOwn(node, 'presentation'), false)
  }
})

test('graph presentation replaces the real three-node process group with one canonical process card', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const presentation = presentationForFixture(fixture)
  const processCards = presentation.cards.filter((card) => card.kind === 'process-group')

  assert.equal(processCards.length, 1)
  assert.deepEqual(processCards[0], {
    action: { preserveBottomPanelTab: true, targetId: 'wtc-process-1', type: 'inspect-node' },
    canonicalNodeId: 'wtc-process-1',
    geometry: { height: 124, width: 220 },
    id: 'process-group:wtc-process-group-1',
    kind: 'process-group',
    memberNodeIds: ['wtc-input-1', 'wtc-process-1', 'wtc-output-1'],
    microflow: [
      { action: { tab: 'input', type: 'select-inspector-tab' }, id: 'input', label: 'Input' },
      { action: { tab: 'process', type: 'select-inspector-tab' }, id: 'process', label: 'Process' },
      { action: { tab: 'output', type: 'select-inspector-tab' }, id: 'output', label: 'Output' },
    ],
    ports: {
      input: { id: 'input', nodeId: 'wtc-input-1', side: 'left' },
      output: { id: 'output', nodeId: 'wtc-output-1', side: 'right' },
    },
    position: { x: 430, y: 160 },
    status: 'ready',
    summary: 'Input → Process → Output',
    title: 'Wall thickness compensation',
    track: 'process',
  })
  assert.equal(presentation.canonicalNodeIdByCardId['process-group:wtc-process-group-1'], 'wtc-process-1')
  assert.equal(presentation.selectedCardId, 'process-group:wtc-process-group-1')
  assert.equal(presentation.selectedCanonicalNodeId, 'wtc-process-1')
})

test('graph presentation hides internal edges and maps external group edges onto the composite ports', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const presentation = presentationForFixture(fixture)

  assert.deepEqual(presentation.edges, [
    {
      id: 'edge:0',
      realEdgeIndex: 0,
      sourceCardId: 'node:logic-quality-gate-1',
      sourceNodeId: 'logic-quality-gate-1',
      sourcePort: 'output',
      targetCardId: 'process-group:wtc-process-group-1',
      targetNodeId: 'wtc-input-1',
      targetPort: 'input',
    },
    {
      id: 'edge:3',
      realEdgeIndex: 3,
      sourceCardId: 'process-group:wtc-process-group-1',
      sourceNodeId: 'wtc-output-1',
      sourcePort: 'output',
      targetCardId: 'node:vm-upstream-1',
      targetNodeId: 'vm-upstream-1',
      targetPort: 'input',
    },
    {
      id: 'edge:4',
      realEdgeIndex: 4,
      sourceCardId: 'node:vm-upstream-1',
      sourceNodeId: 'vm-upstream-1',
      sourcePort: 'output',
      targetCardId: 'node:vm-wall-error-1',
      targetNodeId: 'vm-wall-error-1',
      targetPort: 'input',
    },
  ])
  assert.equal(presentation.edges.some((edge) => edge.sourceNodeId === 'wtc-input-1' || edge.targetNodeId === 'wtc-process-1'), false)
})

test('legacy process member selection retains its raw id while exposing the canonical microflow target', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const persistedSelection = { selectedNodeId: 'wtc-input-1' }
  const presentation = presentationForFixture(fixture, persistedSelection)
  const processCard = presentation.cards.find((card) => card.kind === 'process-group')
  const logicCard = presentation.cards.find((card) => card.canonicalNodeId === 'logic-quality-gate-1')
  const virtualCard = presentation.cards.find((card) => card.canonicalNodeId === 'vm-wall-error-1')

  assert.equal(logicCard.kind, 'logic')
  assert.equal(virtualCard.kind, 'virtual')
  assert.deepEqual(logicCard.geometry, processCard.geometry)
  assert.deepEqual(virtualCard.geometry, processCard.geometry)
  assert.equal(presentation.selectedCanonicalNodeId, 'wtc-process-1')
  assert.equal(presentation.selectedCardId, processCard.id)
  assert.deepEqual(persistedSelection, { selectedNodeId: 'wtc-input-1' })
  assert.deepEqual(processCard.microflow.map((item) => item.action), [
    { tab: 'input', type: 'select-inspector-tab' },
    { tab: 'process', type: 'select-inspector-tab' },
    { tab: 'output', type: 'select-inspector-tab' },
  ])
})

test('graph presentation prefers live top-level coordinates over a legacy nested position', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const process = fixture.graph.nodes.find((node) => node.id === 'wtc-process-1')
  process.x = 530
  process.y = 260
  process.position = { x: 12, y: 24 }

  const presentation = presentationForFixture(fixture)
  const processCard = presentation.cards.find((card) => card.canonicalNodeId === process.id)

  assert.deepEqual(processCard.position, { x: 530, y: 260 })
})

test('graph presentation does not render legacy nested position when live coordinates are absent', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const process = fixture.graph.nodes.find((node) => node.id === 'wtc-process-1')
  delete process.x
  delete process.y
  process.position = { x: 530, y: 260 }

  const presentation = presentationForFixture(fixture)
  const processCard = presentation.cards.find((card) => card.canonicalNodeId === process.id)

  assert.deepEqual(processCard.position, { x: 0, y: 0 })
})

test('display identity follows the current visible Canvas cards after a demo node is removed', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const removedNodeId = 'logic-quality-gate-1'
  const nodes = fixture.graph.nodes.filter((node) => node.id !== removedNodeId)
  const edges = fixture.graph.edges.filter((edge) => edge.from !== removedNodeId && edge.to !== removedNodeId)

  const identityByNodeId = createGraphDisplayIdentity({ edges, nodes })

  assert.deepEqual(identityByNodeId['wtc-process-1'], {
    canonicalNodeId: 'wtc-process-1',
    ordinal: '#1',
    title: 'Wall thickness compensation',
  })
  assert.deepEqual(identityByNodeId['wtc-input-1'], identityByNodeId['wtc-process-1'])
  assert.deepEqual(identityByNodeId['vm-upstream-1'], {
    canonicalNodeId: 'vm-upstream-1',
    ordinal: '#2',
    title: 'VM A · upstream',
  })
  assert.deepEqual(identityByNodeId['vm-wall-error-1'], {
    canonicalNodeId: 'vm-wall-error-1',
    ordinal: '#3',
    title: 'VM B · wall-error prediction',
  })
})

test('Canvas identity follows visible graph dependency order when a downstream VM was added before its Logic node', () => {
  const nodes = [
    { id: 'virtual-machining-10', label: 'virtual-machining-10', type: 'virtual' },
    { id: 'parameter-update-11', label: 'parameter-update-11', logicKind: 'parameter-update', type: 'logic' },
  ]
  const edges = [{ from: 'parameter-update-11', to: 'virtual-machining-10' }]

  const presentation = createGraphPresentation({ edges, nodes })
  const identityByNodeId = createGraphDisplayIdentity({ edges, nodes })

  assert.deepEqual(presentation.cards.map((card) => card.canonicalNodeId), [
    'parameter-update-11',
    'virtual-machining-10',
  ])
  assert.equal(identityByNodeId['parameter-update-11'].ordinal, '#1')
  assert.equal(identityByNodeId['virtual-machining-10'].ordinal, '#2')
})
