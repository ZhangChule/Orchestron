import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { bindEventHandlers, bindWorkflowEventController } from '../ui/eventBindingController.js'
import { createWorkbenchCommandDescriptors } from '../ui/workbenchShellView.js'

const controllerSource = readFileSync(new URL('../ui/eventBindingController.js', import.meta.url), 'utf8')

function target(name) {
  const listeners = []
  return {
    name,
    listeners,
    addEventListener(type, handler, options) { listeners.push({ type, handler, options }) },
    removeEventListener(type, handler, options) {
      const index = listeners.findIndex((entry) => entry.type === type && entry.handler === handler && entry.options === options)
      if (index >= 0) listeners.splice(index, 1)
    },
  }
}

test('bindEventHandlers binds declared events and returns cleanup', () => {
  const button = target('button')
  let count = 0
  const cleanup = bindEventHandlers([
    { target: button, type: 'click', handler: () => { count += 1 } },
    { target: null, type: 'click', handler: () => { count += 10 } },
  ])

  assert.equal(button.listeners.length, 1)
  button.listeners[0].handler()
  assert.equal(count, 1)
  cleanup()
  assert.equal(button.listeners.length, 0)
})

test('bindWorkflowEventController wires shell command, virtual dock, canvas, and menu events', () => {
  const bottomTab = target('bottomTab')
  bottomTab.dataset = { bottomTab: 'events' }
  const languageZh = target('languageZh')
  languageZh.dataset = { languageOption: 'zh' }
  const languageEn = target('languageEn')
  languageEn.dataset = { languageOption: 'en' }
  const statusLanguageControl = target('statusLanguageControl')
  statusLanguageControl.open = true
  const doc = target('document')
  doc.querySelectorAll = (selector) => {
    if (selector === '[data-bottom-tab]') return [bottomTab]
    if (selector === '[data-language-option]') return [languageZh, languageEn]
    return []
  }
  const win = target('window')
  const elements = {
    addLogicNode: target('addLogicNode'),
    addVirtualNode: target('addVirtualNode'),
    apiBase: target('apiBase'),
    clearLinks: target('clearLinks'),
    exportRunSnapshot: target('exportRunSnapshot'),
    exportTriDexelImage: target('exportTriDexelImage'),
    graphCanvas: target('graphCanvas'),
    importRunSnapshot: target('importRunSnapshot'),
    importTriDexelArtifact: target('importTriDexelArtifact'),
    statusLanguageControl,
    loadClosedLoopDemo: target('loadClosedLoopDemo'),
    loadManifest: target('loadManifest'),
    loadTriDexelExportDemo: target('loadTriDexelExportDemo'),
    loadVirtualMachining: target('loadVirtualMachining'),
    loadVirtualScene: target('loadVirtualScene'),
    logicNodeKind: { value: 'condition' },
    menuClearLinks: target('menuClearLinks'),
    menuConfigure: target('menuConfigure'),
    menuDeleteNode: target('menuDeleteNode'),
    menuOpenApp: target('menuOpenApp'),
    menuRun: target('menuRun'),
    nodeDialog: target('nodeDialog'),
    nodeMenu: { contains: () => false },
    openNodeConfig: target('openNodeConfig'),
    openStandalone: target('openStandalone'),
    reloadVirtualRuntime: target('reloadVirtualRuntime'),
    resetLayout: target('resetLayout'),
    resetVirtualScene: target('resetVirtualScene'),
    runFromSelected: target('runFromSelected'),
    runWorkflow: target('runWorkflow'),
    sendVirtualResult: target('sendVirtualResult'),
    snapshotImportFile: target('snapshotImportFile'),
    toggleBottomPanel: target('toggleBottomPanel'),
    triDexelArtifactImportFile: target('triDexelArtifactImportFile'),
  }
  const calls = []
  const handlers = new Proxy({}, {
    get: (_target, prop) => (...args) => { calls.push([String(prop), ...args]) },
  })

  const cleanup = bindWorkflowEventController({
    elements,
    document: doc,
    window: win,
    handlers,
    commandDescriptors: createWorkbenchCommandDescriptors(),
  })

  elements.runWorkflow.listeners.find((entry) => entry.type === 'click').handler()
  bottomTab.listeners.find((entry) => entry.type === 'click').handler()
  elements.graphCanvas.listeners.find((entry) => entry.type === 'dragover').handler({ preventDefault: () => calls.push(['preventDefault']) })
  doc.listeners.find((entry) => entry.type === 'click').handler({ target: {} })
  languageEn.listeners.find((entry) => entry.type === 'click').handler()

  assert.deepEqual(calls.slice(0, 4).map((entry) => entry[0]), [
    'runWorkflowAll',
    'selectBottomPanel',
    'preventDefault',
    'hideNodeMenu',
  ])
  assert.equal(elements.addLogicNode.listeners.length, 0)
  assert.equal(elements.addVirtualNode.listeners.length, 0)
  assert.deepEqual(calls.at(-1), ['changeLanguage', 'en'])
  assert.equal(statusLanguageControl.open, false)
  assert.equal(win.listeners.some((entry) => entry.type === 'resize'), true)
  cleanup()
  assert.equal(elements.runWorkflow.listeners.length, 0)
  assert.equal(bottomTab.listeners.length, 0)
  assert.equal(win.listeners.length, 0)
})


test('bottom panel toggle does not receive the click event as forceCollapsed', () => {
  const toggleButton = target('toggleBottomPanel')
  const doc = target('document')
  doc.querySelectorAll = () => []
  const received = []
  bindWorkflowEventController({
    elements: { toggleBottomPanel: toggleButton },
    document: doc,
    window: target('window'),
    handlers: {
      toggleBottomPanel: (...args) => received.push(args),
    },
  })

  const clickEvent = { type: 'click' }
  toggleButton.listeners.find((entry) => entry.type === 'click').handler(clickEvent)

  assert.deepEqual(received, [[]])
})

test('Unity rail toggle does not receive the click event as forceCollapsed', () => {
  const toggleButton = target('toggleUnityRail')
  const doc = target('document')
  doc.querySelectorAll = () => []
  const received = []
  bindWorkflowEventController({
    elements: { toggleUnityRail: toggleButton },
    document: doc,
    window: target('window'),
    handlers: {
      toggleUnityRail: (...args) => received.push(args),
    },
  })

  const clickBinding = toggleButton.listeners.find((entry) => entry.type === 'click')
  assert.ok(clickBinding)
  clickBinding.handler({ type: 'click' })

  assert.deepEqual(received, [[]])
})

test('technical preview shortcut routes through its dedicated orchestration handler only', () => {
  const shortcut = target('runTechnicalPreviewShortcut')
  const doc = target('document')
  doc.querySelectorAll = () => []
  const calls = []

  bindWorkflowEventController({
    elements: { runTechnicalPreviewShortcut: shortcut },
    document: doc,
    window: target('window'),
    handlers: {
      runTechnicalPreviewShortcut: () => calls.push('runTechnicalPreviewShortcut'),
    },
  })

  shortcut.listeners.find((entry) => entry.type === 'click').handler()

  assert.deepEqual(calls, ['runTechnicalPreviewShortcut'])
})

test('bindWorkflowEventController does not bind removed Activity Bar entries', () => {
  const nodes = target('nodesActivity')
  nodes.dataset = { workbenchActivity: 'nodes' }
  const run = target('runActivity')
  run.dataset = { workbenchActivity: 'run' }
  const artifacts = target('artifactsActivity')
  artifacts.dataset = { workbenchActivity: 'artifacts' }
  const problems = target('problemsActivity')
  problems.dataset = { workbenchActivity: 'problems' }
  const results = target('resultsActivity')
  results.dataset = { workbenchActivity: 'results' }
  results.disabled = true
  results.getAttribute = (name) => name === 'aria-disabled' ? 'true' : null
  const activityEntries = [nodes, run, artifacts, problems, results]
  const doc = target('document')
  doc.querySelectorAll = (selector) => {
    if (selector === '[data-bottom-tab]') return []
    if (selector === '[data-workbench-activity]') return activityEntries
    return []
  }
  bindWorkflowEventController({
    document: doc,
    window: target('window'),
    handlers: {
      activateWorkbenchActivity: () => assert.fail('Activity Bar handler must not be called'),
    },
  })

  for (const entry of [nodes, run, artifacts, problems, results]) {
    assert.equal(entry.listeners.some((listener) => listener.type === 'click'), false)
  }
})

test('bindWorkflowEventController maps every supplied shell descriptor to its declared handler', () => {
  const commandDescriptors = createWorkbenchCommandDescriptors()
  const elements = Object.fromEntries(commandDescriptors.map((command) => [command.elementKey, target(command.elementKey)]))
  const doc = target('document')
  doc.querySelectorAll = () => []
  const calls = []

  bindWorkflowEventController({
    elements,
    document: doc,
    window: target('window'),
    commandDescriptors,
    handlers: Object.fromEntries(commandDescriptors.map((command) => [
      command.handlerKey,
      () => calls.push(command.handlerKey),
    ])),
  })

  for (const command of commandDescriptors) {
    const listener = elements[command.elementKey].listeners.find((entry) => entry.type === 'click')
    assert.ok(listener, `expected ${command.id} click listener`)
    listener.handler()
  }
  assert.deepEqual(calls, commandDescriptors.map((command) => command.handlerKey))
})

test('bindWorkflowEventController has no hard-coded shell command fallback', () => {
  assert.doesNotMatch(controllerSource, /LEGACY_WORKBENCH_COMMAND_DESCRIPTORS/)
  for (const commandId of ['runWorkflow', 'runFromSelected', 'arrangeCanvas', 'importSnapshot', 'exportSnapshot']) {
    assert.doesNotMatch(controllerSource, new RegExp(`['"]${commandId}['"]`))
  }
})
