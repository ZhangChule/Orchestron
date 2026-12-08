import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { WORKFLOW_DOM_REF_SELECTORS, createDomRefs } from '../ui/domRefs.js'

const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8')

test('domRefs module declares stable selectors for the workflow shell', () => {
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.logicCatalog, '#logicCatalog')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.virtualCatalog, '#virtualCatalog')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.graphCanvas, '#graphCanvas')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.vmErrorResultsEditor, '#vmErrorResultsEditor')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.returnToCanvas, '#returnToCanvas')
  assert.equal(Object.hasOwn(WORKFLOW_DOM_REF_SELECTORS, 'addLogicNode'), false)
  assert.equal(Object.hasOwn(WORKFLOW_DOM_REF_SELECTORS, 'addVirtualNode'), false)
  assert.equal(Object.hasOwn(WORKFLOW_DOM_REF_SELECTORS, 'logicNodeKind'), false)
  assert.equal(Object.hasOwn(WORKFLOW_DOM_REF_SELECTORS, 'problemsBadge'), false)
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.bottomPanel, '#bottomPanel')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.rightRail, '#rightRail')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.toggleUnityRail, '#toggleUnityRail')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.virtualMachiningCanvas, '#virtualMachiningCanvas')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.virtualDockSession, '#virtualDockSession')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.virtualDockInputArtifact, '#virtualDockInputArtifact')
  assert.equal(WORKFLOW_DOM_REF_SELECTORS.virtualOperatorStepList, '#virtualOperatorStepList')

  const selectors = Object.values(WORKFLOW_DOM_REF_SELECTORS)
  assert.equal(new Set(selectors).size, selectors.length)
})

test('createDomRefs resolves every declared selector against the supplied root', () => {
  const calls = []
  const root = {
    querySelector(selector) {
      calls.push(selector)
      return { selector }
    },
  }

  const refs = createDomRefs(root)

  assert.deepEqual(calls, Object.values(WORKFLOW_DOM_REF_SELECTORS))
  assert.equal(refs.logicCatalog.selector, '#logicCatalog')
  assert.equal(refs.virtualDockContext.selector, '#virtualDockContext')
})

test('app.js consumes domRefs instead of owning the selector table inline', () => {
  assert.match(appSource, /import \{ createDomRefs \} from '\.\/ui\/domRefs\.js'/)
  assert.match(appSource, /const elements = createDomRefs\(document\)/)
  assert.doesNotMatch(appSource, /const elements = \{\s*addLogicNode:/)
})
