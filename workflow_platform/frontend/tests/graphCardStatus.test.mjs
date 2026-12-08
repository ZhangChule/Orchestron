import assert from 'node:assert/strict'
import test from 'node:test'

import { graphCardStatusDescriptor } from '../ui/graphCardStatus.js'

test('graph card status descriptor reserves a neutral slot when no runtime status exists', () => {
  assert.deepEqual(graphCardStatusDescriptor(null), {
    labelKey: 'canvas.cardStatus.notRun',
    tone: 'neutral',
  })
})

test('graph card status descriptor distinguishes result availability from Unity runtime stability', () => {
  assert.deepEqual(graphCardStatusDescriptor('ready'), {
    labelKey: 'canvas.cardStatus.resultAvailable',
    tone: 'info',
  })
  assert.deepEqual(graphCardStatusDescriptor('ready_for_next_preview'), {
    labelKey: 'canvas.cardStatus.previewRequestable',
    tone: 'info',
  })
  assert.deepEqual(graphCardStatusDescriptor('invalidated'), {
    labelKey: 'canvas.cardStatus.invalidated',
    tone: 'danger',
  })
})

test('graph card status descriptor treats previewing as running and distinguishes failures from invalidation', () => {
  assert.deepEqual(graphCardStatusDescriptor('previewing'), {
    labelKey: 'canvas.cardStatus.running',
    tone: 'info',
  })
  assert.deepEqual(graphCardStatusDescriptor('failed'), {
    labelKey: 'canvas.cardStatus.failure',
    tone: 'danger',
  })
  assert.deepEqual(graphCardStatusDescriptor('error'), {
    labelKey: 'canvas.cardStatus.failure',
    tone: 'danger',
  })
  assert.deepEqual(graphCardStatusDescriptor('runtime_unstable'), {
    labelKey: 'canvas.cardStatus.runtimeUnstable',
    tone: 'danger',
  })
})
