import assert from 'node:assert/strict'
import test from 'node:test'

import { nextInspectorTabId } from '../ui/inspectorTabNavigation.js'

const tabs = ['overview', 'input', 'process', 'output']

test('Inspector tab navigation wraps with horizontal arrow keys', () => {
  assert.equal(nextInspectorTabId(tabs, 'input', 'ArrowRight'), 'process')
  assert.equal(nextInspectorTabId(tabs, 'input', 'ArrowLeft'), 'overview')
  assert.equal(nextInspectorTabId(tabs, 'output', 'ArrowRight'), 'overview')
  assert.equal(nextInspectorTabId(tabs, 'overview', 'ArrowLeft'), 'output')
})

test('Inspector tab navigation supports Home and End without hijacking unrelated keys', () => {
  assert.equal(nextInspectorTabId(tabs, 'process', 'Home'), 'overview')
  assert.equal(nextInspectorTabId(tabs, 'input', 'End'), 'output')
  assert.equal(nextInspectorTabId(tabs, 'input', 'Enter'), null)
})
