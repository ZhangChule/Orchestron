export function bindEventHandlers(bindings = []) {
  const cleanups = []

  for (const binding of bindings) {
    const target = binding?.target
    const type = binding?.type
    const handler = binding?.handler
    const options = binding?.options
    if (!target?.addEventListener || typeof type !== 'string' || typeof handler !== 'function') continue
    target.addEventListener(type, handler, options)
    cleanups.push(() => target.removeEventListener?.(type, handler, options))
  }

  return () => {
    for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  }
}

export function bindWorkflowEventController({ elements = {}, document, window, handlers = {}, commandDescriptors = [] } = {}) {
  const handle = (name) => (...args) => handlers[name]?.(...args)
  const cleanups = []
  const commandBindings = commandDescriptors.map((command) => ({
    target: elements[command.elementKey],
    type: 'click',
    handler: handle(command.handlerKey),
  }))

  cleanups.push(bindEventHandlers([
    { target: elements.apiBase, type: 'change', handler: handle('saveApiBaseFromField') },
    { target: elements.loadManifest, type: 'click', handler: handle('loadManifestForSelection') },
    ...commandBindings,
    { target: elements.loadClosedLoopDemo, type: 'click', handler: handle('loadClosedLoopDemo') },
    { target: elements.loadTriDexelExportDemo, type: 'click', handler: handle('loadTriDexelExportDemo') },
    { target: elements.exportTriDexelImage, type: 'click', handler: handle('exportTriDexelImageForSelectedNode') },
    { target: elements.importTriDexelArtifact, type: 'click', handler: handle('openTriDexelArtifactImport') },
    { target: elements.triDexelArtifactImportFile, type: 'change', handler: handle('importTriDexelArtifactFromFile') },
    { target: elements.snapshotImportFile, type: 'change', handler: handle('importRunSnapshotFromFile') },
    { target: elements.toggleBottomPanel, type: 'click', handler: () => handlers.toggleBottomPanel?.() },
    { target: elements.toggleUnityRail, type: 'click', handler: () => handlers.toggleUnityRail?.() },
    { target: elements.canvasFitView, type: 'click', handler: handle('fitCanvasView') },
    { target: elements.canvasZoomOut, type: 'click', handler: handle('zoomCanvasOut') },
    { target: elements.canvasZoomIn, type: 'click', handler: handle('zoomCanvasIn') },
    { target: elements.returnToCanvas, type: 'click', handler: handle('returnToCanvas') },
    { target: elements.loadVirtualMachining, type: 'click', handler: handle('loadVirtualMachining') },
    { target: elements.runTechnicalPreviewShortcut, type: 'click', handler: handle('runTechnicalPreviewShortcut') },
    { target: elements.reloadVirtualRuntime, type: 'click', handler: handle('reloadVirtualRuntime') },
    { target: elements.resetVirtualScene, type: 'click', handler: handle('resetVirtualScene') },
    { target: elements.nodeDialog, type: 'close', handler: handle('disposeActiveWorkpiecePreview') },
    { target: elements.graphCanvas, type: 'dragover', handler: (event) => event.preventDefault() },
    { target: elements.graphCanvas, type: 'drop', handler: handle('handleCatalogDrop') },
    { target: elements.menuConfigure, type: 'click', handler: handle('menuConfigure') },
    { target: elements.menuRun, type: 'click', handler: handle('menuRun') },
    { target: elements.menuOpenApp, type: 'click', handler: handle('menuOpenApp') },
    { target: elements.menuPreviewCutting, type: 'click', handler: handle('menuPreviewCutting') },
    { target: elements.menuDeleteNode, type: 'click', handler: handle('menuDeleteNode') },
    { target: elements.menuDeleteLink, type: 'click', handler: handle('menuDeleteLink') },
  ]))

  const languageOptions = Array.from(document?.querySelectorAll?.('[data-language-option]') ?? [])
  cleanups.push(bindEventHandlers(languageOptions.map((option) => ({
    target: option,
    type: 'click',
    handler: () => {
      handlers.changeLanguage?.(option.dataset?.languageOption)
      if (elements.statusLanguageControl) elements.statusLanguageControl.open = false
    },
  }))))

  const bottomTabs = Array.from(document?.querySelectorAll?.('[data-bottom-tab]') ?? [])
  cleanups.push(bindEventHandlers(bottomTabs.flatMap((button, index) => [
    {
      target: button,
      type: 'click',
      handler: () => handlers.selectBottomPanel?.(button.dataset?.bottomTab),
    },
    {
      target: button,
      type: 'keydown',
      handler: (event) => {
        const direction = {
          ArrowDown: 1,
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: -1,
        }[event?.key]
        const nextIndex = event?.key === 'Home'
          ? 0
          : event?.key === 'End'
            ? bottomTabs.length - 1
            : Number.isInteger(direction)
              ? (index + direction + bottomTabs.length) % bottomTabs.length
              : null
        if (nextIndex === null) return
        event?.preventDefault?.()
        const nextTab = bottomTabs[nextIndex]
        nextTab?.focus?.()
        handlers.selectBottomPanel?.(nextTab?.dataset?.bottomTab)
      },
    },
  ])))

  cleanups.push(bindEventHandlers([
    {
      target: document,
      type: 'click',
      handler: (event) => {
        if (!elements.nodeMenu?.contains?.(event.target)) handlers.hideNodeMenu?.(event)
        if (!elements.edgeMenu?.contains?.(event.target)) handlers.hideEdgeMenu?.(event)
      },
    },
    { target: window, type: 'resize', handler: handle('renderEdges') },
  ]))

  return () => {
    for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  }
}

