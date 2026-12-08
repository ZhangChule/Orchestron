import assert from 'node:assert/strict'
import test from 'node:test'

import { createVirtualMachiningWidget } from '../virtualMachiningWidget.js'

test('widget no longer exposes the legacy StartMaterialRemovalPreview entry point', () => {
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: () => {},
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    assert.equal(widget.startMaterialRemovalPreview, undefined)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('widget does not expose a standalone TriDexel export command outside the completed machining callback', async () => {
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({ Module: {}, SendMessage: () => {} }),
  })
  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })
    assert.equal(typeof widget.exportTriDexelImage, 'undefined')
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('startMachiningJob remains available for future Unity bridge versions', async () => {
  const sentMessages = []
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: (...args) => sentMessages.push(args),
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    await widget.startMachiningJob({ process: { radialDepth: 1 } })

    assert.equal(sentMessages.length, 1)
    assert.equal(sentMessages[0][0], 'FrontendBridge')
    assert.equal(sentMessages[0][1], 'StartMachiningJob')
    assert.deepEqual(JSON.parse(sentMessages[0][2]), { process: { radialDepth: 1 } })
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('Unity loading progress hides after the runtime is created and does not represent machining progress', async () => {
  const progress = { hidden: false, value: 0 }
  const restoreDom = installDomStubs({
    createUnityInstance: async (_canvas, _config, reportProgress) => {
      reportProgress(0.5)
      return { Module: {}, SendMessage: () => {} }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress,
      status: { textContent: '' },
    })

    await widget.load()
    assert.equal(progress.value, 1)
    assert.equal(progress.hidden, true)

    await widget.startMachiningJob({ process: { radialDepth: 1 } })
    assert.equal(progress.hidden, true)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('missing bridge manifest keeps the current Unity Build in legacy mode and never sends an unknown prepare receiver', async () => {
  const sentMessages = []
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: (...args) => sentMessages.push(args),
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      readBridgeManifest: async () => null,
      status: { textContent: '' },
    })

    await widget.startMachiningJob({ points: [] })

    assert.equal(widget.previewBridgeInfo().mode, 'legacy')
    assert.equal(sentMessages.some(([, receiver]) => receiver === 'PrepareSceneInput'), false)
    await assert.rejects(() => widget.prepareSceneInput({}), /operation-v1/i)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('a matching bridge manifest enables PrepareSceneInput only for the current WebGL instance', async () => {
  const sentMessages = []
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: (...args) => sentMessages.push(args),
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      createRuntimeInstanceId: () => 'runtime-v2',
      log: createListStub(),
      progress: { value: 0 },
      readBridgeManifest: async () => ({
        build_id: 'unity-v2',
        capabilities: ['preview-operation-v1'],
        protocol_version: 'unity-preview-operation.v1',
      }),
      status: { textContent: '' },
    })

    await widget.load()
    await widget.prepareSceneInput({ operation_id: 'op-v2' })

    assert.deepEqual(widget.previewBridgeInfo(), {
      buildId: 'unity-v2',
      mode: 'operation-v1',
      runtimeInstanceId: 'runtime-v2',
    })
    assert.deepEqual(sentMessages.at(-1), ['FrontendBridge', 'PrepareSceneInput', JSON.stringify({ operation_id: 'op-v2' })])
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('an unloaded Unity runtime is requestable because the first preview command loads it serially', () => {
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: () => {},
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    assert.equal(widget.runtimeStatus().ready, false)
    assert.equal(widget.runtimeStatus().loading, false)
    assert.equal(widget.runtimeStatus().safe_to_preview, true)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('recoverable runtime fault rejects later preview commands without creating a replacement Unity instance', async () => {
  let createCount = 0
  let quitCount = 0
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      return {
        Module: {},
        Quit: () => {
          quitCount += 1
        },
        SendMessage: (...args) => {
          if (createCount === 1) {
            const error = new Error('RuntimeError: null function')
            error.name = 'RuntimeError'
            throw error
          }
          void args
        },
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    await assert.rejects(
      () => widget.startMachiningJob({ points: [{ id: 'K1' }] }),
      /null function/,
    )
    await assert.rejects(
      () => widget.startMachiningJob({ points: [{ id: 'K2' }] }),
      /reload Unity runtime/i,
    )

    assert.equal(createCount, 1)
    assert.equal(quitCount, 1)
    assert.equal(widget.runtimeStatus().safe_to_preview, false)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('explicit runtime restart waits for the faulted Unity instance to quit before creating a replacement', async () => {
  let createCount = 0
  let quitCount = 0
  let resolveQuit = null
  const quitPromise = new Promise((resolve) => {
    resolveQuit = resolve
  })
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      return {
        Module: {},
        Quit: () => {
          quitCount += 1
          return quitPromise
        },
        SendMessage: () => {},
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    await widget.load()
    assert.equal(createCount, 1)
    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)

    const restartPromise = widget.reloadRuntime()
    for (let index = 0; index < 25; index += 1) {
      await Promise.resolve()
    }

    assert.equal(quitCount, 1)
    assert.equal(createCount, 1)
    resolveQuit()
    await restartPromise
    assert.equal(createCount, 2)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('explicit runtime restart refuses to create a replacement after Unity Quit fails', async () => {
  let createCount = 0
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      return {
        Module: {},
        Quit: () => {
          throw new Error('Unity Quit failed')
        },
        SendMessage: () => {},
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    await widget.load()
    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)
    await assert.rejects(
      () => widget.reloadRuntime(),
      /did not shut down cleanly/i,
    )
    assert.equal(createCount, 1)
    assert.equal(widget.runtimeStatus().runtime_unstable, true)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('runtime reload times out a stalled Unity Quit without creating a second WebGL instance', async () => {
  let createCount = 0
  const status = { textContent: '' }
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      return {
        Module: {},
        Quit: () => new Promise(() => {}),
        SendMessage: () => {},
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      runtimeTeardownTimeoutMs: 1,
      status,
    })
    await widget.load()

    await assert.rejects(() => widget.reloadRuntime(), /shutdown timed out|refresh the workbench/i)
    assert.equal(createCount, 1)
    assert.equal(widget.runtimeStatus().runtime_unstable, true)
    assert.equal(widget.runtimeStatus().requires_page_refresh, true)
    assert.match(status.textContent, /refresh workbench/i)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('queued Unity commands are discarded when their runtime epoch faults before an explicit restart', async () => {
  const sentMessages = []
  const settleCallbacks = []
  let createCount = 0
  let resolveQuit = null
  const quitPromise = new Promise((resolve) => {
    resolveQuit = resolve
  })
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      const instanceNumber = createCount
      return {
        Module: {},
        Quit: () => instanceNumber === 1 ? quitPromise : undefined,
        SendMessage: (...args) => sentMessages.push({ instanceNumber, args }),
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      commandSettleMs: 25,
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
      wait: (callback) => {
        settleCallbacks.push(callback)
        return settleCallbacks.length
      },
    })

    await widget.load()
    const first = widget.resetScene()
    const second = widget.startMachiningJob({ points: [{ error: 0.02 }] })
    for (let index = 0; index < 25 && settleCallbacks.length < 1; index += 1) {
      await Promise.resolve()
    }
    assert.equal(sentMessages.length, 1)

    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)
    const restartPromise = widget.reloadRuntime()
    resolveQuit()
    await restartPromise
    assert.equal(createCount, 2)

    settleCallbacks[0]()
    await assert.rejects(first, /cancelled|faulted/i)
    await assert.rejects(second, /cancelled|faulted/i)
    assert.equal(sentMessages.length, 1)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('handleRuntimeError quits the stale Unity runtime before the next preview command', async () => {
  let quitCount = 0
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      Quit: () => {
        quitCount += 1
      },
      SendMessage: () => {},
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    await widget.load()
    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)

    assert.equal(quitCount, 1)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('quarantineRuntime prevents a timed-out preview from sharing its Unity instance with a later preview', async () => {
  let quitCount = 0
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      Quit: () => {
        quitCount += 1
      },
      SendMessage: () => {},
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    await widget.load()
    assert.equal(widget.quarantineRuntime('Unity machining completion timed out.'), true)
    assert.equal(quitCount, 1)
    await assert.rejects(
      () => widget.startMachiningJob({ points: [] }),
      /reload Unity runtime/i,
    )
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('recoverable runtime errors never schedule an automatic Unity retry', async () => {
  let createCount = 0
  const waitCalls = []
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      return {
        Module: {},
        Quit: () => {},
        SendMessage: () => {},
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      commandSettleMs: 0,
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
      wait: (callback, delay) => {
        waitCalls.push({ callback, delay })
        return waitCalls.length
      },
    })

    await widget.load()
    assert.equal(createCount, 1)
    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)
    assert.equal(widget.runtimeStatus().safe_to_preview, false)
    assert.equal(widget.runtimeStatus().block_reason, 'runtime_faulted_requires_explicit_recovery')
    await assert.rejects(
      () => widget.startMachiningJob({ points: [] }),
      /reload Unity runtime/i,
    )
    assert.equal(createCount, 1)
    assert.equal(waitCalls.length, 0)
    widget.dispose()
  } finally {
    restoreDom()
  }
})
test('handleRuntimeError treats Unity PlayerLoop recursion as recoverable', async () => {
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: () => {},
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    assert.equal(widget.handleRuntimeError(new Error('The PlayerLoop internal function has been called recursively.')), true)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('handleRuntimeError treats Unity function signature mismatch as recoverable', async () => {
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: () => {},
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: function signature mismatch')), true)
    assert.equal(widget.runtimeStatus().runtime_unstable, true)
    assert.equal(widget.runtimeStatus().block_reason, 'runtime_faulted_requires_explicit_recovery')
    assert.match(widget.runtimeStatus().last_runtime_warning, /function signature mismatch/)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('one recoverable Unity runtime warning quarantines the runtime immediately', async () => {
  const status = { textContent: '' }
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      Quit: () => {},
      SendMessage: () => {},
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status,
    })

    await widget.load()
    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)
    assert.equal(widget.runtimeStatus().runtime_unstable, true)
    assert.equal(widget.runtimeStatus().safe_to_preview, false)
    assert.equal(widget.runtimeStatus().block_reason, 'runtime_faulted_requires_explicit_recovery')
    assert.equal(status.textContent, 'Unity Preview Status: Runtime faulted; reload Unity runtime before next preview')
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('explicit runtime reload exposes concise preview status messages', async () => {
  let createCount = 0
  const status = { textContent: '' }
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      return {
        Module: {},
        Quit: () => {},
        SendMessage: () => {},
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      commandSettleMs: 0,
      log: createListStub(),
      progress: { value: 0 },
      status,
    })

    await widget.load()
    assert.equal(createCount, 1)
    assert.equal(status.textContent, 'Unity Preview Status: Preview command available; Unity idle unconfirmed')

    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)
    assert.equal(status.textContent, 'Unity Preview Status: Runtime faulted; reload Unity runtime before next preview')

    await widget.reloadRuntime()

    assert.equal(createCount, 2)
    assert.equal(status.textContent, 'Unity Preview Status: Preview command available; Unity idle unconfirmed')
    widget.dispose()
  } finally {
    restoreDom()
  }
})
test('Unity commands wait for a short settle window after SendMessage', async () => {
  const sentMessages = []
  let settleDelay = null
  let settleCallback = null
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: (...args) => sentMessages.push(args),
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      commandSettleMs: 25,
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
      wait: (callback, delay) => {
        settleDelay = delay
        settleCallback = callback
        return 1
      },
    })

    let resolved = false
    const previewPromise = widget.startMachiningJob({ points: [] }).then((result) => {
      resolved = true
      return result
    })
    for (let index = 0; index < 25 && settleCallback == null; index += 1) {
      await Promise.resolve()
    }

    assert.equal(sentMessages.length, 1)
    assert.equal(settleDelay, 25)
    assert.equal(resolved, false)

    settleCallback()
    assert.equal(await previewPromise, true)
    assert.equal(resolved, true)
    widget.dispose()
  } finally {
    restoreDom()
  }
})
test('importTriDexelImage waits for Unity import settling after sending base64', async () => {
  const sentMessages = []
  let settleDelay = null
  let settleCallback = null
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: (...args) => sentMessages.push(args),
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      commandSettleMs: 0,
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
      triDexelImportSettleMs: 25,
      wait: (callback, delay) => {
        settleDelay = delay
        settleCallback = callback
        return 1
      },
    })

    let resolved = false
    const importPromise = widget.importTriDexelImage('base64-tridexel').then((result) => {
      resolved = true
      return result
    })
    for (let index = 0; index < 25 && settleCallback == null; index += 1) {
      await Promise.resolve()
    }

    assert.equal(sentMessages.length, 1)
    assert.deepEqual(sentMessages[0], ['FrontendBridge', 'ImportTriDexelImage', 'base64-tridexel'])
    assert.equal(settleDelay, 25)
    assert.equal(typeof settleCallback, 'function')
    assert.equal(resolved, false)

    settleCallback()
    assert.equal(await importPromise, true)
    assert.equal(resolved, true)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('Unity commands are serialized so a later command waits for the previous settle window', async () => {
  const sentMessages = []
  const settleCallbacks = []
  const restoreDom = installDomStubs({
    createUnityInstance: async () => ({
      Module: {},
      SendMessage: (...args) => sentMessages.push(args),
    }),
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      commandSettleMs: 25,
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
      wait: (callback) => {
        settleCallbacks.push(callback)
        return settleCallbacks.length
      },
    })

    await widget.load()
    const first = widget.resetScene()
    const second = widget.startMachiningJob({ points: [{ error: 0.02 }] })
    for (let index = 0; index < 25 && settleCallbacks.length < 1; index += 1) {
      await Promise.resolve()
    }

    assert.equal(sentMessages.length, 1)
    assert.equal(sentMessages[0][1], 'ResetToInitialScene')

    settleCallbacks[0]()
    for (let index = 0; index < 25 && sentMessages.length < 2; index += 1) {
      await Promise.resolve()
    }

    assert.equal(sentMessages.length, 2)
    assert.equal(sentMessages[1][1], 'StartMachiningJob')
    settleCallbacks[1]()
    assert.equal(await first, true)
    assert.equal(await second, true)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

test('load uses cache-busted Unity build asset URLs', async () => {
  let receivedConfig = null
  const restoreDom = installDomStubs({
    createUnityInstance: async (_canvas, config) => {
      receivedConfig = config
      return {
        Module: {},
        SendMessage: () => {},
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      log: createListStub(),
      progress: { value: 0 },
      status: { textContent: '' },
    })

    await widget.load()

    assert.match(receivedConfig.dataUrl, /[?&]v=/)
    assert.match(receivedConfig.frameworkUrl, /[?&]v=/)
    assert.match(receivedConfig.codeUrl, /[?&]v=/)
    widget.dispose()
  } finally {
    restoreDom()
  }
})

function installDomStubs({ createUnityInstance }) {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document
  const originalElement = globalThis.Element
  const windowTarget = createEventTargetStub()
  const documentTarget = createEventTargetStub()

  globalThis.Element = class ElementStub {}
  globalThis.window = {
    ...windowTarget,
    createUnityInstance,
  }
  globalThis.document = {
    ...documentTarget,
    body: {
      appendChild: () => {},
    },
    createElement: (tagName) => ({
      children: [],
      tagName,
      textContent: '',
    }),
    getElementById: () => null,
  }

  return () => {
    globalThis.window = originalWindow
    globalThis.document = originalDocument
    globalThis.Element = originalElement
  }
}

function createEventTargetStub() {
  const listeners = new Map()
  return {
    addEventListener: (type, listener) => {
      const eventType = String(type)
      const next = listeners.get(eventType) ?? []
      next.push(listener)
      listeners.set(eventType, next)
    },
    removeEventListener: (type, listener) => {
      const eventType = String(type)
      listeners.set(
        eventType,
        (listeners.get(eventType) ?? []).filter((current) => current !== listener),
      )
    },
  }
}

function createListStub() {
  const list = {
    children: [],
    lastElementChild: null,
    prepend: (item) => {
      list.children.unshift(item)
      list.lastElementChild = list.children[list.children.length - 1] ?? null
    },
  }
  return list
}
test('reloadRuntime quits the current Unity instance and clears runtime warnings', async () => {
  let createCount = 0
  let quitCount = 0
  const status = { textContent: '' }
  const restoreDom = installDomStubs({
    createUnityInstance: async () => {
      createCount += 1
      return {
        Module: {},
        Quit: () => {
          quitCount += 1
        },
        SendMessage: () => {},
      }
    },
  })

  try {
    const widget = createVirtualMachiningWidget({
      canvas: {},
      commandSettleMs: 0,
      log: createListStub(),
      progress: { value: 0 },
      status,
    })

    await widget.load()
    assert.equal(createCount, 1)
    assert.equal(widget.handleRuntimeError(new Error('RuntimeError: table index is out of bounds')), true)
    assert.equal(widget.runtimeStatus().safe_to_preview, false)

    await widget.reloadRuntime()

    assert.equal(quitCount, 1)
    assert.equal(createCount, 2)
    assert.equal(widget.runtimeStatus().last_runtime_warning, null)
    assert.equal(widget.runtimeStatus().safe_to_preview, true)
    assert.equal(status.textContent, 'Unity Preview Status: Preview command available; Unity idle unconfirmed')
    widget.dispose()
  } finally {
    restoreDom()
  }
})


