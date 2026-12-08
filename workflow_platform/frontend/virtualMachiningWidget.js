import { resolvePreviewBridgeMode } from './runtime/unityPreviewOperationProtocol.js'

const UNITY_BASE_URL = './virtual-machining/UnityBuild'
const UNITY_BUILD_URL = `${UNITY_BASE_URL}/Build`
const UNITY_BUILD_CACHE_VERSION = 'workflow-unity-interface-integration-v1'
const UNITY_LOADER_SCRIPT_ID = 'orchestron-unity-loader'
const UNITY_BRIDGE_OBJECT = 'FrontendBridge'
const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable='true'], [contenteditable='']"
const KEYBOARD_EVENTS = new Set(['keydown', 'keypress', 'keyup'])
const UNITY_PREVIEW_STATUS_PREFIX = 'Unity Preview Status:'

const UNITY_METHODS = {
  importTriDexelImage: 'ImportTriDexelImage',
  loadScene: 'LoadWorkpieceAndTool',
  prepareSceneInput: 'PrepareSceneInput',
  resetScene: 'ResetToInitialScene',
  startMachiningJob: 'StartMachiningJob',
  setWorkpieceTransformMatrix: 'SetWorkpieceTransformMatrix',
}

export function createVirtualMachiningWidget({
  canvas,
  status,
  progress,
  log,
  triDexelImportSettleMs = 750,
  commandSettleMs = 80,
  maxRecoverableRuntimeWarnings = 2,
  runtimeTeardownTimeoutMs = 8000,
  createRuntimeInstanceId = defaultRuntimeInstanceId,
  readBridgeManifest = readUnityBridgeManifest,
  wait = setTimeout,
}) {
  const state = {
    bridgeBuildId: UNITY_BUILD_CACHE_VERSION,
    bridgeManifest: null,
    bridgeManifestPromise: null,
    bridgeMode: 'legacy',
    instance: null,
    loading: false,
    loadPromise: null,
    lastMachiningResult: null,
    lastRuntimeWarning: null,
    ready: false,
    runtimeFaulted: false,
    runtimeEpoch: 0,
    runtimeInstanceId: null,
    runtimeWarningCount: 0,
    teardownFailure: null,
    teardownPromise: null,
    objectUrls: [],
    restoreKeyboardGuard: null,
  }
  let commandQueue = Promise.resolve()
  const removeMachiningCompletedListener = installMachiningCompletedListener()

  async function load() {
    if (state.ready) return state.instance
    if (state.loading) return state.loadPromise
    if (!canvas) throw new Error('Unity canvas is not mounted.')
    if (state.runtimeFaulted) {
      throw new Error('Unity runtime faulted; reload Unity runtime before previewing.')
    }
    const loadEpoch = state.runtimeEpoch
    state.loading = true
    const loadPromise = (async () => {
      state.restoreKeyboardGuard = state.restoreKeyboardGuard ?? installUnityKeyboardGuard()
      writeStatus('Loading Unity WebGL...')
      writeProgress(0)
      assertRuntimeEpoch(loadEpoch)
      const bridge = await resolvePreviewBridge()
      await ensureUnityLoader(versionedUnityAssetUrl(`${UNITY_BUILD_URL}/UnityBuild.loader.js`, bridge.buildId))
      assertRuntimeEpoch(loadEpoch)
      if (!window.createUnityInstance) throw new Error('Unity loader is not initialized.')

      releaseUnityKeyboardCapture(null, canvas)
      const config = await prepareUnityConfig({
        dataUrl: versionedUnityAssetUrl(`${UNITY_BUILD_URL}/UnityBuild.data.gz`, bridge.buildId),
        frameworkUrl: versionedUnityAssetUrl(`${UNITY_BUILD_URL}/UnityBuild.framework.js.gz`, bridge.buildId),
        codeUrl: versionedUnityAssetUrl(`${UNITY_BUILD_URL}/UnityBuild.wasm.gz`, bridge.buildId),
        streamingAssetsUrl: `${UNITY_BASE_URL}/StreamingAssets`,
        companyName: 'DefaultCompany',
        productName: 'CutSim',
        productVersion: '0.1',
        captureAllKeyboardInput: false,
        keyboardListeningElement: canvas,
        showBanner: (message, type) => {
          const text = `${type || 'info'}: ${message}`
          if (type === 'error') writeStatus(text)
          writeLog(text)
        },
      })

      const instance = await window.createUnityInstance(canvas, config, (nextProgress) => {
        writeProgress(nextProgress)
        writeStatus(`Loading Unity ${(nextProgress * 100).toFixed(0)}%`)
      })
      if (!isRuntimeEpochCurrent(loadEpoch)) {
        const teardown = beginUnityTeardown(instance)
        if (teardown) void teardown.catch(() => {})
        throw createRuntimeEpochError()
      }
      state.instance = instance
      state.runtimeInstanceId = createRuntimeInstanceId()
      releaseUnityKeyboardCapture(state.instance, canvas)
      state.ready = true
      writeProgress(1)
      writeStatus(previewStatusMessage('Preview command available; Unity idle unconfirmed'))
      writeLog('Unity WebGL runtime is ready.')
      return state.instance
    })()
    state.loadPromise = loadPromise
    try {
      return await loadPromise
    } catch (error) {
      writeProgress(1)
      writeStatus(error instanceof Error ? error.message : 'Unity load failed.')
      throw error
    } finally {
      if (state.loadPromise === loadPromise) {
        state.loadPromise = null
        state.loading = false
      }
    }
  }

  function send(methodName, payload = null) {
    if (!state.instance?.SendMessage) {
      writeLog(`Unity is not ready; command ${methodName} was not sent.`)
      return false
    }
    try {
      if (payload == null) {
        state.instance.SendMessage(UNITY_BRIDGE_OBJECT, methodName)
      } else {
        state.instance.SendMessage(UNITY_BRIDGE_OBJECT, methodName, JSON.stringify(payload))
      }
    } catch (error) {
      if (isRecoverableUnityRuntimeError(error)) invalidateUnityInstance(error)
      throw error
    }
    writeLog(`SendMessage ${UNITY_BRIDGE_OBJECT}.${methodName}`)
    return true
  }

  function sendRawString(methodName, value = '') {
    if (!state.instance?.SendMessage) {
      writeLog(`Unity is not ready; command ${methodName} was not sent.`)
      return false
    }
    try {
      state.instance.SendMessage(UNITY_BRIDGE_OBJECT, methodName, String(value ?? ''))
    } catch (error) {
      if (isRecoverableUnityRuntimeError(error)) invalidateUnityInstance(error)
      throw error
    }
    writeLog(`SendMessage ${UNITY_BRIDGE_OBJECT}.${methodName}`)
    return true
  }

  function enqueueUnityCommand(task) {
    const commandEpoch = state.runtimeEpoch
    const run = commandQueue.catch(() => {}).then(async () => {
      assertRuntimeEpoch(commandEpoch)
      return task(commandEpoch)
    })
    commandQueue = run.catch(() => {})
    return run
  }

  async function sendWithRecovery(methodName, payload = null, options = {}) {
    return enqueueUnityCommand(async (commandEpoch) => {
      await load()
      assertRuntimeEpoch(commandEpoch)
      const sendCommand = () => options.rawString
        ? sendRawString(methodName, payload)
        : send(methodName, payload)
      try {
        const sent = sendCommand()
        if (sent) await waitForUnityCommandSettle(options.commandSettleMs)
        assertRuntimeEpoch(commandEpoch)
        return sent
      } catch (error) {
        if (!isRecoverableUnityRuntimeError(error)) throw error
        writeLog(`${UNITY_BRIDGE_OBJECT}.${methodName} failed after Unity runtime warning; the full preview must be restarted.`)
        throw error
      }
    })
  }

  function invalidateUnityInstance(error) {
    const message = error instanceof Error ? error.message : String(error ?? 'unknown runtime error')
    const staleInstance = state.instance
    state.instance = null
    state.ready = false
    state.runtimeInstanceId = null
    state.lastRuntimeWarning = message
    state.runtimeFaulted = true
    state.runtimeWarningCount += 1
    advanceRuntimeEpoch()
    const teardown = beginUnityTeardown(staleInstance)
    if (teardown) void teardown.catch(() => {})
    writeStatus(previewStatusMessage('Runtime faulted; reload Unity runtime before next preview'))
    writeLog(`Unity runtime became unavailable: ${message}`)
  }

  function beginUnityTeardown(instance) {
    if (state.teardownPromise) return state.teardownPromise
    if (!instance?.Quit) return null
    let quitResult
    try {
      quitResult = instance.Quit()
    } catch (quitError) {
      writeLog(`Unity runtime Quit failed: ${quitError instanceof Error ? quitError.message : String(quitError)}`)
      state.teardownFailure = quitError
      return null
    }
    const teardownPromise = Promise.resolve(quitResult)
      .catch((quitError) => {
        writeLog(`Unity runtime Quit failed: ${quitError instanceof Error ? quitError.message : String(quitError)}`)
        state.teardownFailure = quitError
        throw quitError
      })
      .finally(() => {
        if (state.teardownPromise === teardownPromise) state.teardownPromise = null
      })
    state.teardownPromise = teardownPromise
    return teardownPromise
  }

  function advanceRuntimeEpoch() {
    state.runtimeEpoch += 1
    return state.runtimeEpoch
  }

  function isRuntimeEpochCurrent(epoch) {
    return epoch === state.runtimeEpoch && !state.runtimeFaulted
  }

  function assertRuntimeEpoch(epoch) {
    if (!isRuntimeEpochCurrent(epoch)) throw createRuntimeEpochError()
  }

  function createRuntimeEpochError() {
    return new Error('Unity preview operation was cancelled because the runtime changed; reload Unity runtime before previewing.')
  }

  function dispose() {
    const instance = state.instance
    state.instance = null
    state.ready = false
    state.runtimeInstanceId = null
    advanceRuntimeEpoch()
    const teardown = beginUnityTeardown(instance)
    if (teardown) void teardown.catch(() => {})
    state.objectUrls.forEach((url) => URL.revokeObjectURL(url))
    state.objectUrls = []
    state.restoreKeyboardGuard?.()
    state.restoreKeyboardGuard = null
    removeMachiningCompletedListener()
  }

  return {
    dispose,
    load,
    previewBridgeInfo: () => ({
      buildId: state.bridgeBuildId,
      mode: state.bridgeMode,
      runtimeInstanceId: state.runtimeInstanceId,
    }),
    prepareSceneInput: async (payload) => {
      await load()
      if (state.bridgeMode !== 'operation-v1') {
        throw new Error('Unity preview operation-v1 is not declared by the loaded build.')
      }
      return sendWithRecovery(UNITY_METHODS.prepareSceneInput, payload)
    },
    reloadRuntime: async () => {
      const reloadEpoch = advanceRuntimeEpoch()
      if (state.loading) {
        throw new Error('Unity runtime is still loading; refresh the workbench after saving a snapshot.')
      }
      if (state.teardownFailure) {
        throw new Error('Unity runtime did not shut down cleanly; refresh the workbench after saving a snapshot.')
      }
      const instance = state.instance
      state.instance = null
      state.ready = false
      state.runtimeInstanceId = null
      state.lastMachiningResult = null
      const teardown = state.teardownPromise ?? beginUnityTeardown(instance)
      try {
        if (teardown) await waitForUnityTeardown(teardown)
      } catch (error) {
        state.runtimeFaulted = true
        state.teardownFailure = state.teardownFailure ?? error
        writeStatus(previewStatusMessage('Unity shutdown was not confirmed; refresh workbench after saving a snapshot'))
        throw error
      }
      if (state.teardownFailure) {
        throw new Error('Unity runtime did not shut down cleanly; refresh the workbench after saving a snapshot.')
      }
      if (reloadEpoch !== state.runtimeEpoch) throw createRuntimeEpochError()
      state.lastRuntimeWarning = null
      state.runtimeFaulted = false
      state.runtimeWarningCount = 0
      state.teardownFailure = null
      writeStatus(previewStatusMessage('Reloading Unity runtime'))
      const loaded = await load()
      state.lastRuntimeWarning = null
      state.runtimeWarningCount = 0
      writeStatus(previewStatusMessage('Preview command available; Unity idle unconfirmed'))
      return Boolean(loaded)
    },
    resetScene: async () => {
      return sendWithRecovery(UNITY_METHODS.resetScene)
    },
    clearRuntimeWarnings: () => {
      if (state.runtimeFaulted) {
        writeStatus(previewStatusMessage('Runtime faulted; reload Unity runtime before next preview'))
        return false
      }
      state.runtimeWarningCount = 0
      state.lastRuntimeWarning = null
      writeStatus(previewStatusMessage('Preview command available; Unity idle unconfirmed'))
      return true
    },
    loadScene: async (payload = null) => {
      window.workflowVirtualMachiningScenePayload = payload
      return sendWithRecovery(UNITY_METHODS.loadScene)
    },
    startMachiningJob: async (payload) => {
      return sendWithRecovery(UNITY_METHODS.startMachiningJob, payload)
    },
    handleRuntimeError: (error) => {
      if (!isRecoverableUnityRuntimeError(error)) return false
      invalidateUnityInstance(error)
      return true
    },
    quarantineRuntime: (reason = 'Unity preview lifecycle could not be verified.') => {
      if (state.runtimeFaulted) return false
      invalidateUnityInstance(new Error(String(reason)))
      return true
    },
    runtimeStatus: () => runtimeStatus(),
    importTriDexelImage: async (base64) => {
      const sent = await sendWithRecovery(UNITY_METHODS.importTriDexelImage, base64, { rawString: true })
      if (sent) await waitForTriDexelImportSettle()
      return sent
    },
    setWorkpieceTransformMatrix: async (payload) => {
      return sendWithRecovery(UNITY_METHODS.setWorkpieceTransformMatrix, payload)
    },
  }

  function installMachiningCompletedListener() {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
    const handler = (event) => {
      const detail = event?.detail ?? {}
      state.lastMachiningResult = {
        command: detail.command ?? null,
        triDexelImageBase64: detail.triDexelImageBase64 ?? null,
      }
      if (state.lastMachiningResult.triDexelImageBase64) {
        writeLog('Unity machining completed with tri-dexel image.')
      } else {
        writeLog('Unity machining completed.')
      }
    }
    const eventNames = ['UnityMachiningCompleted']
    eventNames.forEach((eventName) => window.addEventListener(eventName, handler))
    return () => eventNames.forEach((eventName) => window.removeEventListener(eventName, handler))
  }

  async function prepareUnityConfig(config) {
    if (!supportsGzipAssetFallback()) return config
    const urls = await Promise.all([
      prepareMaybeCompressedAsset(config.dataUrl, 'application/octet-stream'),
      prepareMaybeCompressedAsset(config.frameworkUrl, 'application/javascript'),
      prepareMaybeCompressedAsset(config.codeUrl, 'application/wasm'),
    ])
    return {
      ...config,
      dataUrl: urls[0],
      frameworkUrl: urls[1],
      codeUrl: urls[2],
    }
  }

  async function prepareMaybeCompressedAsset(url, mimeType) {
    try {
      const response = await fetch(url, { method: 'HEAD', cache: 'no-store' })
      if (response.headers.get('Content-Encoding') === 'gzip') return url
    } catch (error) {
      return url
    }

    try {
      writeLog(`Preparing gzip fallback for ${url}`)
      const response = await fetch(url, { cache: 'no-store' })
      if (!response.ok || !response.body) return url
      const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
      const blob = await new Response(stream).blob()
      const objectUrl = URL.createObjectURL(new Blob([blob], { type: mimeType }))
      state.objectUrls.push(objectUrl)
      return objectUrl
    } catch (error) {
      writeLog(`Gzip fallback skipped for ${url}: ${error instanceof Error ? error.message : 'unknown error'}`)
      return url
    }
  }

  function supportsGzipAssetFallback() {
    return typeof DecompressionStream === 'function' && typeof URL?.createObjectURL === 'function'
  }

  function waitForTriDexelImportSettle() {
    const delay = Number(triDexelImportSettleMs)
    if (!Number.isFinite(delay) || delay <= 0) return Promise.resolve()
    return new Promise((resolve) => wait(resolve, delay))
  }

  function waitForUnityTeardown(teardown) {
    const delay = Number(runtimeTeardownTimeoutMs)
    if (!Number.isFinite(delay) || delay <= 0) return Promise.resolve(teardown)
    let timeoutId = null
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error('Unity runtime shutdown timed out; refresh the workbench after saving a snapshot.'))
      }, delay)
    })
    return Promise.race([Promise.resolve(teardown), timeout])
      .finally(() => {
        if (timeoutId != null) clearTimeout(timeoutId)
      })
  }

  function waitForUnityCommandSettle(overrideDelay) {
    const delay = Number(overrideDelay ?? commandSettleMs)
    if (!Number.isFinite(delay) || delay <= 0) return Promise.resolve()
    return new Promise((resolve) => wait(resolve, delay))
  }

  function normalizedMaxRecoverableRuntimeWarnings() {
    const limit = Number(maxRecoverableRuntimeWarnings)
    return Number.isFinite(limit) && limit > 0 ? limit : 0
  }

  function runtimeStatus() {
    const warningLimit = normalizedMaxRecoverableRuntimeWarnings()
    const runtimeUnstable = state.runtimeFaulted || Boolean(state.teardownFailure) || (warningLimit > 0 && state.runtimeWarningCount >= warningLimit)
    const recovering = Boolean(state.teardownPromise)
    return {
      ready: state.ready,
      loading: state.loading,
      recovering,
      runtime_unstable: runtimeUnstable,
      safe_to_preview: !runtimeUnstable && !state.loading && !recovering,
      recovery_remaining_ms: 0,
      recovering_until: null,
      requires_page_refresh: Boolean(state.teardownFailure),
      runtime_epoch: state.runtimeEpoch,
      runtime_instance_id: state.runtimeInstanceId,
      preview_bridge_build_id: state.bridgeBuildId,
      preview_bridge_mode: state.bridgeMode,
      runtime_warning_count: state.runtimeWarningCount,
      runtime_warning_limit: warningLimit,
      block_reason: state.teardownFailure
        ? 'runtime_teardown_failed'
        : (state.runtimeFaulted
            ? 'runtime_faulted_requires_explicit_recovery'
            : (runtimeUnstable ? 'repeated_runtime_warning' : null)),
      last_runtime_warning: state.lastRuntimeWarning,
    }
  }

  async function resolvePreviewBridge() {
    if (!state.bridgeManifestPromise) {
      state.bridgeManifestPromise = Promise.resolve(readBridgeManifest({
        url: `${UNITY_BUILD_URL}/bridge-manifest.json`,
      }))
        .catch((error) => {
          writeLog(`Unity bridge manifest unavailable; using legacy compatibility: ${error instanceof Error ? error.message : String(error)}`)
          return null
        })
        .then((manifest) => {
          state.bridgeManifest = manifest && typeof manifest === 'object' ? manifest : null
          state.bridgeMode = resolvePreviewBridgeMode(state.bridgeManifest)
          state.bridgeBuildId = normalizedBridgeBuildId(state.bridgeManifest?.build_id) ?? UNITY_BUILD_CACHE_VERSION
          return {
            buildId: state.bridgeBuildId,
            mode: state.bridgeMode,
          }
        })
    }
    return state.bridgeManifestPromise
  }

  function previewStatusMessage(message) {
    return UNITY_PREVIEW_STATUS_PREFIX + ' ' + message
  }

  function writeStatus(message) {
    if (status) status.textContent = message
  }

function writeProgress(value) {
    if (!progress) return
    const normalized = Math.max(0, Math.min(1, Number(value) || 0))
    progress.value = normalized
    progress.hidden = normalized >= 1
}

  function writeLog(message) {
    if (!log) return
    const line = document.createElement('li')
    line.textContent = `[${new Date().toLocaleTimeString()}] ${message}`
    log.prepend(line)
    while (log.children.length > 8) log.lastElementChild?.remove()
  }
}

function isRecoverableUnityRuntimeError(error) {
  const message = String(error?.message ?? error ?? '')
  return /null function|function signature mismatch|table index is out of bounds|memory access out of bounds|playerloop internal function has been called recursively|called recursively/i.test(message)
}

function versionedUnityAssetUrl(url, cacheVersion = UNITY_BUILD_CACHE_VERSION) {
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}v=${encodeURIComponent(cacheVersion)}`
}

function ensureUnityLoader(loaderUrl) {
  if (window.createUnityInstance) return Promise.resolve()

  const existing = document.getElementById(UNITY_LOADER_SCRIPT_ID)
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', resolve, { once: true })
      existing.addEventListener('error', () => reject(new Error('Unity loader failed.')), { once: true })
    })
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.id = UNITY_LOADER_SCRIPT_ID
    script.src = loaderUrl
    script.async = true
    script.addEventListener('load', resolve, { once: true })
    script.addEventListener('error', () => reject(new Error('Unity loader failed.')), { once: true })
    document.body.appendChild(script)
  })
}

function normalizedBridgeBuildId(value) {
  const buildId = String(value ?? '').trim()
  return buildId || null
}

function defaultRuntimeInstanceId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `unity-runtime-${crypto.randomUUID()}`
  }
  return `unity-runtime-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

async function readUnityBridgeManifest({ url } = {}) {
  if (typeof fetch !== 'function' || typeof window?.location?.origin !== 'string') return null
  try {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) return null
    return await response.json()
  } catch (error) {
    return null
  }
}

function isEditableKeyboardTarget(target) {
  return target instanceof Element && target.closest(EDITABLE_SELECTOR) != null
}

function installUnityKeyboardGuard() {
  const targets = [window, document]
  const restoreCallbacks = []

  targets.forEach((target) => {
    const addEventListener = target.addEventListener.bind(target)
    const removeEventListener = target.removeEventListener.bind(target)
    const wrappedListeners = new WeakMap()

    function getWrappedListener(listener) {
      const existing = wrappedListeners.get(listener)
      if (existing) return existing
      const wrapped = function wrappedUnityKeyboardListener(event) {
        if (isEditableKeyboardTarget(event.target)) return
        if (typeof listener === 'function') {
          listener.call(this, event)
          return
        }
        listener.handleEvent(event)
      }
      wrappedListeners.set(listener, wrapped)
      return wrapped
    }

    target.addEventListener = (type, listener, options) => {
      if (listener && KEYBOARD_EVENTS.has(String(type))) {
        addEventListener(type, getWrappedListener(listener), options)
        return
      }
      addEventListener(type, listener, options)
    }

    target.removeEventListener = (type, listener, options) => {
      if (listener && KEYBOARD_EVENTS.has(String(type))) {
        removeEventListener(type, wrappedListeners.get(listener) ?? listener, options)
        return
      }
      removeEventListener(type, listener, options)
    }

    restoreCallbacks.push(() => {
      target.addEventListener = addEventListener
      target.removeEventListener = removeEventListener
    })
  })

  return () => restoreCallbacks.forEach((restore) => restore())
}

function releaseUnityKeyboardCapture(instance, keyboardTarget) {
  if (window.WebGLInput) window.WebGLInput.captureAllKeyboardInput = false
  if (instance?.Module) {
    instance.Module.captureAllKeyboardInput = false
    instance.Module.keyboardListeningElement = keyboardTarget ?? null
  }
}

