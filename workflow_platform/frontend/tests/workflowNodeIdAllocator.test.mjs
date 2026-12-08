import assert from 'node:assert/strict'
import test from 'node:test'

import {
  allocateWorkflowNodeId,
  rebaseWorkflowNodeIdCounter,
} from '../runtime/workflowNodeIdAllocator.js'

test('restored graph rebases the local ID counter without changing existing identities', () => {
  const nodes = [
    { id: 'virtual-machining-1', type: 'virtual' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-input', type: 'processInput' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-process', type: 'process' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-output', type: 'processOutput' },
    { id: 'parameter-update-11', type: 'logic' },
  ]

  const counter = rebaseWorkflowNodeIdCounter(nodes, 1)

  assert.equal(counter, 12)
  assert.deepEqual(nodes, [
    { id: 'virtual-machining-1', type: 'virtual' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-input', type: 'processInput' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-process', type: 'process' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-output', type: 'processOutput' },
    { id: 'parameter-update-11', type: 'logic' },
  ])
})

test('node ID allocation skips restored atomic and process-group identities', () => {
  const nodes = [
    { id: 'virtual-machining-1', type: 'virtual' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-input', type: 'processInput' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-process', type: 'process' },
    { groupId: 'wall-thickness-compensation-8', id: 'wall-thickness-compensation-8-output', type: 'processOutput' },
  ]

  assert.deepEqual(allocateWorkflowNodeId(nodes, 'virtual-machining', 1), {
    id: 'virtual-machining-2',
    nextCounter: 3,
  })
  assert.deepEqual(allocateWorkflowNodeId(nodes, 'wall-thickness-compensation', 8), {
    id: 'wall-thickness-compensation-9',
    nextCounter: 10,
  })
})
