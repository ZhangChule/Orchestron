import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import {
  createWorkbenchCommandDescriptors,
  createWorkbenchStatusDescriptor,
} from '../ui/workbenchShellView.js'

const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
const eventBindingSource = readFileSync(new URL('../ui/eventBindingController.js', import.meta.url), 'utf8')
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')

function elementById(id) {
  const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = indexHtml.match(new RegExp(`<([a-z0-9-]+)\\b[^>]*\\bid=["']${escapedId}["'][^>]*>`, 'i'))
  assert.ok(match, `expected #${id} to exist in index.html`)
  return match[0]
}

function buttonBlockById(id) {
  const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = indexHtml.match(new RegExp(`<button\\b[^>]*\\bid=["']${escapedId}["'][^>]*>[\\s\\S]*?<\\/button>`, 'i'))
  assert.ok(match, `expected #${id} button block to exist in index.html`)
  return match[0]
}

function cssRule(selector) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = styles.match(new RegExp(`${escapedSelector}\\s*\\{([\\s\\S]*?)\\n\\}`, 'm'))
  assert.ok(match, `expected ${selector} to have a stylesheet rule`)
  return match[1]
}

function mediaBlock(query) {
  const start = styles.indexOf(`@media (max-width: ${query})`)
  assert.notEqual(start, -1, `expected ${query} media block`)
  const next = styles.indexOf('@media ', start + 1)
  return styles.slice(start, next === -1 ? undefined : next)
}

function translationSource(locale) {
  const localeStart = locale === 'zh' ? appSource.indexOf('  zh: {') : appSource.indexOf('  en: {')
  const localeEnd = locale === 'zh'
    ? appSource.indexOf('  en: {')
    : appSource.indexOf('\n  },\n}', localeStart)
  assert.notEqual(localeStart, -1, `expected ${locale} base translation block`)
  assert.notEqual(localeEnd, -1, `expected ${locale} base translation block end`)

  const extensions = [...appSource.matchAll(new RegExp(`Object\\.assign\\(translations\\.${locale}, \\{([\\s\\S]*?)\\n\\}\\)`, 'g'))]
    .map((match) => match[0])
    .join('\n')
  return `${appSource.slice(localeStart, localeEnd)}\n${extensions}`
}

test('workbench command descriptors are unique and map only to existing shell handlers', () => {
  const commands = createWorkbenchCommandDescriptors()

  assert.deepEqual(commands.map((command) => command.id), [
    'runWorkflow',
    'runFromSelected',
    'arrangeCanvas',
    'importSnapshot',
    'exportSnapshot',
  ])
  assert.equal(new Set(commands.map((command) => command.id)).size, commands.length)

  for (const command of commands) {
    assert.equal(typeof command.iconName, 'string')
    assert.ok(command.iconName.length > 0)
    assert.equal(typeof command.accessibleLabel, 'string')
    assert.ok(command.accessibleLabel.length > 0)
    assert.equal(typeof command.tooltip, 'string')
    assert.ok(command.tooltip.length > 0)
    assert.equal(typeof command.elementKey, 'string')
    assert.equal(typeof command.handlerKey, 'string')
  }

  assert.equal(commands.find((command) => command.id === 'runWorkflow')?.accessibleLabel, '运行工作流')
  assert.equal(commands.find((command) => command.id === 'exportSnapshot')?.iconName, 'export')
})

test('workbench status descriptor describes shell facts without claiming Unity runtime readiness', () => {
  const status = createWorkbenchStatusDescriptor({
    fact: '命令栏已就绪',
    severity: 'info',
    tone: 'neutral',
    accessibleLabelPrefix: '工作台状态',
  })

  assert.deepEqual(status, {
    fact: '命令栏已就绪',
    severity: 'info',
    tone: 'neutral',
    accessibleLabel: '工作台状态: 命令栏已就绪',
  })
  assert.doesNotMatch(status.accessibleLabel, /Unity|预览|稳定|Ready/i)

  const englishStatus = createWorkbenchStatusDescriptor({
    fact: 'Command bar ready',
    severity: 'info',
    tone: 'neutral',
    accessibleLabelPrefix: 'Workbench status',
  })
  assert.equal(englishStatus.accessibleLabel, 'Workbench status: Command bar ready')
  assert.doesNotMatch(englishStatus.accessibleLabel, /工作台|命令栏|就绪/)
})

test('shell accessibility inputs and English snapshot copy are localized rather than hard-coded Chinese', () => {
  assert.match(appSource, /accessibleLabelPrefix:\s*t\('workbench\.statusAccessiblePrefix'\)/)
  assert.match(appSource, /'workbench\.statusAccessiblePrefix': '工作台状态'/)
  assert.match(appSource, /'workbench\.statusAccessiblePrefix': 'Workbench status'/)
  assert.match(appSource, /'bottom\.snapshotTitle': 'Import \/ export from the Canvas command bar'/)
  assert.match(appSource, /'bottom\.snapshotHelp': 'Use the Canvas command bar to export or import a snapshot of the workflow graph and runtime state\.'/)

  for (const commandId of ['runWorkflow', 'runFromSelected', 'arrangeCanvas', 'importSnapshot', 'exportSnapshot']) {
    const command = indexHtml.match(new RegExp(`<button\\b[^>]*data-workbench-command=["']${commandId}["'][^>]*>`, 'i'))?.[0]
    assert.ok(command)
    assert.match(command, /data-i18n-aria-label=/)
    assert.match(command, /data-i18n-title=/)
  }
  assert.doesNotMatch(indexHtml, /data-workbench-activity="results"/i)

  const ariaLabeledElements = [...indexHtml.matchAll(/<[^>]+\baria-label=["'][^"']+["'][^>]*>/gi)].map((match) => match[0])
  assert.ok(ariaLabeledElements.length > 0)
  for (const element of ariaLabeledElements) {
    assert.match(element, /data-i18n-aria-label=/)
  }

  const zhTranslations = translationSource('zh')
  const enTranslations = translationSource('en')
  const localizedAccessibilityKeys = [...indexHtml.matchAll(/data-i18n-(?:aria-label|title)="([^"]+)"/g)]
    .map((match) => match[1])
  for (const key of localizedAccessibilityKeys) {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const keyPattern = new RegExp(`'${escapedKey}':`)
    assert.match(zhTranslations, keyPattern, `expected zh resource for ${key}`)
    assert.match(enTranslations, keyPattern, `expected en resource for ${key}`)
  }
})

test('every index text and accessibility i18n key has zh and en resources', () => {
  const zhTranslations = translationSource('zh')
  const enTranslations = translationSource('en')
  const keys = [...new Set([...indexHtml.matchAll(/data-i18n(?:-(?:aria-label|title))?="([^"]+)"/g)].map((match) => match[1]))]
  const missing = keys.flatMap((key) => {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const keyPattern = new RegExp(`'${escapedKey}':`)
    return [
      ...(keyPattern.test(zhTranslations) ? [] : [`zh:${key}`]),
      ...(keyPattern.test(enTranslations) ? [] : [`en:${key}`]),
    ]
  })

  assert.ok(keys.includes('dialog.title'))
  assert.deepEqual(missing, [])
})

test('English Unity operator help does not fall back to Chinese copy', () => {
  const enTranslations = translationSource('en')

  for (const key of ['virtual.controlHelp', 'virtual.manualSceneControls']) {
    const translation = enTranslations.match(new RegExp(`'${key}': '([^']*)'`))?.[1]
    assert.ok(translation, `expected an English resource for ${key}`)
    assert.doesNotMatch(translation, /[\u3400-\u9fff]/, `expected ${key} to contain only English copy`)
  }
})

test('lightweight titlebar keeps global commands in the Canvas command row as icon controls', () => {
  for (const region of [
    'titlebar',
    'canvas-command-bar',
    'main-editor',
    'unity-sidebar',
    'bottom-panel',
    'status-bar',
  ]) {
    assert.match(indexHtml, new RegExp(`data-region=["']${region}["']`))
  }

  const titlebar = indexHtml.match(/<header class="topbar"[\s\S]*?<\/header>/i)?.[0]
  assert.ok(titlebar)
  assert.doesNotMatch(titlebar, /workbenchCommandBar|languageSelect|apiBase|loadManifest/)

  const graphToolbarStart = indexHtml.indexOf('<div class="graph-toolbar">')
  const graphToolbarEnd = indexHtml.indexOf('<div id="editorSurface"', graphToolbarStart)
  const graphToolbar = indexHtml.slice(graphToolbarStart, graphToolbarEnd)
  assert.ok(graphToolbarStart >= 0)
  assert.ok(graphToolbarEnd > graphToolbarStart)
  assert.ok(graphToolbar.indexOf('id="workbenchCommandBar"') >= 0)
  assert.ok(graphToolbar.indexOf('id="canvasToolbarDivider"') > graphToolbar.indexOf('id="workbenchCommandBar"'))
  assert.ok(graphToolbar.indexOf('id="canvasViewportControls"') > graphToolbar.indexOf('id="canvasToolbarDivider"'))

  for (const commandId of [
    'runWorkflow',
    'runFromSelected',
    'arrangeCanvas',
    'importSnapshot',
    'exportSnapshot',
  ]) {
    const command = indexHtml.match(new RegExp(`<button\\b[^>]*data-workbench-command=["']${commandId}["'][^>]*>`, 'i'))?.[0]
    assert.ok(command, `expected ${commandId} to be a top-level workbench command`)
    assert.match(command, /aria-label=|data-i18n-aria-label=/)
    assert.match(command, /title=|data-tooltip=/)
    assert.match(command, /data-icon-name=/)

    const commandElementId = command.match(/\bid=["']([^"']+)/i)?.[1]
    assert.ok(commandElementId)
    const commandBlock = buttonBlockById(commandElementId)
    assert.match(commandBlock, /<svg class="workbench-icon"/)
    assert.doesNotMatch(commandBlock, /data-i18n="actions\./)
  }

  const returnToCanvas = buttonBlockById('returnToCanvas')
  assert.match(returnToCanvas, /data-i18n-aria-label="actions\.returnToCanvas"/)
  assert.match(returnToCanvas, /href="#workbench-icon-chevron-left"/)
  assert.doesNotMatch(returnToCanvas, /data-i18n="actions\.returnToCanvas"/)
})

test('product identity and four workbench regions use the approved bilingual labels', () => {
  assert.match(indexHtml, /<h1 class="workbench-product-title" data-i18n="topbar\.title">/)
  assert.match(indexHtml, /class="workbench-product-context" data-i18n="topbar\.context"/)
  assert.doesNotMatch(indexHtml, /data-i18n="topbar\.label"/)

  for (const key of ['nodes.title', 'canvas.label', 'bottom.title', 'virtual.label']) {
    assert.match(indexHtml, new RegExp(`class="workbench-region-title[^"\n]*"[^>]*data-i18n="${key.replace('.', '\\.')}"`))
  }

  for (const [key, zh, en] of [
    ['topbar.title', '工艺调试', 'Process Tuning'],
    ['topbar.context', '工作流编排', 'Workflow Orchestration'],
    ['nodes.title', '节点库', 'Node Library'],
    ['canvas.label', '工作流画布', 'Workflow Canvas'],
    ['bottom.title', '工作流详情', 'Workflow Details'],
    ['virtual.label', '虚拟加工', 'Virtual Machining'],
    ['virtual.hud.operatorContext', '当前 VM', 'Current VM'],
  ]) {
    assert.match(appSource, new RegExp(`'${key}': '${zh}'`))
    assert.match(appSource, new RegExp(`'${key}': '${en}'`))
  }

  assert.doesNotMatch(appSource, /'topbar\.title': '工艺流程画布'/)
  assert.doesNotMatch(appSource, /'topbar\.title': 'Process Graph Canvas'/)
  assert.doesNotMatch(appSource, /'virtual\.label': '虚拟加工平台'/)
  assert.doesNotMatch(appSource, /'virtual\.label': 'Virtual Machining Platform'/)
})

test('status bar keeps current-node endpoint settings compact and confines live announcements to status text', () => {
  const footer = indexHtml.match(/<footer id="workbenchStatusBar"[\s\S]*?<\/footer>/i)?.[0]
  assert.ok(footer)
  assert.doesNotMatch(footer.match(/<footer\b[^>]*>/i)?.[0] ?? '', /aria-live/)
  assert.match(footer, /<span id="workbenchStatus"[^>]*aria-live="polite"/)
  assert.doesNotMatch(footer, /workbench\.statusCommandReady|Command bar ready/)
  assert.match(footer, /<details id="statusLanguageControl" class="status-language-control">/)
  assert.match(footer, /id="statusLanguageValue"/)
  assert.match(footer, /data-language-option="zh"[^>]*aria-current="true"/)
  assert.match(footer, /data-language-option="en"[^>]*aria-current="false"/)
  assert.doesNotMatch(footer, /id="languageSelect"/)
  assert.match(footer, /<details id="statusEndpointControl"/)
  assert.match(footer, /id="apiBase"/)
  assert.match(footer, /id="loadManifest"/)
  assert.match(footer, /data-i18n="status\.currentNodeEndpoint"/)
  assert.ok(footer.indexOf('id="statusLanguageControl"') < footer.indexOf('id="statusEndpointControl"'))

  assert.match(appSource, /workbenchStatus:\s*\{\s*fact:\s*'',\s*severity:\s*'info',\s*tone:\s*'neutral'\s*\}/)
  assert.match(appSource, /function renderWorkbenchStatus\(\)/)
  assert.match(appSource.match(/function setStatus\([\s\S]*?\n\}/)?.[0] ?? '', /renderWorkbenchStatus\(\)/)
  const bootstrap = appSource.match(/function bootstrap\(\)\s*\{[\s\S]*?\n\}/)?.[0] ?? ''
  assert.doesNotMatch(bootstrap, /setStatus\(t\('status\.ready'\), 'ready'\)/)
})

test('Canvas and Bottom Panel chrome use tokenized low-emphasis controls without changing general form buttons', () => {
  for (const token of [
    '--workbench-titlebar-height',
    '--workbench-statusbar-height',
    '--workbench-icon-control-size',
    '--workbench-toolbar-hover',
    '--workbench-toolbar-active',
    '--workbench-toolbar-divider',
  ]) {
    assert.match(styles, new RegExp(`${token}:`))
  }

  assert.match(cssRule('.canvas-viewport-controls'), /border:\s*0;/)
  assert.match(cssRule('.canvas-viewport-controls'), /background:\s*transparent;/)
  assert.match(cssRule('.canvas-viewport-controls'), /padding:\s*0;/)
  assert.match(styles, /\.workbench-command-bar \.command-button\.secondary\s*\{[\s\S]*?border:\s*0;/)
  assert.match(styles, /\.bottom-tabs \.bottom-tab\s*\{[\s\S]*?border:\s*0;/)
  assert.match(styles, /\.bottom-tabs \.bottom-tab\.active\s*\{[\s\S]*?box-shadow:\s*inset 0 -2px/)

  for (const id of ['bottomTabEventLog', 'bottomTabDataflow', 'bottomTabUnityDiagnostics', 'bottomTabInspector']) {
    assert.doesNotMatch(elementById(id), /\bsecondary\b/)
    assert.match(elementById(id), /\bbottom-tab\b/)
  }
})

test('left sidebar remains a dedicated node library instead of a decorative Activity Bar', () => {
  assert.doesNotMatch(indexHtml, /data-region=["']activity-bar["']/i)
  assert.doesNotMatch(indexHtml, /data-workbench-activity=/i)
  assert.doesNotMatch(indexHtml, /id=["']problemsBadge["']/i)
  assert.doesNotMatch(appSource, /createWorkbenchActivityView/)
  assert.doesNotMatch(appSource, /function activateWorkbenchActivity/)
  assert.doesNotMatch(eventBindingSource, /activateWorkbenchActivity/)
  assert.match(indexHtml, /id=["']vmErrorResultsEditor["'][^>]*hidden/)
  assert.match(indexHtml, /id=["']returnToCanvas["'][^>]*hidden/)
})

test('node library exposes every creatable node as a draggable template and centralizes drag guidance', () => {
  assert.match(indexHtml, /id=["']processCatalog["']/)
  assert.match(indexHtml, /id=["']logicCatalog["']/)
  assert.match(indexHtml, /id=["']virtualCatalog["']/)
  assert.match(indexHtml, /id=["']nodeLibraryDragHint["'][^>]*data-i18n=["']nodes\.libraryDragHint["']/)
  assert.doesNotMatch(indexHtml, /id=["']logicNodeKind["']/)
  assert.doesNotMatch(indexHtml, /id=["']addLogicNode["']/)
  assert.doesNotMatch(indexHtml, /id=["']addVirtualNode["']/)
  assert.match(appSource, /application\/x-workflow-node-template/)
  assert.match(appSource, /template\.kind === 'process'/)
  assert.match(appSource, /template\.kind === 'logic'/)
  assert.match(appSource, /template\.kind === 'virtual'/)
  assert.doesNotMatch(appSource, /<small>\$\{escapeHtml\(t\('catalog\.help'\)\)\}<\/small>/)
  assert.doesNotMatch(appSource, /t\('catalog\.help'\)/)
})

test('local SVG line icons remain attached only to real commands and Canvas cards', () => {
  for (const icon of ['run', 'run-selected', 'chevron-down', 'chevron-up', 'chevron-left', 'chevron-right']) {
    assert.match(indexHtml, new RegExp(`<symbol\\s+id=["']workbench-icon-${icon}["']`))
  }
  for (const icon of ['run', 'run-selected', 'chevron-down', 'chevron-right']) {
    assert.match(indexHtml, new RegExp(`href=["']#workbench-icon-${icon}["']`))
  }
  assert.match(appSource, /expandIcon: 'chevron-up'/)
  assert.match(appSource, /expandIcon: 'chevron-left'/)
  const previewShortcut = indexHtml.match(/<button\b[^>]*id=["']runTechnicalPreviewShortcut["'][^>]*>[\s\S]*?<\/button>/i)?.[0]
  assert.ok(previewShortcut)
  assert.match(previewShortcut, /href=["']#workbench-icon-run["']/)
  assert.doesNotMatch(previewShortcut, /▷/)
  assert.doesNotMatch(styles, /\.activity-bar\s*\{/) 
})

test('Canvas node cards use the local SVG sprite instead of Unicode role glyphs', () => {
  for (const icon of ['logic', 'virtual', 'artifacts']) {
    assert.match(indexHtml, new RegExp(`<symbol\\s+id=["']workbench-icon-${icon}["']`))
  }
  const iconFunctionStart = appSource.indexOf('function graphCardIcon')
  const iconFunctionEnd = appSource.indexOf('function nodeSpec', iconFunctionStart)
  const iconFunction = appSource.slice(iconFunctionStart, iconFunctionEnd)
  assert.match(iconFunction, /<svg class="workbench-icon"/)
  assert.match(iconFunction, /#workbench-icon-\$\{icon\}/)
  assert.doesNotMatch(iconFunction, /[◇◉▦]/)
})

test('Unity right rail uses collapsed evidence disclosure instead of a permanently expanded duplicate HUD', () => {
  const context = indexHtml.match(/<details\b[^>]*id=["']virtualDockContext["'][^>]*>[\s\S]*?<\/details>/i)?.[0]
  assert.ok(context, 'expected the right-rail VM context to be a details disclosure')
  assert.doesNotMatch(context, /\bopen\b/i)
  const contextSummary = context.match(/<summary>[\s\S]*?<\/summary>/i)?.[0]
  assert.ok(contextSummary)
  assert.match(contextSummary, /id=["']virtualDockContextSummary["']/)
  assert.match(contextSummary, /class="virtual-context-label" data-i18n="virtual\.hud\.operatorContext"/)
  assert.match(contextSummary, /class="virtual-context-name" id="virtualDockContextSummary"/)
  assert.doesNotMatch(contextSummary, /virtualDockNode|virtualDockPreparedScene/)
  for (const id of ['virtualDockSession', 'virtualDockResult', 'virtualDockInputArtifact', 'virtualDockArtifact']) {
    assert.match(context, new RegExp(`id=["']${id}["']`))
  }
  assert.doesNotMatch(context, /virtualDockNode|virtualDockThickness|virtualDockErrorLegend|virtualDockPreparedScene/)
  assert.match(context, /class=["']virtual-dock-evidence["']/)
  assert.match(cssRule('.virtual-evidence-value'), /overflow-wrap:\s*anywhere;/)

  const operatorSteps = indexHtml.match(/<details\b[^>]*id=["']virtualOperatorSteps["'][^>]*>/i)?.[0]
  assert.ok(operatorSteps)
  assert.match(operatorSteps, /\bopen\b/i)

  const diagnosticsStart = appSource.indexOf('function renderUnityDiagnosticsView')
  const diagnosticsEnd = appSource.indexOf('function stateSummaryCard', diagnosticsStart)
  const diagnostics = appSource.slice(diagnosticsStart, diagnosticsEnd)
  assert.doesNotMatch(diagnostics, /stateSummaryCard\('Selected VM'/)
  assert.doesNotMatch(diagnostics, /stateSummaryCard\('Preview Session'/)
  assert.doesNotMatch(diagnostics, /stateSummaryCard\('Prepared Scene'/)
  assert.match(diagnostics, /stateSummaryCard\(\s*t\('diagnostics\.pendingCapture'\)/)
  assert.match(diagnostics, /stateSummaryCard\(\s*t\('diagnostics\.runtimeStatus'\)/)
  assert.match(diagnostics, /stateSummaryCard\(\s*t\('diagnostics\.runtimeWarning'\)/)
  assert.match(diagnostics, /stateSummaryCard\(\s*t\('diagnostics\.commandAvailability'\)/)
  assert.match(diagnostics, /stateSummaryCard\(\s*t\('diagnostics\.unityIdle'\)/)
  assert.doesNotMatch(diagnostics, /t\('diagnostics\.frontendCommandAllowed'\)\s*\+\s*'='/)
})

test('real HTML keeps splitter and bottom-tab accessibility contracts', () => {
  for (const splitterId of ['leftCanvasSplitter', 'canvasRightSplitter', 'canvasBottomSplitter']) {
    const splitter = elementById(splitterId)
    assert.match(splitter, /role=["']separator["']/)
    assert.match(splitter, /tabindex=["']0["']/)
    assert.match(splitter, /aria-orientation=/)
    assert.match(splitter, /aria-valuemin=/)
    assert.match(splitter, /aria-valuemax=/)
    assert.match(splitter, /aria-valuenow=/)
  }

  const tabs = [...indexHtml.matchAll(/<button\b[^>]*data-bottom-tab=["'][^"']+["'][^>]*>/gi)].map((match) => match[0])
  assert.ok(tabs.length >= 4)
  for (const tab of tabs) {
    assert.match(tab, /role=["']tab["']/)
    assert.match(tab, /aria-selected=/)
    assert.match(tab, /aria-controls=/)
  }
})

test('app and event controller consume descriptors without creating a second command implementation', () => {
  assert.match(appSource, /import \{[\s\S]*createWorkbenchCommandDescriptors[\s\S]*createWorkbenchStatusDescriptor[\s\S]*\} from '\.\/ui\/workbenchShellView\.js'/)
  assert.match(appSource, /commandDescriptors:\s*workbenchCommandDescriptors/)
  assert.match(appSource, /createWorkbenchStatusDescriptor\(/)
  assert.match(eventBindingSource, /commandDescriptors/)
  assert.match(eventBindingSource, /command\.elementKey/)
  assert.match(eventBindingSource, /command\.handlerKey/)
})

test('persisted splitter layout keeps its keyboard and ARIA contract in sync', () => {
  assert.match(appSource, /handle\.addEventListener\('keydown', \(event\) => resizeWorkbenchSplitterWithKeyboard\(event, target\)\)/)
  assert.match(appSource, /function resizeWorkbenchSplitterWithKeyboard\(event, target\)/)
  assert.match(appSource, /event\.key === 'Home'/)
  assert.match(appSource, /event\.key === 'End'/)
  assert.match(appSource, /elements\.leftCanvasSplitter\?\.setAttribute\('aria-valuenow', String\(Math\.round\(next\.leftWidth\)\)\)/)
  assert.match(appSource, /elements\.canvasRightSplitter\?\.setAttribute\('aria-valuenow', String\(Math\.round\(next\.rightWidth\)\)\)/)
  assert.match(appSource, /elements\.canvasBottomSplitter\?\.setAttribute\('aria-valuenow', String\(Math\.round\(next\.bottomHeight\)\)\)/)
})

test('workbench stylesheet centralizes semantic industrial type, surface, control, and layout tokens', () => {
  assert.match(styles, /--surface-raised:/)
  assert.match(styles, /--surface-subtle:/)
  assert.match(styles, /--status-info:/)
  assert.match(styles, /--space-3:/)
  assert.match(styles, /--font-ui:[\s\S]*?Microsoft YaHei UI/)
  assert.match(styles, /--font-tech:/)
  assert.match(styles, /--font-body:\s*13px/)
  assert.match(styles, /--font-meta:\s*11px/)
  assert.match(styles, /--font-caption:\s*10px/)
  assert.match(styles, /--workbench-text-strong:/)
  assert.match(styles, /--workbench-text-default:/)
  assert.match(styles, /--workbench-text-muted:/)
  assert.match(styles, /--workbench-text-on-dark:/)
  assert.match(styles, /--workbench-text-on-dark-muted:/)
  assert.match(styles, /--font-weight-semibold:\s*600/)
  assert.match(styles, /--control-height-command:\s*36px/)
  assert.match(styles, /--control-height-standard:\s*32px/)
  assert.match(styles, /--control-height-compact:\s*28px/)
  assert.match(styles, /--workbench-canvas-min-width:\s*420px/)
  assert.match(styles, /--workbench-stack-palette-min-height:\s*176px/)
  assert.match(styles, /--workbench-stack-canvas-min-height:\s*560px/)
  assert.match(styles, /--workbench-stack-unity-min-height:\s*420px/)
  assert.match(cssRule('.workspace'), /minmax\(var\(--workbench-canvas-min-width\), 1fr\)/)
  assert.doesNotMatch(styles, /var\(--ink\)/)
  assert.match(styles, /button:focus-visible,[\s\S]*?outline:/)
  const tablet = mediaBlock('1220px')
  const stacked = mediaBlock('1080px')
  assert.match(tablet, /\.workspace \{[\s\S]*?grid-template-columns:\s*var\(--workbench-left-width\)/)
  assert.doesNotMatch(tablet, /\.workspace \{[\s\S]*?grid-template-columns:\s*1fr;/)
  assert.match(stacked, /\.workspace \{[\s\S]*?grid-template-columns:\s*1fr;/)
  assert.match(stacked, /grid-template-rows:\s*minmax\(var\(--workbench-stack-palette-min-height\), 32svh\) minmax\(var\(--workbench-stack-canvas-min-height\), 1fr\) minmax\(var\(--workbench-stack-unity-min-height\), auto\);/)
  assert.match(stacked, /\.virtual-dock \{[\s\S]*?min-width:\s*0;/)
  assert.doesNotMatch(stacked, /\.virtual-dock \{[\s\S]*?min-width:\s*720px;/)
})

test('high-zoom workbench stacks before its three desktop rails require horizontal panning', () => {
  const highZoom = mediaBlock('1080px')

  assert.match(highZoom, /\.workspace \{[\s\S]*?grid-template-columns:\s*1fr;/)
  assert.match(highZoom, /\.workspace \{[\s\S]*?grid-template-rows:\s*minmax\(var\(--workbench-stack-palette-min-height\), 32svh\) minmax\(var\(--workbench-stack-canvas-min-height\), 1fr\) minmax\(var\(--workbench-stack-unity-min-height\), auto\);/)
  assert.match(highZoom, /\.palette \{[\s\S]*?max-height:\s*32svh;[\s\S]*?overflow:\s*auto;/)
  assert.match(highZoom, /\.right-rail \{[\s\S]*?min-width:\s*0;/)
  assert.match(highZoom, /\.workbench-splitter-vertical \{[\s\S]*?display:\s*none;/)
})

test('stylesheet keeps component type and spacing on the shared token scale', () => {
  assert.match(styles, /--font-compact:\s*12px/)
  assert.doesNotMatch(styles, /font-size:\s*\d+px/)

  const compactActions = cssRule('.virtual-actions-compact button')
  assert.match(compactActions, /font-size:\s*var\(--font-compact\);/)
  assert.match(compactActions, /padding:\s*var\(--space-1\) var\(--space-2\);/)

  const controlHelp = cssRule('.virtual-control-help')
  assert.match(controlHelp, /font-size:\s*var\(--font-body\);/)
  assert.match(controlHelp, /padding:\s*var\(--space-2\) var\(--space-3\);/)
  assert.match(controlHelp, /line-height:\s*var\(--line-height-body\);/)
})

test('layout migration narrows only the legacy default Unity rail and preserves user-sized layouts', () => {
  assert.match(appSource, /const WORKBENCH_LAYOUT_VERSION = 'workflow-platform-ia-ui-redesign-v9'/)
  const migrationStart = appSource.indexOf('function migrateWorkbenchLayoutState()')
  const migrationEnd = appSource.indexOf('function restoreBottomPanelState()', migrationStart)
  const migration = appSource.slice(migrationStart, migrationEnd)

  assert.match(migration, /Number\(savedLayout\.rightWidth\) === 520/)
  assert.match(migration, /rightWidth:\s*WORKBENCH_LAYOUT_DEFAULTS\.rightWidth/)
  assert.match(migration, /localStorage\.setItem\(WORKBENCH_LAYOUT_STORAGE_KEY, JSON\.stringify\(migratedLayout\)\)/)
  assert.doesNotMatch(migration, /removeItem\(WORKBENCH_LAYOUT_STORAGE_KEY\)/)
})

test('workbench keeps visible text readable and provides a scrollable constrained-viewport exit', () => {
  for (const selector of [
    '.node small',
    '.section-title small',
    '.virtual-control-group small',
  ]) {
    assert.match(cssRule(selector), /font-size:\s*var\(--font-body\);/)
  }
  assert.match(cssRule('.workbench-status-bar'), /font-size:\s*var\(--font-meta\);/)
  assert.match(cssRule('.virtual-log'), /font-size:\s*var\(--font-meta\);/)
  assert.match(cssRule('.virtual-evidence-value'), /font-size:\s*var\(--font-meta\);/)

  for (const selector of ['.platform-shell', '.workspace', '.right-rail', '.virtual-dock', '.canvas-panel']) {
    assert.match(cssRule(selector), /overflow:\s*auto;/)
  }
  assert.match(cssRule('.canvas-panel'), /min-height:\s*var\(--workbench-canvas-min-height\);/)
})

test('VM dock applies the contract hierarchy to context, sections, evidence, and the Unity HUD', () => {
  assert.match(indexHtml, /class="workbench-region-title virtual-module-label" data-i18n="virtual\.label"/)
  assert.match(indexHtml, /class="virtual-scene-title" data-i18n="virtual\.dockTitle"/)
  assert.match(indexHtml, /<div class="virtual-control-group">\s*<span class="virtual-section-title" data-i18n="virtual\.sceneControls">/)
  assert.match(indexHtml, /<summary id="virtualOperatorStepsSummary" class="virtual-section-title" data-i18n="virtual\.operatorEvidence">/)

  assert.match(cssRule('.workbench-product-title'), /font-size:\s*var\(--font-heading\);/)
  assert.match(cssRule('.workbench-product-title'), /color:\s*var\(--workbench-text-strong\);/)
  assert.match(cssRule('.workbench-region-title'), /font-size:\s*var\(--font-emphasis\);/)
  assert.match(cssRule('.workbench-region-title'), /font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(cssRule('.workbench-region-status'), /font-size:\s*var\(--font-meta\);/)
  assert.match(cssRule('.workbench-region-status'), /color:\s*var\(--workbench-text-muted\);/)

  assert.match(cssRule('.virtual-context-label'), /font-size:\s*var\(--font-meta\);/)
  assert.match(cssRule('.virtual-context-name'), /font-size:\s*var\(--font-body\);/)
  assert.match(cssRule('.virtual-scene-title'), /font-weight:\s*var\(--font-weight-medium\);/)
  assert.match(cssRule('.virtual-section-title'), /font-size:\s*var\(--font-compact\);/)
  assert.match(cssRule('.virtual-operator-step-title'), /font-size:\s*var\(--font-compact\);/)
  assert.match(cssRule('.virtual-operator-step-state'), /font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(cssRule('.virtual-status span'), /font-size:\s*var\(--font-meta\);/)
  assert.match(cssRule('.virtual-status span'), /color:\s*var\(--workbench-text-on-dark\);/)
  assert.match(cssRule('.virtual-status span'), /font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(cssRule('.virtual-status span'), /text-transform:\s*none;/)
  assert.match(cssRule('.virtual-status span'), /white-space:\s*normal;/)
  assert.match(indexHtml, /<span class="status-setting-label" data-i18n="language\.label">/)
  assert.match(indexHtml, /<symbol id="workbench-icon-check"/)
  assert.match(cssRule('.status-language-control > summary'), /background:\s*transparent;/)
  assert.match(cssRule('.status-language-menu'), /background:\s*var\(--workbench-status-background\);/)
  assert.match(cssRule('.status-language-option'), /background:\s*transparent;/)
  assert.match(cssRule('.status-language-option'), /color:\s*var\(--workbench-text-on-dark-muted\);/)
  assert.match(cssRule('.status-language-option[aria-current="true"]'), /color:\s*var\(--workbench-text-on-dark\);/)
  assert.match(cssRule('.status-language-option[aria-current="true"] .status-language-option-check'), /opacity:\s*1;/)
  assert.match(cssRule('.status-language-control:hover'), /background:\s*var\(--workbench-status-hover\);/)
  assert.match(cssRule('.status-language-control:focus-within'), /outline-color:\s*var\(--workbench-text-on-dark\);/)
  assert.doesNotMatch(styles, /--workbench-status-control-background:/)
  assert.doesNotMatch(styles, /--workbench-status-control-hover:/)
  assert.match(styles, /\.virtual-operator-step\[data-state="artifact-captured"\][\s\S]*?color:\s*var\(--status-success\);/)
  assert.doesNotMatch(styles, /--accent-strong/)
  assert.doesNotMatch(styles, /\.virtual-dock header span/)
})

test('Bottom Panel keeps section, summary, body, and raw Unity evidence on distinct type tiers', () => {
  const diagnosticsStart = indexHtml.indexOf('<section id="bottomPanelUnityDiagnostics"')
  const diagnosticsEnd = indexHtml.indexOf('<section id="bottomPanelInspector"', diagnosticsStart)
  const diagnosticsMarkup = indexHtml.slice(diagnosticsStart, diagnosticsEnd)
  const diagnosticsStartInApp = appSource.indexOf('function renderUnityDiagnosticsView')
  const diagnosticsEndInApp = appSource.indexOf('function stateSummaryCard', diagnosticsStartInApp)
  const diagnosticsRenderer = appSource.slice(diagnosticsStartInApp, diagnosticsEndInApp)

  assert.match(diagnosticsMarkup, /data-i18n="bottom\.unityRuntimeSummary"/)
  assert.match(indexHtml, /data-i18n="bottom\.eventLogSummary"/)
  assert.match(indexHtml, /data-i18n="bottom\.dataflowSummary"/)
  assert.match(indexHtml, /data-i18n="bottom\.inspectorSummary"/)
  assert.match(cssRule('.bottom-panel .panel-title > span'), /font-size:\s*var\(--font-compact\);/)
  assert.match(cssRule('.bottom-panel .panel-title > span'), /font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(cssRule('.bottom-panel .bottom-panel-summary-value'), /font-size:\s*var\(--font-meta\);/)
  assert.match(cssRule('.bottom-panel .bottom-panel-summary-value'), /color:\s*var\(--workbench-text-muted\);/)
  assert.match(cssRule('.bottom-panel .panel-title #inspectorTitle'), /font-size:\s*var\(--font-body\);/)
  assert.match(cssRule('.bottom-panel .state-card strong'), /font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(cssRule('.bottom-panel .state-card small'), /font-family:\s*var\(--font-tech\);/)
  assert.match(cssRule('.bottom-panel .unity-diagnostics-control-help'), /background:\s*transparent;/)
  assert.match(cssRule('.bottom-panel .unity-diagnostics-control-help summary'), /font-size:\s*var\(--font-compact\);/)
  assert.match(cssRule('.diagnostics-toolbar select'), /border:\s*0;/)
  assert.match(diagnosticsRenderer, /stateSummaryCard\(\s*t\('diagnostics\.commandAvailability'\)/)
  assert.match(diagnosticsRenderer, /stateSummaryCard\(\s*t\('diagnostics\.unityIdle'\)/)
  assert.match(diagnosticsRenderer, /t\('diagnostics\.noErrorsOrWarnings'\)/)
  assert.doesNotMatch(diagnosticsRenderer, /t\('diagnostics\.frontendCommandAllowed'\)\s*\+\s*'='/)

  const zhTranslations = translationSource('zh')
  const enTranslations = translationSource('en')
  for (const key of [
    'bottom.eventLogSummary',
    'bottom.dataflowSummary',
    'bottom.unityRuntimeSummary',
    'bottom.inspectorSummary',
    'diagnostics.commandAvailability',
    'diagnostics.noErrorsOrWarnings',
  ]) {
    const keyPattern = new RegExp(`'${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}':`)
    assert.match(zhTranslations, keyPattern, `expected zh resource for ${key}`)
    assert.match(enTranslations, keyPattern, `expected en resource for ${key}`)
  }
})

test('node library and virtual machining use the same title, group, and selected-object type hierarchy', () => {
  assert.match(cssRule('.section-title span,\n.dev-tools summary'), /font-size:\s*var\(--font-compact\);/)
  assert.match(cssRule('.section-title span,\n.dev-tools summary'), /font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(styles, /\.catalog-card strong,[\s\S]*?font-size:\s*var\(--font-body\);[\s\S]*?font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(cssRule('.virtual-context-name'), /font-weight:\s*var\(--font-weight-semibold\);/)
})

test('Unity maintenance and geometry entries are peer low-chrome advanced disclosures', () => {
  const virtualActions = indexHtml.match(/<div class="virtual-actions virtual-actions-compact">[\s\S]*?<\/div>\s*<\/header>/)?.[0]
  assert.ok(virtualActions)
  assert.match(virtualActions, /<div class="virtual-advanced-controls">/)
  assert.match(virtualActions, /<details class="virtual-advanced-disclosure" data-virtual-manual-controls>/)
  assert.match(virtualActions, /<details class="virtual-advanced-disclosure" data-virtual-geometry-controls>/)
  assert.doesNotMatch(virtualActions, /class="virtual-manual-controls"|virtual-control-group-collapsible/)
  assert.match(cssRule('.virtual-advanced-disclosure > summary'), /font-size:\s*var\(--font-compact\);/)
  assert.match(cssRule('.virtual-advanced-disclosure > summary'), /font-weight:\s*var\(--font-weight-semibold\);/)
  assert.match(cssRule('.virtual-advanced-disclosure .secondary'), /border:\s*0;/)
  assert.match(cssRule('.virtual-advanced-disclosure .secondary'), /background:\s*transparent;/)
})

test('Unity evidence empty state spans the operator-step grid instead of collapsing into its numeric column', () => {
  assert.match(appSource, /virtual-operator-step virtual-operator-step-empty/)
  assert.match(cssRule('.virtual-operator-step-empty'), /grid-template-columns:\s*minmax\(0, 1fr\);/)
  assert.match(cssRule('.virtual-operator-step-empty .virtual-operator-step-title'), /grid-column:\s*1\s*\/\s*-1;/)
})

test('Bottom Inspector reserves one readable technical-value column instead of truncating selected-node evidence', () => {
  const values = cssRule('.kv-list dd')
  assert.match(values, /font-size:\s*var\(--font-body\);/)
  assert.match(values, /overflow-wrap:\s*anywhere;/)
  assert.match(values, /white-space:\s*normal;/)
  assert.match(values, /font-family:\s*var\(--font-tech\);/)
})

test('Chinese copy and mixed Unity identifiers retain an explicit left-to-right technical text direction', () => {
  assert.match(styles, /html\s*\{[\s\S]*?direction:\s*ltr;/)
  for (const selector of [
    '.kv-list dd',
    '.virtual-evidence-value',
    '.virtual-operator-step-detail',
    '.diagnostic-item-main small',
    '.virtual-log',
  ]) {
    assert.match(cssRule(selector), /unicode-bidi:\s*plaintext;/)
  }
})

test('language switching also localizes the document title without changing left-to-right workbench direction', () => {
  assert.match(indexHtml, /<title>工艺调试<\/title>/)
  assert.match(appSource, /'page\.title': '工艺调试'/)
  assert.match(appSource, /'page\.title': 'Process Tuning'/)
  const translateStart = appSource.indexOf('function translate()')
  const translateEnd = appSource.indexOf('function syncWorkbenchShellDescriptors()', translateStart)
  assert.notEqual(translateStart, -1)
  assert.notEqual(translateEnd, -1)
  assert.match(appSource.slice(translateStart, translateEnd), /document\.title\s*=\s*t\('page\.title'\)/)
})
