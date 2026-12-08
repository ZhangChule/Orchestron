import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  TECHNICAL_PREVIEW_ACTION_IDS,
  createTechnicalPreviewPlan,
  runTechnicalPreviewOrchestration,
} from '../ui/technicalPreviewShortcut.js'

function readyContext(overrides = {}) {
  return {
    guard: { allowed: true },
    latestPrediction: { available: true },
    ...overrides,
  }
}

test('legacy technical preview plan uses the current Unity Build command path without standalone cloud commands', () => {
  const context = readyContext()
  const before = structuredClone(context)

  const plan = createTechnicalPreviewPlan(context)

  assert.equal(plan.allowed, true)
  assert.equal(plan.reason, null)
  assert.deepEqual(plan.actions, [
    'validate-current-result',
    'prepare-scene',
    'start-machining',
    'wait-for-completed',
    'capture-tridexel',
    'report-terminal-state',
  ])
  assert.deepEqual(plan.actions, TECHNICAL_PREVIEW_ACTION_IDS)
  assert.equal(plan.terminalState, null)
  assert.deepEqual(context, before)
})

test('operation-v1 technical preview plan adds the Unity SceneInputReady gate before machining', () => {
  const plan = createTechnicalPreviewPlan(readyContext({ bridgeMode: 'operation-v1' }))

  assert.deepEqual(plan.actions, [
    'validate-current-result',
    'prepare-scene',
    'await-scene-input-ready',
    'start-machining',
    'wait-for-completed',
    'capture-tridexel',
    'report-terminal-state',
  ])
})

test('technical preview plan rejects a VM without a latest available prediction before any command', () => {
  const plan = createTechnicalPreviewPlan(readyContext({ latestPrediction: { available: false } }))

  assert.deepEqual(plan, {
    actions: [],
    allowed: false,
    reason: 'no-latest-prediction',
    terminalState: 'guard-rejected',
  })
})

test('technical preview plan preserves the existing initial guard rejection before any command', () => {
  const plan = createTechnicalPreviewPlan(readyContext({
    guard: { allowed: false, reason: 'runtime-unstable' },
  }))

  assert.deepEqual(plan, {
    actions: [],
    allowed: false,
    reason: 'runtime-unstable',
    terminalState: 'guard-rejected',
  })
})

for (const interruption of ['warning', 'invalidated', 'timeout']) {
  test(`technical preview plan stops all subsequent actions after ${interruption}`, () => {
    const plan = createTechnicalPreviewPlan(readyContext({ interruption }))

    assert.deepEqual(plan, {
      actions: [],
      allowed: false,
      reason: interruption,
      terminalState: interruption,
    })
  })
}

test('technical preview plan reports captured artifact without claiming Unity idle or scheduling another preview', () => {
  const plan = createTechnicalPreviewPlan(readyContext({ artifactCaptured: true }))

  assert.deepEqual(plan, {
    actions: [],
    allowed: false,
    reason: null,
    terminalState: 'artifact-captured-unconfirmed-idle',
  })
  assert.doesNotMatch(JSON.stringify(plan), /second|next-preview|stable|ready/i)
})

test('technical preview orchestration sends no existing handler after its initial guard rejection', async () => {
  const calls = []
  const result = await runTechnicalPreviewOrchestration({
    plan: createTechnicalPreviewPlan(readyContext({ guard: { allowed: false, reason: 'runtime-unstable' } })),
    prepareScene: async () => calls.push('prepare-scene'),
    startMachining: async () => calls.push('start-machining'),
  })

  assert.deepEqual(calls, [])
  assert.deepEqual(result, {
    evidence: 'guard-rejected',
    reason: 'runtime-unstable',
    stage: 'validate-current-result',
    terminalState: 'guard-rejected',
  })
})

test('technical preview orchestration stops after a warning from scene preparation without starting machining', async () => {
  const calls = []
  const stages = []
  let interrupted = false
  const result = await runTechnicalPreviewOrchestration({
    interruption: () => (interrupted ? 'warning' : null),
    onStage: (stage, evidence) => stages.push([stage, evidence]),
    plan: createTechnicalPreviewPlan(readyContext()),
    prepareScene: async ({ onStage }) => {
      calls.push('prepare-scene')
      onStage('prepare-scene', 'command-sent-unconfirmed')
      interrupted = true
      return true
    },
    startMachining: async () => calls.push('start-machining'),
  })

  assert.deepEqual(calls, ['prepare-scene'])
  assert.deepEqual(stages, [
    ['validate-current-result', 'validated'],
    ['prepare-scene', 'command-sent-unconfirmed'],
  ])
  assert.deepEqual(result, {
    evidence: 'warning',
    reason: null,
    stage: 'prepare-scene',
    terminalState: 'warning',
  })
})

test('technical preview orchestration stops after an invalidated scene preparation without starting machining', async () => {
  const calls = []
  let interrupted = false
  const result = await runTechnicalPreviewOrchestration({
    interruption: () => (interrupted ? 'invalidated' : null),
    plan: createTechnicalPreviewPlan(readyContext()),
    prepareScene: async () => {
      calls.push('prepare-scene')
      interrupted = true
      return true
    },
    startMachining: async () => calls.push('start-machining'),
  })

  assert.deepEqual(calls, ['prepare-scene'])
  assert.deepEqual(result, {
    evidence: 'invalidated',
    reason: null,
    stage: 'prepare-scene',
    terminalState: 'invalidated',
  })
})

test('technical preview orchestration stops if the selected VM changes during scene preparation', async () => {
  const calls = []
  const result = await runTechnicalPreviewOrchestration({
    plan: createTechnicalPreviewPlan(readyContext()),
    prepareScene: async () => {
      calls.push('prepare-scene')
      return true
    },
    startMachining: async () => calls.push('start-machining'),
    targetStillMatches: () => false,
  })

  assert.deepEqual(calls, ['prepare-scene'])
  assert.deepEqual(result, {
    evidence: 'guard-rejected',
    reason: 'selection-changed',
    stage: 'validate-current-result',
    terminalState: 'guard-rejected',
  })
})

test('technical preview orchestration passes the local prepared context to machining without persisting it', async () => {
  const prepared = {
    bridge: { mode: 'operation-v1' },
    operation: { operation_id: 'op-1' },
  }
  let receivedPrepared = null

  await runTechnicalPreviewOrchestration({
    artifactCaptured: true,
    plan: createTechnicalPreviewPlan(readyContext({ bridgeMode: 'operation-v1' })),
    prepareScene: async () => prepared,
    startMachining: async ({ prepared: nextPrepared }) => {
      receivedPrepared = nextPrepared
      return true
    },
  })

  assert.equal(receivedPrepared, prepared)
})

test('technical preview orchestration preserves callback and captured-artifact evidence without a second preview', async () => {
  const calls = []
  const result = await runTechnicalPreviewOrchestration({
    artifactCaptured: () => true,
    plan: createTechnicalPreviewPlan(readyContext()),
    prepareScene: async () => {
      calls.push('prepare-scene')
      return true
    },
    startMachining: async () => {
      calls.push('start-machining')
      return true
    },
  })

  assert.deepEqual(calls, ['prepare-scene', 'start-machining'])
  assert.deepEqual(result, {
    evidence: 'artifact-captured-unconfirmed-idle',
    reason: null,
    stage: 'report-terminal-state',
    terminalState: 'artifact-captured-unconfirmed-idle',
  })
})

test('technical preview orchestration stops capture reporting after a machining timeout', async () => {
  const calls = []
  let timedOut = false
  const result = await runTechnicalPreviewOrchestration({
    interruption: () => (timedOut ? 'timeout' : null),
    plan: createTechnicalPreviewPlan(readyContext()),
    prepareScene: async () => {
      calls.push('prepare-scene')
      return true
    },
    startMachining: async () => {
      calls.push('start-machining')
      timedOut = true
      return false
    },
  })

  assert.deepEqual(calls, ['prepare-scene', 'start-machining'])
  assert.deepEqual(result, {
    evidence: 'timeout',
    reason: null,
    stage: 'wait-for-completed',
    terminalState: 'timeout',
  })
})
