import assert from 'node:assert/strict'
import test from 'node:test'

import { arrangeWorkflowNodes } from '../runtime/workflowLayout.js'
import { createIndustrialWorkbenchFixture } from './fixtures/industrialWorkbenchFixture.mjs'

test('arrangeWorkflowNodes packs large demo graphs into the visible canvas width', () => {
  const nodes = [
    { id: 'virtual-a', type: 'virtual' },
    { id: 'condition-a', type: 'logic' },
    { groupId: 'wtc-a', id: 'wtc-a-input', type: 'processInput' },
    { groupId: 'wtc-a', id: 'wtc-a-process', type: 'process' },
    { groupId: 'wtc-a', id: 'wtc-a-output', type: 'processOutput' },
    { id: 'parameter-update-a', type: 'logic' },
    { id: 'virtual-b', type: 'virtual' },
    { id: 'condition-b', type: 'logic' },
    { groupId: 'wtc-b', id: 'wtc-b-input', type: 'processInput' },
    { groupId: 'wtc-b', id: 'wtc-b-process', type: 'process' },
    { groupId: 'wtc-b', id: 'wtc-b-output', type: 'processOutput' },
    { id: 'parameter-update-b', type: 'logic' },
    { id: 'virtual-c', type: 'virtual' },
    { id: 'stop', type: 'logic' },
  ]

  const arranged = arrangeWorkflowNodes(nodes, {
    canvasWidth: 1440,
    groupGap: 150,
    originX: 80,
    processGap: 190,
    unitGap: 260,
  })

  const maxX = Math.max(...arranged.map((node) => node.x))
  assert.ok(maxX <= 1280, `expected max x <= 1280, received ${maxX}`)
  assert.equal(arranged.find((node) => node.id === 'wtc-a-process').x, arranged.find((node) => node.id === 'wtc-a-input').x + 190)
  assert.equal(arranged.find((node) => node.id === 'wtc-a-output').x, arranged.find((node) => node.id === 'wtc-a-input').x + 380)
})

test('arrangeWorkflowNodes keeps the closed-loop demo compact on a narrow canvas', () => {
  const nodes = [
    { id: 'virtual-a', type: 'virtual' },
    { id: 'condition-a', type: 'logic' },
    { groupId: 'wtc-a', id: 'wtc-a-input', type: 'processInput' },
    { groupId: 'wtc-a', id: 'wtc-a-process', type: 'process' },
    { groupId: 'wtc-a', id: 'wtc-a-output', type: 'processOutput' },
    { id: 'parameter-update-a', type: 'logic' },
    { id: 'virtual-b', type: 'virtual' },
    { id: 'condition-b', type: 'logic' },
    { groupId: 'wtc-b', id: 'wtc-b-input', type: 'processInput' },
    { groupId: 'wtc-b', id: 'wtc-b-process', type: 'process' },
    { groupId: 'wtc-b', id: 'wtc-b-output', type: 'processOutput' },
    { id: 'parameter-update-b', type: 'logic' },
    { id: 'virtual-c', type: 'virtual' },
    { id: 'stop', type: 'logic' },
  ]

  const arranged = arrangeWorkflowNodes(nodes, {
    canvasWidth: 960,
    originX: 40,
    originY: 44,
    processGap: 240,
    rowGap: 136,
    unitGap: 220,
  })

  assert.ok(Math.max(...arranged.map((node) => node.x)) <= 740)
  assert.ok(Math.max(...arranged.map((node) => node.y)) <= 620)
})


test('arrangeWorkflowNodes lays out connected workflow from upstream to downstream', () => {
  const nodes = [
    { id: 'virtual-2', type: 'virtual' },
    { id: 'update-1', type: 'logic' },
    { groupId: 'wtc-1', id: 'wtc-1-output', type: 'processOutput' },
    { id: 'virtual-1', type: 'virtual' },
    { groupId: 'wtc-1', id: 'wtc-1-process', type: 'process' },
    { id: 'condition-1', type: 'logic' },
    { groupId: 'wtc-1', id: 'wtc-1-input', type: 'processInput' },
  ]
  const edges = [
    { from: 'virtual-1', to: 'condition-1' },
    { from: 'condition-1', to: 'wtc-1-input' },
    { from: 'wtc-1-output', to: 'update-1' },
    { from: 'update-1', to: 'virtual-2' },
  ]

  const arranged = arrangeWorkflowNodes(nodes, {
    canvasWidth: 1280,
    edges,
    originX: 40,
    originY: 44,
    processGap: 180,
    rowGap: 150,
    unitGap: 220,
  })
  const byId = Object.fromEntries(arranged.map((node) => [node.id, node]))

  assert.ok(byId['virtual-1'].x < byId['condition-1'].x)
  assert.ok(byId['condition-1'].x < byId['wtc-1-input'].x)
  assert.equal(byId['wtc-1-process'].x, byId['wtc-1-input'].x + 180)
  assert.equal(byId['wtc-1-output'].x, byId['wtc-1-input'].x + 360)
  assert.ok(byId['wtc-1-output'].x < byId['update-1'].x)
  assert.ok(byId['update-1'].x < byId['virtual-2'].x || byId['update-1'].y < byId['virtual-2'].y)
})


test('arrangeWorkflowNodes wraps long connected workflows inside the visible canvas width', () => {
  const nodes = Array.from({ length: 9 }, (_item, index) => ({
    id: 'node-' + (index + 1),
    type: index % 2 ? 'logic' : 'virtual',
  }))
  const edges = nodes.slice(0, -1).map((node, index) => ({ from: node.id, to: nodes[index + 1].id }))

  const arranged = arrangeWorkflowNodes(nodes, {
    canvasWidth: 760,
    edges,
    nodeWidth: 220,
    originX: 40,
    originY: 44,
    rowGap: 150,
    unitGap: 220,
  })

  const maxRight = Math.max(...arranged.map((node) => node.x + 220))
  assert.ok(maxRight <= 760 - 40, 'expected arranged nodes to stay inside visible canvas width')
  assert.ok(Math.max(...arranged.map((node) => node.y)) > 44, 'expected long connected workflow to wrap into additional rows')
})

test('industrial workbench fixture lays out its real process group with top-level coordinates', () => {
  const fixture = createIndustrialWorkbenchFixture()
  const inputBeforeArrange = structuredClone(fixture.layout.arrangeInput.nodes)
  const arranged = arrangeWorkflowNodes(fixture.layout.arrangeInput.nodes, {
    canvasWidth: 1600,
    edges: fixture.layout.arrangeInput.edges,
    nodeWidth: 220,
    originX: 40,
    originY: 44,
    processGap: 180,
    rowGap: 150,
    unitGap: 240,
  })
  const byId = Object.fromEntries(arranged.map((node) => [node.id, node]))

  assert.equal(byId['wtc-input-1'].groupId, 'wtc-process-group-1')
  assert.equal(byId['wtc-process-1'].x, byId['wtc-input-1'].x + 180)
  assert.equal(byId['wtc-output-1'].x, byId['wtc-input-1'].x + 360)
  for (const node of arranged) {
    assert.equal(Number.isFinite(node.x), true)
    assert.equal(Number.isFinite(node.y), true)
    assert.equal(Object.hasOwn(node, 'position'), false)
  }
  assert.deepEqual(fixture.layout.arrangeInput.nodes, inputBeforeArrange)
})
