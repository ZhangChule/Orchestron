import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { canvasContentPointFromViewport } from '../ui/canvasViewport.js'

const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8')
const indexSource = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const stylesSource = readFileSync(new URL('../styles.css', import.meta.url), 'utf8')
const domRefsSource = readFileSync(new URL('../ui/domRefs.js', import.meta.url), 'utf8')
const eventBindingControllerSource = readFileSync(new URL('../ui/eventBindingController.js', import.meta.url), 'utf8')
const previewRuntimeStatusViewSource = readFileSync(new URL('../ui/previewRuntimeStatusView.js', import.meta.url), 'utf8')

test('human-review logic dialog save path does not normalize params as virtual machining', () => {
  const start = appSource.indexOf('function saveLogicDialogValues')
  const end = appSource.indexOf('function saveInputDialogValues')
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)

  const saveLogicDialogValues = appSource.slice(start, end)
  const humanReviewBranch = saveLogicDialogValues.slice(saveLogicDialogValues.lastIndexOf('node.params ='))

  assert.doesNotMatch(humanReviewBranch, /normalizeVirtualMachiningParams/)
  assert.match(humanReviewBranch, /approveLabel/)
  assert.match(humanReviewBranch, /reviewerRole/)
})

test('node configuration saves a user-facing name without rewriting its technical ID', () => {
  const identityStart = appSource.indexOf('function nodeIdentityFieldsHtml')
  const identityEnd = appSource.indexOf('function renderLogicDialog', identityStart)
  const identityFields = appSource.slice(identityStart, identityEnd)
  const saveStart = appSource.indexOf('function saveSelectedDialogValues')
  const saveEnd = appSource.indexOf('function saveLogicDialogValues', saveStart)
  const saveSource = appSource.slice(saveStart, saveEnd)

  assert.notEqual(identityStart, -1)
  assert.match(identityFields, /id="dialogNodeName"/)
  assert.match(identityFields, /readonly/)
  assert.match(saveSource, /saveNodeDisplayName\(node\)/)
  assert.doesNotMatch(saveSource, /node\.id\s*=/)
  assert.doesNotMatch(saveSource, /node\.id\s*\+=/)
})

test('snapshot restore rebases the frontend-only ID allocator before new nodes are created', () => {
  const restoreStart = appSource.indexOf('function restoreRuntimeSnapshot')
  const restoreEnd = appSource.indexOf('function renderEventLog', restoreStart)
  const restoreSource = appSource.slice(restoreStart, restoreEnd)
  const nextIdStart = appSource.indexOf('function nextNodeId')
  const nextIdEnd = appSource.indexOf('function dialogSaveFooter', nextIdStart)
  const nextIdSource = appSource.slice(nextIdStart, nextIdEnd)

  assert.match(appSource, /from '\.\/runtime\/workflowNodeIdAllocator\.js'/)
  assert.match(restoreSource, /rebaseWorkflowNodeIdCounter\(state\.nodes, state\.idCounter\)/)
  assert.match(nextIdSource, /allocateWorkflowNodeId\(state\.nodes, prefix, state\.idCounter\)/)
})

test('snapshot restore clears live Unity UI ownership rather than reviving an old preview', () => {
  const restoreStart = appSource.indexOf('function restoreRuntimeSnapshot')
  const restoreEnd = appSource.indexOf('function renderEventLog', restoreStart)
  const restoreSource = appSource.slice(restoreStart, restoreEnd)

  assert.match(restoreSource, /state\.pendingGeometryCaptureSessionId\s*=\s*null/)
  assert.match(restoreSource, /state\.pendingTriDexelExportDownload\s*=\s*false/)
  assert.match(restoreSource, /state\.virtualPreviewInFlight\s*=\s*false/)
  assert.match(restoreSource, /state\.technicalPreviewShortcut\s*=\s*null/)
  assert.match(restoreSource, /state\.previewRuntimeStatus\s*=\s*state\.workflowState\.preview_runtime_status/)
  assert.match(restoreSource, /state\.editorView\s*=\s*\{\s*kind:\s*'canvas'/)
})

test('snapshot import quarantines Unity when it interrupts a live preview operation', () => {
  const restoreStart = appSource.indexOf('function restoreRuntimeSnapshot')
  const restoreEnd = appSource.indexOf('function renderEventLog', restoreStart)
  const restoreSource = appSource.slice(restoreStart, restoreEnd)

  assert.match(restoreSource, /invalidateCurrentVisualizationPreview\(new Error\(reason\)\)/)
  assert.match(restoreSource, /state\.virtualMachining\?\.quarantineRuntime\?\.\(reason\)/)
})

test('deleting a Canvas node retires its Unity preview ownership before the graph is rerendered', () => {
  const deleteStart = appSource.indexOf('function deleteSelectedNode')
  const deleteEnd = appSource.indexOf('function selectNode', deleteStart)
  const deleteSource = appSource.slice(deleteStart, deleteEnd)

  assert.match(appSource, /retireVisualizationSessionsForDeletedNodes/)
  assert.match(deleteSource, /retireVisualizationSessionsForDeletedNodes\(state\.workflowState, removeIds\)/)
  assert.match(deleteSource, /state\.pendingGeometryCaptureSessionId\s*=\s*null/)
  assert.match(deleteSource, /state\.preparedVirtualSceneSessionId\s*=\s*null/)
  assert.match(deleteSource, /removeIds\.includes\(state\.editorView\?\.vmNodeId\)/)
  assert.match(deleteSource, /state\.editorView\s*=\s*\{\s*kind:\s*'canvas'/)
})

test('rerunning a terminal VM preview creates a fresh visualization session instead of reviving old ownership', () => {
  const contextStart = appSource.indexOf('function selectedVirtualPreviewContext')
  const contextEnd = appSource.indexOf('function blockIfVirtualPreviewUnavailable', contextStart)
  const contextSource = appSource.slice(contextStart, contextEnd)

  assert.match(appSource, /createVisualizationSessionRetry/)
  assert.match(contextSource, /createVisualizationSessionRetry\(state\.workflowState, session\.visualization_session_id/)
  assert.match(contextSource, /state\.workflowState\s*=\s*retry\.state/)
})

test('TriDexel demo and export controls are wired from HTML to app event handlers', () => {
  assert.match(indexSource, /id="loadTriDexelExportDemo"/)
  assert.match(indexSource, /id="exportTriDexelImage"/)
  assert.match(indexSource, /id="importTriDexelArtifact"/)
  assert.match(indexSource, /id="triDexelArtifactImportFile"/)
  assert.match(domRefsSource, /loadTriDexelExportDemo:\s*'#loadTriDexelExportDemo'/)
  assert.match(domRefsSource, /exportTriDexelImage:\s*'#exportTriDexelImage'/)
  assert.match(domRefsSource, /importTriDexelArtifact:\s*'#importTriDexelArtifact'/)
  assert.match(domRefsSource, /triDexelArtifactImportFile:\s*'#triDexelArtifactImportFile'/)
  assert.match(eventBindingControllerSource, /target: elements.loadTriDexelExportDemo, type: 'click'/)
  assert.match(eventBindingControllerSource, /target: elements.exportTriDexelImage, type: 'click'/)
  assert.match(eventBindingControllerSource, /target: elements.importTriDexelArtifact, type: 'click'/)
  assert.match(eventBindingControllerSource, /target: elements.triDexelArtifactImportFile, type: 'change'/)
  assert.ok(appSource.includes('loadTriDexelExportDemo,'))
  assert.ok(appSource.includes('exportTriDexelImageForSelectedNode: () => void exportTriDexelImageForSelectedNode(),'))
  assert.ok(appSource.includes('openTriDexelArtifactImport: () => elements.triDexelArtifactImportFile?.click(),'))
  assert.ok(appSource.includes('importTriDexelArtifactFromFile: () => void importTriDexelArtifactFromFile(elements.triDexelArtifactImportFile),'))
})

test('virtual machining dialog exposes design surface thickness and workpiece source modes', () => {
  assert.match(appSource, /textField\('vmDesignSurfaceThickness'/)
  assert.match(appSource, /valueFromInput\('#vmDesignSurfaceThickness'/)
  assert.match(appSource, /id="vmWorkpieceSourceMode"/)
  assert.match(appSource, /value="parametric"/)
  assert.match(appSource, /value="file"/)
  assert.match(appSource, /value="upstream_node"/)
  assert.match(appSource, /id="vmGeometryArtifactSelect"/)
  assert.match(appSource, /id="vmUpstreamVirtualNode"/)
  assert.match(appSource, /data-dialog-action="importTriDexelArtifact"/)
})

test('virtual machining dialog scopes parametric workpiece controls to parametric source mode', () => {
  const geometryStart = appSource.indexOf('data-virtual-panel="geometry"')
  const toolStart = appSource.indexOf('data-virtual-panel="tool"')
  assert.notEqual(geometryStart, -1)
  assert.notEqual(toolStart, -1)
  const geometryPanel = appSource.slice(geometryStart, toolStart)

  assert.match(geometryPanel, /data-workpiece-source-panel="parametric"/)
  assert.match(geometryPanel, /id="vmWorkpiecePreset"/)
  assert.match(geometryPanel, /textField\('vmLength'/)
  assert.match(geometryPanel, /textField\('vmThickness'/)
})

test('virtual machining preview cards are scoped by active configuration tab', () => {
  assert.match(appSource, /data-preview-panel-for="geometry"/)
  assert.match(appSource, /data-preview-panel-for="tool"/)
  assert.match(appSource, /function updateVirtualPreviewPanel/)
  assert.match(appSource, /updateVirtualPreviewPanel\(target\)/)
})

test('virtual machining dialog imports TriDexel artifacts into the dialog node', () => {
  assert.match(appSource, /importTriDexelArtifactFromFile\(geometryArtifactFile,\s*\{\s*targetNode:\s*node\s*\}\)/)
})

test('TriDexel artifact preview resets runtime state before importing geometry', () => {
  const start = appSource.indexOf('async function previewSelectedVirtualCutting')
  const end = appSource.indexOf('async function resetVirtualMachiningScene', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const previewFunction = appSource.slice(start, end)

  const resetIndex = previewFunction.indexOf('resetScene')
  const importIndex = previewFunction.indexOf('importTriDexelImage')
  assert.ok(resetIndex >= 0)
  assert.ok(importIndex >= 0)
  assert.ok(resetIndex < importIndex)
})

test('TriDexel artifact preview validates metadata before calling Unity import', () => {
  const start = appSource.indexOf('async function previewSelectedVirtualCutting')
  const end = appSource.indexOf('async function resetVirtualMachiningScene', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const previewFunction = appSource.slice(start, end)

  const validationIndex = previewFunction.indexOf('validateGeometryArtifactForUnityPreview')
  const importIndex = previewFunction.indexOf('importTriDexelImage')
  assert.ok(validationIndex >= 0)
  assert.ok(importIndex >= 0)
  assert.ok(validationIndex < importIndex)
})

test('TriDexel artifact preview publishes scene payload before importing geometry', () => {
  const start = appSource.indexOf('async function previewSelectedVirtualCutting')
  const end = appSource.indexOf('async function resetVirtualMachiningScene', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const previewFunction = appSource.slice(start, end)

  const scenePayloadIndex = previewFunction.indexOf('window.workflowVirtualMachiningScenePayload = scenePayload')
  const importIndex = previewFunction.indexOf('importTriDexelImage')
  assert.ok(scenePayloadIndex >= 0)
  assert.ok(importIndex >= 0)
  assert.ok(scenePayloadIndex < importIndex)
})

test('normal preview does not send standalone error-cloud commands before StartMachiningJob', () => {
  const start = appSource.indexOf('async function prepareVirtualMachiningSceneForSession')
  const end = appSource.indexOf('async function startSelectedVirtualCutting', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const prepareFunction = appSource.slice(start, end)

  const resetIndex = prepareFunction.indexOf('resetScene()')
  const importIndex = prepareFunction.indexOf('importTriDexelImage')
  const loadIndex = prepareFunction.indexOf('loadScene(scenePayload)')
  assert.ok(importIndex >= 0)
  assert.ok(loadIndex >= 0)
  assert.ok(resetIndex >= 0)
  assert.ok(resetIndex < importIndex)
  assert.doesNotMatch(prepareFunction, /showWallErrorField|clearVirtualMachiningErrorCloud|refreshVirtualMachiningErrorCloud/)
  assert.doesNotMatch(prepareFunction, /startMaterialRemovalPreview/)
})

test('output dialogs do not expose a legacy Preview Result Unity entry point', () => {
  assert.doesNotMatch(appSource, /sendWorkflowResult/)
  assert.doesNotMatch(appSource, /data-dialog-action="sendVirtual"/)
  assert.doesNotMatch(appSource, /actions\.sendToVirtual/)
})

test('legacy callback capture remains session-scoped while operation-v1 capture remains local to its operation', () => {
  const start = appSource.indexOf('async function startSelectedVirtualCutting')
  const end = appSource.indexOf('function handleVirtualPreviewFailure', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const cuttingFunction = appSource.slice(start, end)

  assert.match(cuttingFunction, /state\.virtualPreviewInFlight/)
  assert.match(cuttingFunction, /state\.pendingGeometryCaptureSessionId\s*=\s*operation\s*\?\s*null\s*:\s*session\.visualization_session_id/)
  assert.match(cuttingFunction, /appendPreviewOperationToMachiningJobPayload/)
  assert.match(cuttingFunction, /waitForUnityMachiningCompletion\(session\.visualization_session_id,\s*\{[\s\S]*operation,/)
  assert.match(cuttingFunction, /captureUnityGeometryArtifact\(completionDetail,\s*\{[\s\S]*operation,/)
  assert.match(appSource, /if \(!operation && detail\?\.protocol_version\) return null/)
})

test('app installs a guard for recoverable asynchronous Unity runtime errors', () => {
  assert.match(appSource, /installUnityRuntimeErrorGuard\(\)/)
  assert.match(appSource, /state\.virtualMachining\?\.handleRuntimeError\?\./)
  assert.match(appSource, /stopImmediatePropagation/)
})

test('recoverable Unity runtime warnings invalidate the current preview session in workflow state', () => {
  assert.match(appSource, /function invalidateCurrentVisualizationPreview/)
  const start = appSource.indexOf('function installUnityRuntimeErrorGuard')
  const end = appSource.indexOf('function installWorkflowGeometryArtifactListener', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const guard = appSource.slice(start, end)

  assert.match(guard, /invalidateCurrentVisualizationPreview\(error\)/)
  assert.match(appSource, /event_type:\s*'preview_session_invalidated'/)
})

test('virtual machining preview records scene provenance before legacy Reset and Import/Load commands', () => {
  const start = appSource.indexOf('async function prepareVirtualMachiningSceneForSession')
  const end = appSource.indexOf('function markUnitySceneInputConfirmed', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const previewFunction = appSource.slice(start, end)

  const provenanceIndex = previewFunction.indexOf("event_type: 'preview_scene_expected'")
  const resetIndex = previewFunction.indexOf('resetScene')
  assert.ok(provenanceIndex >= 0)
  assert.ok(resetIndex >= 0)
  assert.ok(provenanceIndex < resetIndex)
  assert.match(previewFunction, /geometry_artifact_id:\s*geometryResolution\.artifact\?\.artifact_id/)
  assert.match(previewFunction, /expected_workpiece_thickness/)
  assert.doesNotMatch(previewFunction, /expected_error_cloud_summary|ShowWallErrorField/)
})

test('invalidated Unity preview sessions cannot capture fresh geometry artifacts', () => {
  const start = appSource.indexOf('function captureUnityGeometryArtifact')
  const end = appSource.indexOf('function t(', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const captureFunction = appSource.slice(start, end)

  assert.match(captureFunction, /session\.status\s*===\s*'invalidated'/)
  assert.match(captureFunction, /state\.pendingGeometryCaptureSessionId\s*=\s*null/)
})

test('Unity completed artifact capture requires a pending geometry session instead of active session fallback', () => {
  const start = appSource.indexOf('function captureUnityGeometryArtifact')
  const end = appSource.indexOf('function t(', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const captureFunction = appSource.slice(start, end)

  assert.match(captureFunction, /pendingGeometryCaptureSessionId/)
  assert.match(captureFunction, /findVisualizationSession\(state\.workflowState,\s*pendingSessionId\)/)
  assert.doesNotMatch(captureFunction, /activeVisualizationSession\(\)/)
})
test('Unity completed artifact capture stores prediction-derived current thickness field', () => {
  assert.match(appSource, /createCurrentThicknessFieldFromPredictionPoints/)
  assert.match(appSource, /derived_fields:\s*\{\s*current_thickness_field:\s*currentThicknessField/)
})

test('normal preview no longer publishes or sends a standalone wall-error cloud payload', () => {
  assert.doesNotMatch(appSource, /workflowLastWallErrorFieldPayload/)
  assert.doesNotMatch(appSource, /ShowWallErrorField/)
})

test('TriDexel export downloads only an artifact captured by the preview completion path', () => {
  const start = appSource.indexOf('async function exportTriDexelImageForSelectedNode')
  const end = appSource.indexOf('function latestTriDexelArtifactForNode', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const exportFunction = appSource.slice(start, end)

  assert.match(exportFunction, /latestTriDexelArtifactForNode\(node\.id\)/)
  assert.match(exportFunction, /downloadTriDexelArtifact\(latestArtifact\)/)
  assert.doesNotMatch(exportFunction, /state\.virtualMachining\.exportTriDexelImage/)
  assert.doesNotMatch(exportFunction, /pendingGeometryCaptureSessionId|activateVisualizationSession/)
})

test('virtual machining prediction creates a computation-only geometry artifact for upstream consumers', () => {
  assert.match(appSource, /createGeometryArtifactFromPredictionResult/)
  assert.match(appSource, /current_thickness_field_artifact_created/)
})

test('TriDexel export JSON preserves derived fields for later imports', () => {
  assert.match(appSource, /derived_fields:\s*artifact\.derived_fields/)
})

test('TriDexel export JSON preserves non-redundant geometry metadata for Unity preview reuse', () => {
  assert.match(appSource, /geometry_metadata:\s*artifact\.geometry_metadata/)
  assert.doesNotMatch(appSource, /scene_payload:\s*artifact/)
  assert.doesNotMatch(appSource, /unity_payload:\s*artifact/)
})

test('Virtual machining preview payload receives geometry metadata from resolved artifacts', () => {
  assert.match(appSource, /geometry_metadata:\s*geometryResolution\.artifact\?\.geometry_metadata/)
  assert.match(appSource, /geometry_metadata:\s*context\.geometry_metadata/)
})

test('Virtual machining prediction request uses geometry artifact workpiece envelope', () => {
  const start = appSource.indexOf('async function runVirtualMachiningNode(node)')
  const end = appSource.indexOf('function runnableNodesForSelection', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const runVirtualMachiningNode = appSource.slice(start, end)

  const helperIndex = runVirtualMachiningNode.indexOf('workpieceDimensionsFromGeometryArtifact')
  const requestIndex = runVirtualMachiningNode.indexOf('requestWithCompatibleRadialDepth')
  assert.ok(helperIndex >= 0)
  assert.ok(requestIndex >= 0)
  assert.ok(helperIndex < requestIndex)
})

test('app state and DOM refs declarations stay separated during UI modularization', () => {
  assert.match(appSource, /workflowState:\s*createInitialWorkflowState\(\),/)
  assert.match(appSource, /\nconst elements = createDomRefs\(document\)\n/)
  assert.doesNotMatch(appSource, /createInitialWorkfloconst/)
  assert.doesNotMatch(appSource, /createDomRefs\(document\)document\.querySelector/)
})

test('VM result analysis switches the same editor surface without rebuilding Canvas or issuing runtime commands', () => {
  assert.match(indexSource, /id="editorSurface"/)
  assert.match(indexSource, /id="vmErrorResultsEditor"[^>]*hidden/)
  assert.match(indexSource, /id="returnToCanvas"[^>]*hidden/)
  assert.match(appSource, /editorView:\s*\{\s*kind:\s*'canvas'/)
  assert.match(appSource, /from '\.\/ui\/vmErrorResultAnalysis\.js'/)
  assert.match(appSource, /from '\.\/ui\/resultsEditorView\.js'/)

  const openStart = appSource.indexOf('function openVmErrorResultAnalysis')
  const returnStart = appSource.indexOf('function returnToCanvas', openStart)
  const editorStart = appSource.indexOf('function renderActiveEditor', returnStart)
  const graphStart = appSource.indexOf('function renderGraph()', editorStart)
  const graphEnd = appSource.indexOf('function handleCanvasCardKeydown', graphStart)
  assert.notEqual(openStart, -1)
  assert.notEqual(returnStart, -1)
  assert.notEqual(editorStart, -1)
  assert.notEqual(graphStart, -1)
  assert.notEqual(graphEnd, -1)

  const openSource = appSource.slice(openStart, returnStart)
  const returnSource = appSource.slice(returnStart, editorStart)
  const editorSource = appSource.slice(editorStart, graphStart)
  const graphSource = appSource.slice(graphStart, graphEnd)
  assert.match(openSource, /canonicalInspectorNode\(selectedNode\(\)\)/)
  assert.match(openSource, /node\.type !== 'virtual'/)
  assert.match(openSource, /state\.editorView\s*=\s*\{/)
  assert.match(openSource, /renderActiveEditor\(\)/)
  assert.doesNotMatch(openSource, /state\.selectedNodeId|state\.canvasViewport|selectBottomPanel|runWorkflow|publishWorkflowRuntimeState|virtualMachining/)
  assert.match(returnSource, /state\.editorView\s*=\s*\{\s*kind:\s*'canvas'/)
  assert.match(returnSource, /renderActiveEditor\(\)/)
  assert.doesNotMatch(returnSource, /state\.selectedNodeId|state\.canvasViewport|selectBottomPanel|virtualMachining/)
  assert.match(editorSource, /elements\.graphCanvas\.hidden\s*=/)
  assert.match(editorSource, /elements\.vmErrorResultsEditor\.hidden\s*=/)
  assert.match(editorSource, /renderVmErrorResultsEditor\(\)/)
  assert.match(graphSource, /if \(isVmErrorResultsEditorOpen\(\)\)\s*\{\s*renderActiveEditor\(\)/)
  assert.doesNotMatch(editorSource, /elements\.graphCanvas\.innerHTML/)
})

test('VM Inspector binds its result-analysis entry after rendering instead of using a planned activity placeholder', () => {
  const renderStart = appSource.indexOf('function renderInspector()')
  const tabsStart = appSource.indexOf('function inspectorTabsHtml', renderStart)
  const contentStart = appSource.indexOf('function inspectorPresentationContentHtml', tabsStart)
  const domIdStart = appSource.indexOf('function inspectorDomIdPart', contentStart)
  assert.notEqual(renderStart, -1)
  assert.notEqual(tabsStart, -1)
  assert.notEqual(contentStart, -1)
  assert.notEqual(domIdStart, -1)

  const renderSource = appSource.slice(renderStart, tabsStart)
  const contentSource = appSource.slice(contentStart, domIdStart)
  assert.match(renderSource, /\[data-inspector-action="open-result-analysis"\]/)
  assert.match(renderSource, /openVmErrorResultAnalysis\(\)/)
  assert.match(contentSource, /data-inspector-action="open-result-analysis"/)
  assert.doesNotMatch(contentSource, /disabled/)
  assert.doesNotMatch(indexSource, /activityResultsPlanned/)
})

test('frontend sources preserve valid UTF-8 Chinese labels and messages', () => {
  const technicalPreviewLabel = '\u6267\u884c\u9884\u89c8\u5de5\u5e8f'
  const emptyStiffnessMessage = '\u521a\u5ea6\u6587\u4ef6\u4e3a\u7a7a\u3002'
  const chineseLanguageLabel = '\u4e2d\u6587'

  assert.doesNotMatch(appSource, /\uFFFD/)
  assert.doesNotMatch(indexSource, /\uFFFD/)
  assert.ok(appSource.includes("'actions.technicalPreviewShortcut': '" + technicalPreviewLabel + "'"))
  assert.ok(appSource.includes("throw new Error('" + emptyStiffnessMessage + "')"))
  assert.match(indexSource, new RegExp(`<button[^>]*data-language-option="zh"[^>]*>[\\s\\S]*?<span>${chineseLanguageLabel}</span>`))
})

test('module entry uses an explicit version to avoid stale browser app bundles', () => {
  assert.match(indexSource, /<script\b[^>]*type="module"[^>]*src="\.\/app\.js\?v=[^"]+"[^>]*><\/script>/)
})

test('page exposes bootstrap errors instead of hiding module failures behind an empty UI', () => {
  assert.match(indexSource, /rel="icon"\s+href="data:,"/)
  assert.match(indexSource, /workflowShowBootstrapError/)
  assert.match(indexSource, /window\.addEventListener\('error'/)
  assert.match(indexSource, /window\.addEventListener\('unhandledrejection'/)
  assert.match(indexSource, /onerror="window\.workflowShowBootstrapError/)
})

test('bootstrap closes the virtual machining widget constructor call before continuing setup', () => {
  const start = appSource.indexOf('state.virtualMachining = createVirtualMachiningWidget({')
  const end = appSource.indexOf('installWorkflowGeometryArtifactListener()')
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)

  const widgetSetup = appSource.slice(start, end)
  assert.match(widgetSetup, /^\s*\}\)\s*$/m)
})

test('saveVirtualDialogValues closes its params object assignment without an extra call parenthesis', () => {
  const start = appSource.indexOf('function saveVirtualDialogValues')
  const end = appSource.indexOf('async function loadManifestForSelection')
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)

  const saveVirtualDialogValues = appSource.slice(start, end)
  assert.match(saveVirtualDialogValues, /node\.params = \{/)
  assert.doesNotMatch(saveVirtualDialogValues, /^\s*\}\)\s*$/m)
})

test('workflow runtime exposes explicit Unity preview readiness status', () => {
  assert.match(appSource, /function currentPreviewRuntimeStatus\(\)/)
  assert.match(appSource, /preview_runtime_status:\s*currentPreviewRuntimeStatus\(\)/)
  assert.match(appSource, /safe_to_preview/)
  assert.doesNotMatch(appSource, /schedulePreviewRuntimeStatusRefresh/)
  assert.match(appSource, /previewRuntimeStatusLabel\(currentPreviewRuntimeStatus\(\), t\)/)
})

test('language switching refreshes the current Bottom and Unity runtime views through localized renderers', () => {
  const bindEventsStart = appSource.indexOf('function bindEvents()')
  const bindEventsEnd = appSource.indexOf('function installUnityRuntimeErrorGuard()', bindEventsStart)
  const bindEventsSource = appSource.slice(bindEventsStart, bindEventsEnd)
  const refreshStart = appSource.indexOf('function refreshLocalizedRuntimeViews()')
  const refreshEnd = appSource.indexOf('function virtualNodeRuntimeParameterViews()', refreshStart)
  const dataflowStart = appSource.indexOf('function renderDataflowStateView(')
  const dataflowEnd = appSource.indexOf('function renderUnityDiagnosticsView', dataflowStart)
  const dataflowSource = appSource.slice(dataflowStart, dataflowEnd)
  const translateStart = appSource.indexOf('function translate()')
  const translateEnd = appSource.indexOf('function syncWorkbenchShellDescriptors()', translateStart)
  const translateSource = appSource.slice(translateStart, translateEnd)
  const languageControlStart = appSource.indexOf('function renderStatusLanguageControl()')
  const languageControlEnd = appSource.indexOf('function syncWorkbenchShellDescriptors()', languageControlStart)
  const languageControlSource = appSource.slice(languageControlStart, languageControlEnd)

  assert.match(bindEventsSource, /changeLanguage\(language\)\s*\{[\s\S]*?state\.language = normalizeWorkflowLanguage\(language\)[\s\S]*?refreshLocalizedRuntimeViews\(\)/)
  assert.match(translateSource, /renderStatusLanguageControl\(\)/)
  assert.match(languageControlSource, /elements\.statusLanguageValue\.textContent = languageLabel/)
  assert.match(languageControlSource, /option\.setAttribute\('aria-current', selected \? 'true' : 'false'\)/)
  assert.notEqual(refreshStart, -1)
  assert.notEqual(refreshEnd, -1)
  const refreshSource = appSource.slice(refreshStart, refreshEnd)
  assert.match(refreshSource, /renderPreviewRuntimeStatus\(previewRuntimeStatus\)/)
  assert.match(refreshSource, /renderSelectedVirtualPreviewRuntimeStatus\(previewRuntimeStatus\)/)
  assert.match(refreshSource, /renderEventLog\(exported\.event_log \?\? \[\]\)/)
  assert.match(refreshSource, /renderDataflowStateView\(exported\)/)
  assert.match(refreshSource, /renderUnityDiagnosticsView\(previewRuntimeStatus\)/)
  assert.match(dataflowSource, /t\('dataflow\.parameterBases'\)/)
  assert.doesNotMatch(dataflowSource, /'Parameter Bases'|'Parameter Patches'|'Result Versions'|'Geometry Artifacts'/)
})

test('stored browser language locales normalize to supported workbench resources', () => {
  const normalizeStart = appSource.indexOf('function normalizeWorkflowLanguage')
  const normalizeEnd = appSource.indexOf('const state =', normalizeStart)
  assert.notEqual(normalizeStart, -1)
  assert.notEqual(normalizeEnd, -1)

  const normalizeWorkflowLanguage = new Function(`${appSource.slice(normalizeStart, normalizeEnd)}; return normalizeWorkflowLanguage`)()
  assert.equal(normalizeWorkflowLanguage('zh'), 'zh')
  assert.equal(normalizeWorkflowLanguage('zh-CN'), 'zh')
  assert.equal(normalizeWorkflowLanguage('zh_CN'), 'zh')
  assert.equal(normalizeWorkflowLanguage('en-US'), 'en')
  assert.equal(normalizeWorkflowLanguage('unsupported'), 'zh')
  assert.equal(normalizeWorkflowLanguage(null), 'zh')

  assert.match(appSource, /language:\s*normalizeWorkflowLanguage\(localStorage\.getItem\('workflow-language'\)\)/)
  const bootstrapStart = appSource.indexOf('function bootstrap()')
  const bootstrapEnd = appSource.indexOf('function bindEvents()', bootstrapStart)
  const bootstrapSource = appSource.slice(bootstrapStart, bootstrapEnd)
  assert.match(bootstrapSource, /localStorage\.setItem\('workflow-language', state\.language\)/)
})

test('machining start preserves the current session payload and only appends operation identity when supported', () => {
  const start = appSource.indexOf('async function startSelectedVirtualCutting')
  const end = appSource.indexOf('function handleVirtualPreviewFailure', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const cuttingFunction = appSource.slice(start, end)

  assert.match(cuttingFunction, /operation\s*\?\s*appendPreviewOperationToMachiningJobPayload\(session\.unity_payload, operation\)\s*:\s*session\.unity_payload/)
  assert.doesNotMatch(cuttingFunction, /buildUnityMachiningJobPayload\(/)
})
test('Unity preview runtime UI maps lifecycle states to concise operator messages', () => {
  assert.match(previewRuntimeStatusViewSource, /function previewRuntimeStatusLabel\(status/)
  assert.match(previewRuntimeStatusViewSource, /Preview command available; Unity idle unconfirmed/)
  assert.match(previewRuntimeStatusViewSource, /virtual\.previewStatus\.busy/)
  assert.doesNotMatch(previewRuntimeStatusViewSource, /Recovering Unity runtime: wait/)
  assert.match(previewRuntimeStatusViewSource, /Unity Preview Status: Reloading Unity runtime/)
  assert.match(previewRuntimeStatusViewSource, /Runtime faulted; reload Unity runtime/)
  assert.match(previewRuntimeStatusViewSource, /Preview interrupted; reload Unity runtime/)
  assert.match(appSource, /function renderPreviewRuntimeStatus/)
  assert.match(appSource, /function renderSelectedVirtualPreviewRuntimeStatus/)
  assert.doesNotMatch(appSource, /wait until preview_runtime_status\.safe_to_preview is true/)
})

test('preview runtime labels resolve the current Canvas identity before falling back to historical session text', () => {
  const labelStart = appSource.indexOf('function previewRuntimeNodeDisplayLabel')
  const labelEnd = appSource.indexOf('function currentPreviewRuntimeStatus', labelStart)
  assert.notEqual(labelStart, -1)
  assert.notEqual(labelEnd, -1)
  const labelSource = appSource.slice(labelStart, labelEnd)

  assert.match(labelSource, /findNode\(nodeId\)/)
  assert.match(labelSource, /workflowNodeDisplayLabel\(node\)/)
  assert.match(labelSource, /fallback \?\? shortPreviewNodeLabel\(nodeId\)/)

  const previewStatusStart = appSource.indexOf('function currentPreviewRuntimeStatus()')
  const previewStatusEnd = appSource.indexOf('function updatePreviewRuntimeStatus', previewStatusStart)
  const previewStatusSource = appSource.slice(previewStatusStart, previewStatusEnd)
  assert.match(previewStatusSource, /node_short_label: previewRuntimeNodeDisplayLabel\(/)
})

test('Unity preview runtime canvas status is scoped to the selected virtual node', () => {
  const renderStart = appSource.indexOf('function renderPreviewRuntimeStatus')
  const selectedStart = appSource.indexOf('function renderSelectedVirtualPreviewRuntimeStatus', renderStart)
  const selectedEnd = appSource.indexOf('function renderVirtualDockControls', selectedStart)
  assert.notEqual(renderStart, -1)
  assert.notEqual(selectedStart, -1)
  assert.notEqual(selectedEnd, -1)
  const renderPreviewRuntimeStatus = appSource.slice(renderStart, selectedStart)
  const renderSelectedVirtualPreviewRuntimeStatus = appSource.slice(selectedStart, selectedEnd)

  assert.doesNotMatch(renderPreviewRuntimeStatus, /elements\.graphStatus\.textContent/)
  assert.match(renderSelectedVirtualPreviewRuntimeStatus, /selectedNode\(\)/)
  assert.match(renderSelectedVirtualPreviewRuntimeStatus, /selected\.type !== 'virtual'/)
  assert.match(renderSelectedVirtualPreviewRuntimeStatus, /elements\.graphStatus\.textContent\s*=\s*previewRuntimeStatusLabel\(status, t\)/)
  assert.match(appSource, /renderSelectedVirtualPreviewRuntimeStatus\(previewRuntimeStatus\)/)
  assert.match(appSource, /renderSelectedVirtualPreviewRuntimeStatus\(\)/)
})

test('Unity runtime fault state blocks preview commands after a recoverable warning', () => {
  assert.match(appSource, /function signature mismatch/)
  assert.match(appSource, /status\.status === 'runtime_unstable'/)
  assert.match(previewRuntimeStatusViewSource, /Runtime faulted; reload Unity runtime/)

  const start = appSource.indexOf('async function previewSelectedVirtualCutting')
  const end = appSource.indexOf('function waitForUnityMachiningCompletion', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const previewFunction = appSource.slice(start, end)
  const runtimeStatusIndex = previewFunction.indexOf('state.virtualMachining?.runtimeStatus?.()')
  const inFlightIndex = previewFunction.indexOf('state.virtualPreviewInFlight')
  const startPreviewIndex = previewFunction.indexOf('state.virtualPreviewInFlight = true')
  assert.ok(runtimeStatusIndex >= 0)
  assert.ok(inFlightIndex >= 0)
  assert.ok(startPreviewIndex >= 0)
  assert.ok(runtimeStatusIndex < startPreviewIndex)
  assert.match(previewFunction, /runtime_unstable/)
  assert.match(previewFunction, /return/)
})

test('a missing Unity completion callback quarantines the runtime before any later preview can reuse it', () => {
  const start = appSource.indexOf('async function startSelectedVirtualCutting')
  const end = appSource.indexOf('function handleVirtualPreviewFailure', start)
  const cuttingFunction = appSource.slice(start, end)

  assert.match(cuttingFunction, /const timeoutMessage = 'Unity machining completed callback timed out\.'/)
  assert.match(cuttingFunction, /state\.virtualMachining\?\.quarantineRuntime\?\.\(timeoutMessage\)/)
})

test('scene-input and machining waiters are cancelled when a command fails or the Unity runtime faults', () => {
  const prepareStart = appSource.indexOf('async function prepareSelectedVirtualMachiningScene')
  const prepareEnd = appSource.indexOf('function markUnitySceneInputConfirmed', prepareStart)
  const prepareFunction = appSource.slice(prepareStart, prepareEnd)
  const sceneWaitStart = appSource.indexOf('function waitForUnitySceneInputReady')
  const sceneWaitEnd = appSource.indexOf('async function reloadVirtualMachiningRuntime', sceneWaitStart)
  const sceneWait = appSource.slice(sceneWaitStart, sceneWaitEnd)
  const machiningWaitStart = appSource.indexOf('function waitForUnityMachiningCompletion')
  const machiningWaitEnd = appSource.indexOf('function waitForUnitySceneInputReady', machiningWaitStart)
  const machiningWait = appSource.slice(machiningWaitStart, machiningWaitEnd)

  assert.match(appSource, /activeUnityScenePreparationAbortController/)
  assert.match(appSource, /abortActiveUnityScenePreparation\(error\)/)
  assert.match(prepareFunction, /new AbortController\(\)/)
  assert.match(prepareFunction, /abortController\.abort\(error\)/)
  assert.match(sceneWait, /signal\?\.addEventListener\?\.\('abort', handleAbort/)
  assert.match(sceneWait, /signal\?\.removeEventListener\?\.\('abort', handleAbort\)/)
  assert.match(machiningWait, /signal\?\.addEventListener\?\.\('abort', handleAbort/)
  assert.match(machiningWait, /signal\?\.removeEventListener\?\.\('abort', handleAbort\)/)
})

test('operation-v1 callbacks require the complete operation identity while legacy callbacks retain session compatibility', () => {
  const captureStart = appSource.indexOf('function captureUnityGeometryArtifact')
  const captureEnd = appSource.indexOf('function captureUnityGeometryArtifact', captureStart + 1)
  const captureFunction = appSource.slice(captureStart, captureEnd === -1 ? captureStart + 1800 : captureEnd)
  const waitStart = appSource.indexOf('function waitForUnityMachiningCompletion')
  const waitEnd = appSource.indexOf('function previewRuntimeNodeDisplayLabel', waitStart)
  const waitFunction = appSource.slice(waitStart, waitEnd)

  assert.match(captureFunction, /isMatchingPreviewOperationEvent\(detail,\s*operation,\s*'machining_completed'\)/)
  assert.match(captureFunction, /unityEventVisualizationSessionId\(detail\)/)
  assert.match(waitFunction, /isMatchingPreviewOperationEvent\(detail,\s*operation,\s*'machining_completed'\)/)
  assert.match(waitFunction, /completedSessionId !== sessionId/)
  assert.doesNotMatch(waitFunction, /UnityMaterialRemovalPreviewCompleted/)
})
test('Unity dock exposes one primary preview operation and collapses maintenance controls', () => {
  assert.match(indexSource, /id="runTechnicalPreviewShortcut"/)
  assert.doesNotMatch(indexSource, /id="prepareVirtualScene"/)
  assert.doesNotMatch(indexSource, /id="applyVirtualErrorCloud"/)
  assert.doesNotMatch(indexSource, /id="startVirtualCutting"/)
  assert.match(indexSource, /id="reloadVirtualRuntime"/)
  assert.match(indexSource, /id="resetVirtualScene"/)

  assert.match(appSource, /prepareSelectedVirtualMachiningScene/)
  assert.match(appSource, /startSelectedVirtualCutting/)
  assert.match(appSource, /reloadVirtualMachiningRuntime/)
  assert.match(appSource, /actions\.reloadUnityRuntime/)
})

test('Unity dock keeps the one-click preview primary and collapses peer advanced controls', () => {
  assert.match(indexSource, /id="runTechnicalPreviewShortcut"/)
  assert.match(indexSource, /<details class="virtual-advanced-disclosure" data-virtual-manual-controls>/)
  assert.match(indexSource, /<details class="virtual-advanced-disclosure" data-virtual-geometry-controls>/)
  assert.match(indexSource, /data-i18n="virtual\.manualSceneControls"/)
  assert.match(appSource, /'virtual\.manualSceneControls':/)
})



test('Unity dock event binding statements stay separated', () => {
  const reloadIndex = eventBindingControllerSource.indexOf("target: elements.reloadVirtualRuntime, type: 'click'")
  const resetIndex = eventBindingControllerSource.indexOf("target: elements.resetVirtualScene, type: 'click'")
  assert.ok(reloadIndex >= 0)
  assert.ok(resetIndex >= 0)
  assert.ok(reloadIndex < resetIndex)
})
test('Unity dock binds only the primary preview operation and maintenance controls', () => {
  assert.ok(eventBindingControllerSource.includes("target: elements.runTechnicalPreviewShortcut, type: 'click', handler: handle('runTechnicalPreviewShortcut')"))
  assert.ok(!eventBindingControllerSource.includes("target: elements.prepareVirtualScene, type: 'click'"))
  assert.ok(!eventBindingControllerSource.includes("target: elements.applyVirtualErrorCloud, type: 'click'"))
  assert.ok(!eventBindingControllerSource.includes("target: elements.startVirtualCutting, type: 'click'"))
  assert.ok(eventBindingControllerSource.includes("target: elements.reloadVirtualRuntime, type: 'click', handler: handle('reloadVirtualRuntime')"))
  assert.ok(appSource.includes('reloadVirtualRuntime: () => void reloadVirtualMachiningRuntime(),'))
})
test('node Preview Cutting delegates to the same technical preview orchestration as the Unity dock', () => {
  const start = appSource.indexOf('async function previewSelectedVirtualCutting')
  const end = appSource.indexOf('function waitForUnityMachiningCompletion', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const previewFunction = appSource.slice(start, end)

  assert.match(previewFunction, /return runTechnicalPreviewShortcut\(\)/)
})

test('technical preview shortcut composes the existing preview handlers without duplicate cloud commands', () => {
  assert.match(indexSource, /id="runTechnicalPreviewShortcut"/)
  assert.match(domRefsSource, /runTechnicalPreviewShortcut:\s*'#runTechnicalPreviewShortcut'/)
  assert.match(eventBindingControllerSource, /target: elements\.runTechnicalPreviewShortcut, type: 'click'/)
  assert.match(appSource, /import \{ createTechnicalPreviewPlan, runTechnicalPreviewOrchestration \} from '\.\/ui\/technicalPreviewShortcut\.js'/)

  const start = appSource.indexOf('async function runTechnicalPreviewShortcut')
  const end = appSource.indexOf('function selectedVirtualPreviewContext', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const shortcut = appSource.slice(start, end)

  assert.match(shortcut, /createTechnicalPreviewPlan/)
  assert.match(shortcut, /await runTechnicalPreviewOrchestration\(/)
  assert.match(shortcut, /prepareScene:\s*\(\{\s*onStage\s*\}\)\s*=>\s*prepareSelectedVirtualMachiningScene\(\{\s*onStage\s*\}\)/)
  assert.match(shortcut, /startMachining:\s*\(\{\s*onStage,\s*prepared\s*\}\)\s*=>\s*startSelectedVirtualCutting\(\{\s*onStage,\s*prepared\s*\}\)/)
  assert.doesNotMatch(shortcut, /applyCurrentVirtualMachiningErrorCloud|showWallErrorField/)
  assert.doesNotMatch(shortcut, /state\.virtualMachining\.(?:resetScene|loadScene|importTriDexelImage|startMaterialRemovalPreview)/)
  assert.doesNotMatch(shortcut, /captureUnityGeometryArtifact/)
})

test('technical preview shortcut uses the concise primary-operation name in both languages', () => {
  assert.match(indexSource, /data-i18n="actions\.technicalPreviewShortcut">Execute preview process</)
  assert.match(appSource, /'actions\.technicalPreviewShortcut': '执行预览工序'/)
  assert.match(appSource, /'actions\.technicalPreviewShortcut': 'Execute preview process'/)
})

test('technical preview shortcut honors unsafe preview evidence before and after scene preparation', () => {
  const guardStart = appSource.indexOf('function blockIfVirtualPreviewUnavailable')
  const guardEnd = appSource.indexOf('function technicalPreviewGuardReason', guardStart)
  assert.notEqual(guardStart, -1)
  assert.notEqual(guardEnd, -1)
  const guard = appSource.slice(guardStart, guardEnd)
  assert.match(guard, /const previewStatus = currentPreviewRuntimeStatus\(\)/)
  assert.match(guard, /!frontendPreviewCommandAllowed\(previewStatus\)/)

  const dockStart = appSource.indexOf('function renderVirtualDockControls')
  const dockEnd = appSource.indexOf('function setButtonDisabled', dockStart)
  const dock = appSource.slice(dockStart, dockEnd)
  assert.match(dock, /const previewPermitted = frontendPreviewCommandAllowed\(status\)/)
  assert.match(dock, /allowed: isVirtual && previewPermitted/)

  const shortcutStart = appSource.indexOf('async function runTechnicalPreviewShortcut')
  const shortcutEnd = appSource.indexOf('function selectedVirtualPreviewContext', shortcutStart)
  const shortcut = appSource.slice(shortcutStart, shortcutEnd)
  assert.match(shortcut, /interruption:\s*\(\)\s*=>\s*technicalPreviewInterruption\(sessionId\)/)
  assert.match(shortcut, /targetStillMatches:\s*\(\)\s*=>\s*technicalPreviewTargetMatches\(nodeId, sessionId\)/)
})

test('scene preparation stops before later Unity commands after new interruption evidence', () => {
  const start = appSource.indexOf('async function prepareVirtualMachiningSceneForSession')
  const end = appSource.indexOf('async function startSelectedVirtualCutting', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const prepare = appSource.slice(start, end)
  const resetIndex = prepare.indexOf('await state.virtualMachining.resetScene()')
  const importIndex = prepare.indexOf('await state.virtualMachining.importTriDexelImage')
  const firstInterruptionIndex = prepare.indexOf('throwIfVirtualPreviewInterrupted(session.visualization_session_id)', resetIndex)
  const secondInterruptionIndex = prepare.indexOf('throwIfVirtualPreviewInterrupted(session.visualization_session_id)', firstInterruptionIndex + 1)

  assert.ok(resetIndex >= 0)
  assert.ok(importIndex > resetIndex)
  assert.ok(firstInterruptionIndex > resetIndex && firstInterruptionIndex < importIndex)
  assert.ok(secondInterruptionIndex > importIndex)
  assert.doesNotMatch(prepare, /clearVirtualMachiningErrorCloud|refreshVirtualMachiningErrorCloud|showWallErrorField/)

  const selectedStart = appSource.indexOf('async function prepareSelectedVirtualMachiningScene')
  const selectedEnd = appSource.indexOf('async function prepareVirtualMachiningSceneForSession', selectedStart)
  const selectedPrepare = appSource.slice(selectedStart, selectedEnd)
  assert.match(selectedPrepare, /if \(interruption\) \{\s*onStage\?\.\('prepare-scene', interruption\)\s*return null\s*\}/)
  assert.ok(selectedPrepare.indexOf('const interruption = error?.virtualPreviewInterruption') < selectedPrepare.indexOf('handleVirtualPreviewFailure(error, node, session'))
})

test('timed out Unity cutting stops before session completion or artifact reporting', () => {
  const start = appSource.indexOf('async function startSelectedVirtualCutting')
  const end = appSource.indexOf('function handleVirtualPreviewFailure', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const cutting = appSource.slice(start, end)
  const timeoutStart = cutting.indexOf('if (!completionDetail)')
  const invalidatedStart = cutting.indexOf('if (completionDetail?.invalidated)', timeoutStart)
  assert.ok(timeoutStart >= 0)
  assert.ok(invalidatedStart > timeoutStart)
  const timeoutBranch = cutting.slice(timeoutStart, invalidatedStart)

  assert.match(timeoutBranch, /state\.virtualMachining\?\.quarantineRuntime\?\.\(timeoutMessage\)/)
  assert.match(timeoutBranch, /status: 'runtime_unstable'/)
  assert.doesNotMatch(timeoutBranch, /completeVisualizationSession/)
  assert.doesNotMatch(timeoutBranch, /artifact-captured-unconfirmed-idle/)
})

test('Prepare Scene clears preview in-flight before refreshing dock controls', () => {
  const start = appSource.indexOf('async function prepareSelectedVirtualMachiningScene')
  const end = appSource.indexOf('async function prepareVirtualMachiningSceneForSession', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const prepareFunction = appSource.slice(start, end)

  const clearIndex = prepareFunction.indexOf('state.virtualPreviewInFlight = false')
  const publishIndex = prepareFunction.lastIndexOf('publishWorkflowRuntimeState()')
  const renderIndex = prepareFunction.lastIndexOf('renderGraph()')

  assert.ok(clearIndex >= 0)
  assert.ok(publishIndex >= 0)
  assert.ok(renderIndex >= 0)
  assert.ok(clearIndex < publishIndex)
  assert.ok(clearIndex < renderIndex)
})



test('Arrange Canvas passes current workflow edges to the semantic layout', () => {
  const start = appSource.indexOf('function arrangeCanvasNodes')
  const end = appSource.indexOf('function deleteSelectedNode', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const arrangeFunction = appSource.slice(start, end)

  assert.ok(arrangeFunction.includes('edges: state.edges,'))
})

test('Arrange Canvas measures a scrollbar-independent viewport width, not the zoom-sensitive client width', () => {
  const start = appSource.indexOf('function canvasLayoutWidth()')
  const end = appSource.indexOf('function arrangeCanvasNodes()', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const layoutWidthSource = appSource.slice(start, end)
  assert.match(layoutWidthSource, /getBoundingClientRect/)
  assert.match(layoutWidthSource, /canvasRect\?\.width/)
  assert.doesNotMatch(layoutWidthSource, /clientWidth/)

  const arrangeStart = appSource.indexOf('function arrangeCanvasNodes()')
  const arrangeEnd = appSource.indexOf('function deleteSelectedNode()', arrangeStart)
  const arrangeSource = appSource.slice(arrangeStart, arrangeEnd)
  assert.match(arrangeSource, /const canvasWidth = canvasLayoutWidth\(\)/)
  assert.doesNotMatch(arrangeSource, /canvasViewport/)
})

test('workflow IA first slice moves node creation and demo controls out of graph toolbar', () => {
  assert.match(indexSource, /id="nodeLibrary"/)
  assert.match(indexSource, /data-node-section="process"/)
  assert.match(indexSource, /data-node-section="logic"/)
  assert.match(indexSource, /data-node-section="virtual"/)
  assert.match(indexSource, /id="examplesDevTools"/)

  const toolbarStart = indexSource.indexOf('<div class="graph-toolbar">')
  const canvasStart = indexSource.indexOf('<div id="graphCanvas"', toolbarStart)
  assert.notEqual(toolbarStart, -1)
  assert.notEqual(canvasStart, -1)
  const toolbar = indexSource.slice(toolbarStart, canvasStart)

  assert.doesNotMatch(toolbar, /id="logicNodeKind"/)
  assert.doesNotMatch(toolbar, /id="addLogicNode"/)
  assert.doesNotMatch(toolbar, /id="addVirtualNode"/)
  assert.doesNotMatch(toolbar, /id="loadClosedLoopDemo"/)
  assert.doesNotMatch(toolbar, /id="loadTriDexelExportDemo"/)
  assert.doesNotMatch(toolbar, /id="clearLinks"/)
  assert.doesNotMatch(toolbar, /id="openNodeConfig"/)
  assert.doesNotMatch(toolbar, /id="openStandalone"/)

  const nodeLibraryStart = indexSource.indexOf('id="nodeLibrary"')
  const canvasPanelStart = indexSource.indexOf('<section class="canvas-panel"', nodeLibraryStart)
  assert.notEqual(nodeLibraryStart, -1)
  assert.notEqual(canvasPanelStart, -1)
  const nodeLibrary = indexSource.slice(nodeLibraryStart, canvasPanelStart)

  assert.match(nodeLibrary, /id="processCatalog"/)
  assert.match(nodeLibrary, /id="logicCatalog"/)
  assert.match(nodeLibrary, /id="virtualCatalog"/)
  assert.match(nodeLibrary, /id="nodeLibraryDragHint"/)
  assert.doesNotMatch(nodeLibrary, /id="logicNodeKind"/)
  assert.doesNotMatch(nodeLibrary, /id="addLogicNode"/)
  assert.doesNotMatch(nodeLibrary, /id="addVirtualNode"/)
  assert.match(nodeLibrary, /id="loadClosedLoopDemo"/)
  assert.match(nodeLibrary, /id="loadTriDexelExportDemo"/)
})



test('edge context menu deletes one selected workflow link', () => {
  assert.match(indexSource, /id="edgeMenu"/)
  assert.match(indexSource, /id="menuDeleteLink"/)
  assert.doesNotMatch(indexSource, /id="menuClearLinks"/)
  assert.match(stylesSource, /\.edge-path\s*\{[\s\S]*pointer-events:\s*stroke/)
  assert.match(appSource, /data-edge-index="\$\{edge\.realEdgeIndex\}"/)
  assert.match(appSource, /const projectedEdges = currentGraphPresentation\?\.edges \?\? \[\]/)
  assert.match(appSource, /addEventListener\('contextmenu'[\s\S]*showEdgeMenu/)
  assert.match(appSource, /function deleteSelectedEdge\(\)/)
  assert.match(appSource, /state\.edges\s*=\s*state\.edges\.filter\(\(_edge, index\) => index !== state\.selectedEdgeIndex\)/)
})
test('toolbar node-level actions remain available through the node context menu after IA cleanup', () => {
  const toolbarStart = indexSource.indexOf('<div class="graph-toolbar">')
  const canvasStart = indexSource.indexOf('<div id="graphCanvas"', toolbarStart)
  const toolbar = indexSource.slice(toolbarStart, canvasStart)

  assert.doesNotMatch(toolbar, /id="clearLinks"/)
  assert.doesNotMatch(toolbar, /id="openNodeConfig"/)
  assert.doesNotMatch(toolbar, /id="openStandalone"/)

  assert.match(indexSource, /id="menuConfigure"/)
  assert.match(indexSource, /id="menuOpenApp"/)
  assert.doesNotMatch(indexSource, /id="menuClearLinks"/)
})

test('Virtual Machining dock exposes a compact selected-VM context summary in its header', () => {
  assert.match(indexSource, /id="virtualDockContext"/)
  assert.match(indexSource, /class="virtual-context-label" data-i18n="virtual\.hud\.operatorContext"/)
  assert.match(indexSource, /class="virtual-context-name" id="virtualDockContextSummary"/)
  assert.match(indexSource, /id="virtualDockSession"/)
  assert.match(indexSource, /id="virtualDockResult"/)
  assert.match(indexSource, /id="virtualDockArtifact"/)
  assert.match(indexSource, /id="virtualDockInputArtifact"/)
  assert.doesNotMatch(indexSource, /id="virtualDockNode"|id="virtualDockThickness"|id="virtualDockErrorLegend"|id="virtualDockPreparedScene"/)
  assert.doesNotMatch(domRefsSource, /virtualDockNode|virtualDockThickness|virtualDockErrorLegend/)
  assert.match(appSource, /function renderVirtualDockContext/)
  assert.match(appSource, /createUnityOperatorView\(/)
})

test('Virtual Machining dock renders the read-only industrial evidence projection without issuing Unity commands', () => {
  assert.match(indexSource, /id="virtualOperatorSteps"/)
  assert.match(indexSource, /id="virtualOperatorStepsSummary"/)
  assert.match(indexSource, /id="virtualOperatorStepList"/)
  assert.match(domRefsSource, /virtualOperatorStepList:\s*'#virtualOperatorStepList'/)
  assert.match(appSource, /import \{ createUnityOperatorView \} from '\.\/ui\/unityOperatorView\.js'/)

  const start = appSource.indexOf('function renderVirtualDockContext')
  const end = appSource.indexOf('function setElementText', start)
  const renderer = appSource.slice(start, end)

  assert.match(renderer, /createUnityOperatorView\(/)
  assert.match(renderer, /virtualOperatorStepList/)
  assert.doesNotMatch(renderer, /virtualDockPreparedScene|preparedOwner|preparedEvidence/)
  assert.doesNotMatch(renderer, /state\.workflowState\s*=/)
  assert.doesNotMatch(renderer, /virtualMachining\.(?:resetScene|loadScene|importTriDexelImage|showWallErrorField|startMaterialRemovalPreview)/)
})

test('Virtual Machining dock groups preview controls with operator-facing hints', () => {
  assert.match(indexSource, /class="virtual-control-group"/)
  assert.match(indexSource, /data-i18n="virtual.sceneControls"/)
  assert.match(indexSource, /data-i18n="virtual.artifactControls"/)
  assert.match(indexSource, /data-i18n="virtual.manualSceneControls"/)
  assert.doesNotMatch(indexSource, /applyErrorCloudHelp|startCuttingHelp/)
  assert.match(appSource, /'virtual\.sceneControls'/)
  assert.match(appSource, /'virtual\.artifactControls'/)
  assert.match(appSource, /'virtual\.manualSceneControls'/)
})
test('Bottom panel owns run output and event log instead of the right rail', () => {
  assert.match(indexSource, /id="bottomPanel"/)
  assert.match(indexSource, /data-bottom-panel="event-log"/)
  assert.match(indexSource, /id="eventLogList"/)

  const canvasPanelStart = indexSource.indexOf('<section class="canvas-panel"')
  const rightRailStart = indexSource.indexOf('<aside class="right-rail"', canvasPanelStart)
  assert.notEqual(canvasPanelStart, -1)
  assert.notEqual(rightRailStart, -1)
  const canvasPanel = indexSource.slice(canvasPanelStart, rightRailStart)
  assert.match(canvasPanel, /id="bottomPanel"/)
  assert.match(canvasPanel, /id="eventLogList"/)

  const rightRailEnd = indexSource.indexOf('</aside>', rightRailStart)
  const rightRail = indexSource.slice(rightRailStart, rightRailEnd)
  assert.doesNotMatch(rightRail, /id="eventLogList"/)
  assert.doesNotMatch(rightRail, /runtime-panel/)
})

test('Snapshot commands remain global and no longer occupy a bottom panel tab', () => {
  assert.match(indexSource, /id="exportRunSnapshot"/)
  assert.match(indexSource, /id="importRunSnapshot"/)
  assert.doesNotMatch(indexSource, /data-bottom-tab="snapshot"/)
  assert.doesNotMatch(indexSource, /data-bottom-panel="snapshot"/)
})

test('Bottom panel exposes read-only dataflow state and Unity diagnostics tabs', () => {
  assert.match(indexSource, /data-bottom-tab="dataflow-state"/)
  assert.match(indexSource, /data-bottom-panel="dataflow-state"/)
  assert.match(indexSource, /id="dataflowStateSummary"/)
  assert.match(indexSource, /id="dataflowStateContent"/)
  assert.match(indexSource, /data-bottom-tab="unity-diagnostics"/)
  assert.match(indexSource, /data-bottom-panel="unity-diagnostics"/)
  assert.match(indexSource, /id="unityDiagnosticsSummary"/)
  assert.match(indexSource, /id="unityDiagnosticsContent"/)
  assert.match(appSource, /function renderDataflowStateView/)
  assert.match(appSource, /function renderUnityDiagnosticsView/)
  assert.match(appSource, /renderDataflowStateView\(exported\)/)
  assert.match(appSource, /renderUnityDiagnosticsView\(previewRuntimeStatus\)/)
})
test('Bottom panel tabs are wired to switch visible output panels', () => {
  assert.match(appSource, /function selectBottomPanel\(panelName\)/)
  assert.match(appSource, /querySelectorAll\('\[data-bottom-tab\]'\)/)
  assert.match(appSource, /querySelectorAll\('\[data-bottom-panel\]'\)/)
  assert.match(appSource, /button\.dataset\.bottomTab === target/)
  assert.match(appSource, /panel\.dataset\.bottomPanel === target/)
  assert.match(appSource, /localStorage\.setItem\('workflow-bottom-panel-tab', target\)/)
})

test('Bottom Inspector is the first-run default without overriding a saved output tab during canvas selection', () => {
  const restoreStart = appSource.indexOf('function restoreBottomPanelState()')
  const restoreEnd = appSource.indexOf('function toggleBottomPanel', restoreStart)
  assert.notEqual(restoreStart, -1)
  assert.notEqual(restoreEnd, -1)
  const restoreBottomPanelState = appSource.slice(restoreStart, restoreEnd)

  assert.match(restoreBottomPanelState, /localStorage\.getItem\('workflow-bottom-panel-tab'\) \|\| 'inspector'/)
  assert.match(restoreBottomPanelState, /selectBottomPanel\(savedTab\)/)

  for (const savedTab of ['event-log', 'dataflow-state', 'unity-diagnostics']) {
    assert.match(indexSource, new RegExp(`data-bottom-tab="${savedTab}"`))
    assert.match(indexSource, new RegExp(`data-bottom-panel="${savedTab}"`))
  }

  const selectNodeStart = appSource.indexOf('function selectNode(nodeId')
  const selectNodeEnd = appSource.indexOf('function renderInspector()', selectNodeStart)
  assert.notEqual(selectNodeStart, -1)
  assert.notEqual(selectNodeEnd, -1)
  assert.doesNotMatch(appSource.slice(selectNodeStart, selectNodeEnd), /selectBottomPanel\(/)
})
test('workbench layout migration reopens Bottom Panel after IA layout changes', () => {
  assert.match(appSource, /const WORKBENCH_LAYOUT_VERSION/)
  assert.match(appSource, /const WORKBENCH_LAYOUT_VERSION_STORAGE_KEY/)
  assert.ok(appSource.includes('function migrateWorkbenchLayoutState('))
  assert.ok(appSource.includes('migrateWorkbenchLayoutState()'))
  assert.ok(appSource.includes("localStorage.removeItem('workflow-bottom-panel-collapsed')"))
  assert.ok(appSource.includes("localStorage.removeItem('workflow-unity-focus-layout')"))
  const bootstrapStart = appSource.indexOf('function bootstrap()')
  const restoreStart = appSource.indexOf('restoreBottomPanelState()', bootstrapStart)
  const migrateStart = appSource.indexOf('migrateWorkbenchLayoutState()', bootstrapStart)
  assert.ok(bootstrapStart >= 0)
  assert.ok(migrateStart >= 0)
  assert.ok(restoreStart >= 0)
  assert.ok(migrateStart < restoreStart)
})

test('Bottom panel can collapse while preserving the selected tab', () => {
  assert.match(indexSource, /id="toggleBottomPanel"/)
  assert.match(indexSource, /aria-controls="bottomPanel"/)
  const toggle = indexSource.match(/<button\b[^>]*id="toggleBottomPanel"[^>]*>[\s\S]*?<\/button>/i)?.[0]
  assert.ok(toggle)
  assert.match(toggle, /data-i18n-aria-label="bottom\.collapsePanel"/)
  assert.match(toggle, /data-i18n-title="bottom\.collapsePanel"/)
  assert.match(toggle, /href="#workbench-icon-chevron-down"/)
  assert.doesNotMatch(toggle, /data-i18n="bottom\.(?:collapse|expand)"|>Collapse<|>Expand</)
  assert.match(appSource, /function toggleBottomPanel\(forceCollapsed/)
  assert.match(appSource, /localStorage\.setItem\('workflow-bottom-panel-collapsed'/)
  assert.match(appSource, /localStorage\.setItem\('workflow-bottom-panel-tab'/)
  assert.match(appSource, /localStorage\.getItem\('workflow-bottom-panel-tab'\)/)
  assert.match(stylesSource, /\.bottom-panel\.collapsed/)
  assert.match(stylesSource, /\.bottom-panel\.collapsed \.bottom-panel-body/)
  const toggleStart = appSource.indexOf('function toggleBottomPanel(forceCollapsed)')
  const toggleEnd = appSource.indexOf('function restoreWorkbenchLayout()', toggleStart)
  const toggleSource = appSource.slice(toggleStart, toggleEnd)
  assert.doesNotMatch(toggleSource, /textContent\s*=/)
  assert.match(toggleSource, /updateCollapseToggleControl\(elements\.toggleBottomPanel/)
})

test('Collapsed bottom panel remains visible as a minimized strip with an expand control', () => {
  assert.ok(stylesSource.includes('.canvas-panel.bottom-panel-collapsed {'))
  assert.ok(stylesSource.includes('grid-template-rows: auto minmax(0, 1fr) 0 minmax(44px, auto);'))
  assert.ok(stylesSource.includes('.bottom-panel.collapsed {'))
  assert.ok(stylesSource.includes('min-height: 44px;'))
  assert.ok(stylesSource.includes('.bottom-panel.collapsed .bottom-tabs {'))
  assert.ok(stylesSource.includes('display: none;'))
  assert.ok(stylesSource.includes('.bottom-panel.collapsed .bottom-toggle'))
  assert.match(stylesSource, /\.bottom-panel\.collapsed header > div:first-child\s*\{[\s\S]*?display:\s*none;/)
  assert.ok(appSource.includes("elements.toggleBottomPanel?.setAttribute('aria-expanded', String(!shouldCollapse))"))
})

test('Collapsed bottom panel releases the canvas grid row instead of only hiding content', () => {
  assert.match(appSource, /closest\('\.canvas-panel'\)\?\.classList\.toggle\('bottom-panel-collapsed', shouldCollapse\)/)
  assert.match(stylesSource, /\.canvas-panel\.bottom-panel-collapsed/)
  assert.match(stylesSource, /grid-template-rows:\s*auto minmax\(0, 1fr\) 0 minmax\(44px, auto\)/)
})

test('Unity diagnostics renders a runtime warning card only when the runtime actually reports one', () => {
  assert.match(appSource, /const runtimeWarning = String\(status\.last_runtime_warning \?\? ''\)\.trim\(\)/)
  assert.match(appSource, /\.\.\.\(runtimeWarning \? \[stateSummaryCard\(t\('diagnostics\.runtimeWarning'\), runtimeWarning\)\] : \[\]\)/)
  assert.match(appSource, /'diagnostics\.runtimeWarning': 'Runtime warning'/)
  assert.match(previewRuntimeStatusViewSource, /function previewRuntimeWarningDetail\(status/)
  assert.match(stylesSource, /\.state-card strong/)
  assert.match(stylesSource, /overflow-wrap:\s*anywhere/)
})

test('Unity diagnostics projects read-only evidence into filters and UI-only jump targets', () => {
  assert.match(appSource, /createDiagnosticsPresentation\(\{[\s\S]*?previewRuntimeStatus: status/)
  assert.match(appSource, /createDiagnosticsPresentation\(\{[\s\S]*?technicalPreviewShortcut: state\.technicalPreviewShortcut/)
  assert.match(appSource, /filterDiagnosticItems\(presentation\.items, state\.diagnosticFilters\)/)
  assert.match(appSource, /data-diagnostic-filter="source"/)
  assert.match(appSource, /data-diagnostic-filter="severity"/)
  assert.match(appSource, /data-diagnostic-jump=/)
  assert.match(appSource, /function jumpToDiagnosticTarget\(target, nodeId\)/)

  const jumpStart = appSource.indexOf('function jumpToDiagnosticTarget')
  const jumpEnd = appSource.indexOf('function stateSummaryCard', jumpStart)
  const jump = appSource.slice(jumpStart, jumpEnd)
  assert.match(jump, /selectNode\(nodeId, \{ rerender: false \}\)/)
  assert.doesNotMatch(jump, /runWorkflow\(|runTechnicalPreview|SendMessage|StartMachiningJob/)

  assert.match(appSource, /'diagnostics\.item\.guard-reason': '技术快捷操作守卫'/)
  assert.match(appSource, /'diagnostics\.item\.guard-reason': 'Technical action guard'/)

  const rightRailStart = indexSource.indexOf('<aside class="right-rail"')
  const rightRail = indexSource.slice(rightRailStart)
  const diagnosticsStart = indexSource.indexOf('<section id="bottomPanelUnityDiagnostics"')
  const diagnosticsEnd = indexSource.indexOf('<section id="bottomPanelInspector"', diagnosticsStart)
  const diagnostics = indexSource.slice(diagnosticsStart, diagnosticsEnd)
  assert.match(diagnostics, /id="virtualMachiningLog"/)
  assert.doesNotMatch(rightRail, /id="virtualMachiningLog"/)
})
test('Inspector is docked in the bottom panel so the right rail can prioritize Unity', () => {
  assert.match(indexSource, /data-bottom-tab="inspector"/)
  assert.match(indexSource, /data-bottom-panel="inspector"/)
  assert.match(indexSource, /id="inspectorTitle"/)
  assert.match(indexSource, /id="inspectorContent"/)

  const bottomPanelStart = indexSource.indexOf('<section id="bottomPanel"')
  const rightRailStart = indexSource.indexOf('<aside class="right-rail"', bottomPanelStart)
  assert.notEqual(bottomPanelStart, -1)
  assert.notEqual(rightRailStart, -1)
  const bottomPanel = indexSource.slice(bottomPanelStart, rightRailStart)
  assert.match(bottomPanel, /data-bottom-panel="inspector"/)
  assert.match(bottomPanel, /id="inspectorTitle"/)
  assert.match(bottomPanel, /id="inspectorContent"/)

  const rightRailEnd = indexSource.indexOf('</aside>', rightRailStart)
  const rightRail = indexSource.slice(rightRailStart, rightRailEnd)
  assert.doesNotMatch(rightRail, /class="inspector"/)
  assert.doesNotMatch(rightRail, /id="inspectorContent"/)
})

test('Unity dock controls are compact so the machining canvas remains the primary right-rail surface', () => {
  const diagnosticsStart = indexSource.indexOf('<section id="bottomPanelUnityDiagnostics"')
  const diagnosticsEnd = indexSource.indexOf('<section id="bottomPanelInspector"', diagnosticsStart)
  const diagnostics = indexSource.slice(diagnosticsStart, diagnosticsEnd)
  const rightRailStart = indexSource.indexOf('<aside class="right-rail"')
  const rightRail = indexSource.slice(rightRailStart)
  assert.match(diagnostics, /<details class="virtual-control-help unity-diagnostics-control-help"/)
  assert.doesNotMatch(rightRail, /virtual-control-help/)
  assert.match(indexSource, /data-i18n="virtual.controlHelpTitle"/)
  assert.match(indexSource, /class="virtual-actions virtual-actions-compact"/)
  assert.match(appSource, /'virtual\.controlHelpTitle'/)
})

test('workbench exposes component-ready regions and resizable splitter handles', () => {
  assert.match(indexSource, /id="workflowWorkbench"/)
  assert.match(indexSource, /data-workbench-region="left"/)
  assert.match(indexSource, /data-workbench-region="canvas"/)
  assert.match(indexSource, /data-workbench-region="right"/)
  assert.match(indexSource, /data-workbench-region="bottom"/)
  assert.match(indexSource, /data-workbench-widget="nodes"/)
  assert.match(indexSource, /data-workbench-widget="workflow-canvas"/)
  assert.match(indexSource, /data-workbench-widget="unity-machining"/)
  assert.match(indexSource, /data-workbench-widget="event-log"/)
  assert.match(indexSource, /data-workbench-widget="unity-diagnostics"/)
  assert.match(indexSource, /data-workbench-widget="inspector"/)
  assert.match(indexSource, /id="leftCanvasSplitter"/)
  assert.match(indexSource, /id="canvasRightSplitter"/)
  assert.match(indexSource, /id="canvasBottomSplitter"/)
  assert.match(indexSource, /data-layout-splitter="left-canvas"/)
  assert.match(indexSource, /data-layout-splitter="canvas-right"/)
  assert.match(indexSource, /data-layout-splitter="canvas-bottom"/)
  assert.match(indexSource, /role="separator"/)
})

test('workbench splitters persist layout preferences without touching workflow state', () => {
  assert.match(stylesSource, /--workbench-left-width/)
  assert.match(stylesSource, /--workbench-right-width/)
  assert.match(stylesSource, /--workbench-bottom-height/)
  assert.match(appSource, /const WORKBENCH_LAYOUT_STORAGE_KEY/)
  assert.ok(appSource.includes('function restoreWorkbenchLayout('))
  assert.ok(appSource.includes('function bindWorkbenchSplitters('))
  assert.ok(appSource.includes('function resetWorkbenchLayoutPreferences('))
  assert.ok(appSource.includes('localStorage.setItem(WORKBENCH_LAYOUT_STORAGE_KEY'))
  assert.ok(appSource.includes("document.documentElement.style.setProperty('--workbench-left-width'"))
  assert.ok(appSource.includes("document.documentElement.style.setProperty('--workbench-right-width'"))
  assert.ok(appSource.includes("document.documentElement.style.setProperty('--workbench-bottom-height'"))
  assert.doesNotMatch(appSource, /resetWorkbenchLayoutPreferences[\s\S]{0,240}state\.nodes\s*=\s*\[\]/)
})

test('Unity rail has an icon-only persistent collapse control that does not touch the runtime', () => {
  assert.match(indexSource, /<aside\b[^>]*class="right-rail"[^>]*id="rightRail"/)
  const toggle = indexSource.match(/<button\b[^>]*id="toggleUnityRail"[^>]*>[\s\S]*?<\/button>/i)?.[0]
  assert.ok(toggle)
  assert.match(toggle, /aria-controls="virtualDock"/)
  assert.match(toggle, /data-i18n-aria-label="unity\.rail\.collapse"/)
  assert.match(toggle, /data-i18n-title="unity\.rail\.collapse"/)
  assert.match(toggle, /href="#workbench-icon-chevron-right"/)
  assert.doesNotMatch(toggle, />[^<]*(?:Collapse|Expand|折叠|展开)[^<]*</)
  assert.match(appSource, /function restoreUnityRailState\(\)/)
  const toggleStart = appSource.indexOf('function toggleUnityRail(forceCollapsed)')
  const toggleEnd = appSource.indexOf('function restoreWorkbenchLayout()', toggleStart)
  const toggleSource = appSource.slice(toggleStart, toggleEnd)
  assert.match(toggleSource, /localStorage\.setItem\('workflow-unity-rail-collapsed'/)
  assert.match(toggleSource, /classList\.toggle\('unity-rail-collapsed', shouldCollapse\)/)
  assert.match(toggleSource, /refreshCanvasViewportAfterLayoutChange\(\)/)
  assert.doesNotMatch(toggleSource, /virtualMachining|load\(|reload|reset|Quit|SendMessage/)
  assert.match(stylesSource, /--workbench-unity-rail-collapsed-width/)
  assert.match(stylesSource, /\.workspace\.unity-rail-collapsed/)
  assert.match(stylesSource, /\.workspace\.unity-rail-collapsed #canvasRightSplitter/)
})

test('Unity geometry artifact controls are collapsible because they are secondary to the scene', () => {
  assert.match(indexSource, /<details class="virtual-advanced-disclosure" data-virtual-geometry-controls>/)
  assert.match(indexSource, /<summary data-i18n="virtual.artifactControls">Geometry Data<\/summary>/)
  assert.match(indexSource, /id="importTriDexelArtifact"/)
  assert.match(indexSource, /id="exportTriDexelImage"/)
})

test('stylesheet entry uses an explicit version to avoid stale layout CSS', () => {
  assert.match(indexSource, /<link rel="stylesheet" href="\.\/styles\.css\?v=[^"]+" \/>/)
})

test('Unity preview availability clears stale canvas error tone without claiming that Unity is idle', () => {
  const start = appSource.indexOf('function renderSelectedVirtualPreviewRuntimeStatus')
  const end = appSource.indexOf('function renderVirtualDockControls', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const renderSelectedStatus = appSource.slice(start, end)

  assert.match(renderSelectedStatus, /document\.body\.dataset\.status\s*=\s*previewRuntimeStatusTone\(status\)/)
  assert.match(previewRuntimeStatusViewSource, /function previewRuntimeStatusTone\(status/)
  assert.match(previewRuntimeStatusViewSource, /preview_requestable/)
  assert.match(previewRuntimeStatusViewSource, /Unity idle unconfirmed/)
})

test('only operation-v1 records a confirmed scene input; it does not unlock separate cloud or cutting controls', () => {
  assert.match(appSource, /preparedVirtualSceneSessionId:\s*null/)

  const controlsStart = appSource.indexOf('function renderVirtualDockControls')
  const controlsEnd = appSource.indexOf('function setButtonDisabled', controlsStart)
  assert.notEqual(controlsStart, -1)
  assert.notEqual(controlsEnd, -1)
  const controlsFunction = appSource.slice(controlsStart, controlsEnd)
  assert.doesNotMatch(controlsFunction, /preparedVirtualSceneSessionId/)
  assert.doesNotMatch(controlsFunction, /prepareVirtualScene|applyVirtualErrorCloud|startVirtualCutting/)

  const prepareStart = appSource.indexOf('async function prepareVirtualMachiningSceneForSession')
  const applyStart = appSource.indexOf('function markUnitySceneInputConfirmed', prepareStart)
  assert.notEqual(prepareStart, -1)
  assert.notEqual(applyStart, -1)
  const prepareFunction = appSource.slice(prepareStart, applyStart)
  assert.match(prepareFunction, /if \(bridge\.mode === 'operation-v1'\)/)
  assert.match(prepareFunction, /waitForUnitySceneInputReady\(operation,\s*\{ signal:/)
  assert.match(prepareFunction, /markUnitySceneInputConfirmed\(node, session\)/)
})

test('Prepared Unity scene state is cleared when runtime data is replaced', () => {
  const restoreStart = appSource.indexOf('function restoreRuntimeSnapshot')
  const importStart = appSource.indexOf('function renderEventLog', restoreStart)
  assert.notEqual(restoreStart, -1)
  assert.notEqual(importStart, -1)
  const restoreFunction = appSource.slice(restoreStart, importStart)
  assert.match(restoreFunction, /state\.preparedVirtualSceneSessionId\s*=\s*null/)

  const runStart = appSource.indexOf('async function runVirtualMachiningNode(node)')
  const registerStart = appSource.indexOf('function buildMaterialRemovalPreviewPayload', runStart)
  assert.notEqual(runStart, -1)
  assert.notEqual(registerStart, -1)
  const runFunction = appSource.slice(runStart, registerStart)
  assert.match(runFunction, /state\.preparedVirtualSceneSessionId\s*=\s*null/)
})

test('app module entry uses an explicit UI redesign version to avoid stale preview state logic', () => {
  assert.match(indexSource, /<script type="module" src="\.\/app\.js\?v=workflow-platform-ia-ui-redesign-v\d+"/)
})




test('workbench aria labels participate in language switching', () => {
  assert.match(indexSource, /id="nodeLibrary"[^>]+data-i18n-aria-label="nodes.libraryAria"/)
  assert.match(indexSource, /id="graphCanvas"[^>]+data-i18n-aria-label="canvas.aria"/)
  assert.match(indexSource, /id="bottomPanel"[^>]+data-i18n-aria-label="bottom.aria"/)
  assert.match(indexSource, /id="virtualDock"[^>]+data-i18n-aria-label="virtual.dockAria"/)
  assert.match(appSource, /'nodes.libraryAria':/)
  assert.match(appSource, /'canvas.aria':/)
  assert.match(appSource, /'bottom.aria':/)
  assert.match(appSource, /'virtual.dockAria':/)
  assert.ok(appSource.includes("querySelectorAll('[data-i18n-aria-label]')"))
  assert.ok(appSource.includes("setAttribute('aria-label', t(element.dataset.i18nAriaLabel))"))
})
test('app.js delegates shell event wiring to the UI event binding controller', () => {
  assert.match(appSource, /import \{ bindWorkflowEventController \} from '\.\/ui\/eventBindingController\.js'/)
  assert.match(appSource, /bindWorkflowEventController\(\{/)
  const start = appSource.indexOf('function bindEvents()')
  const end = appSource.indexOf('function installUnityRuntimeErrorGuard', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const bindEventsSource = appSource.slice(start, end)
  assert.doesNotMatch(bindEventsSource, /addEventListener\(/)
})


test('command ownership cleanup keeps Inspector read-only and moves node actions to context menus', () => {
  const inspectorStart = appSource.indexOf('function logicInspectorHtml')
  const inspectorEnd = appSource.indexOf('function bindInspectorActions', inspectorStart)
  assert.notEqual(inspectorStart, -1)
  assert.notEqual(inspectorEnd, -1)
  const inspectorHtml = appSource.slice(inspectorStart, inspectorEnd)

  assert.doesNotMatch(inspectorHtml, /data-action="run"/)
  assert.doesNotMatch(inspectorHtml, /data-action="previewCutting"/)
  assert.doesNotMatch(inspectorHtml, /data-action="openApp"/)
  assert.doesNotMatch(inspectorHtml, /data-action="sendVirtual"/)
  assert.match(inspectorHtml, /inspectorCommandHintHtml/)

  assert.match(indexSource, /id="menuRun"[^>]+data-i18n="actions.runFromNode"/)
  assert.match(indexSource, /id="menuPreviewCutting"[^>]+data-i18n="actions.previewCutting"/)
  assert.match(appSource, /'actions\.runFromNode':/)
})

test('node context menu commands are scoped by selected node type', () => {
  assert.ok(appSource.includes('function updateNodeContextMenuForSelection(node'))
  assert.ok(appSource.includes('updateNodeContextMenuForSelection(selectedNode())'))

  const start = appSource.indexOf('function updateNodeContextMenuForSelection')
  const end = appSource.indexOf('function showNodeMenu', start)
  assert.notEqual(start, -1)
  assert.notEqual(end, -1)
  const updateMenu = appSource.slice(start, end)

  assert.match(updateMenu, /node\?\.type === 'virtual'/)
  assert.match(updateMenu, /canPreviewVirtualNode/)
  assert.match(updateMenu, /node\?\.type === 'process'/)
  assert.match(updateMenu, /menuPreviewCutting/)
  assert.match(updateMenu, /menuOpenApp/)
})

test('app projects process selection for Canvas without rewriting persisted selection or executor input', () => {
  assert.doesNotMatch(appSource, /function normalizeCanvasSelection\(/)
  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function nodeSpec(', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /createGraphPresentation\(\{[\s\S]*selection: \{ selectedNodeId: state\.selectedNodeId \}/)

  const restoreStart = appSource.indexOf('function restoreRuntimeSnapshot')
  const restoreEnd = appSource.indexOf('function renderEventLog', restoreStart)
  const restoreSource = appSource.slice(restoreStart, restoreEnd)
  assert.match(restoreSource, /state\.selectedNodeId = restored\.selectedNodeId/)
  assert.doesNotMatch(restoreSource, /normalizeCanvasSelection/)

  const runStart = appSource.indexOf('async function runWorkflow')
  const runEnd = appSource.indexOf('function registerVirtualVisualizationSession', runStart)
  const runSource = appSource.slice(runStart, runEnd)
  assert.doesNotMatch(runSource, /normalizeCanvasSelection/)
  assert.match(runSource, /runnable = runnableNodesForMode\(mode\)/)
  assert.match(runSource, /expandedUpstreamNodeIdsForSelected\(state\.workflowState, state\.selectedNodeId, state\.nodes, state\.edges\)/)

  const snapshotStart = appSource.indexOf('function currentRunSnapshot()')
  const snapshotEnd = appSource.indexOf('function exportCurrentRunSnapshot()', snapshotStart)
  const snapshotSource = appSource.slice(snapshotStart, snapshotEnd)
  assert.match(snapshotSource, /selectedNodeId: state\.selectedNodeId/)
})

test('keyboard Canvas context menus preserve the source rect before rerender and focus their first available command', () => {
  const keydownStart = appSource.indexOf('function handleCanvasCardKeydown')
  const keydownEnd = appSource.indexOf('function focusCanvasCard', keydownStart)
  const keydownSource = appSource.slice(keydownStart, keydownEnd)
  const contextBranch = keydownSource.slice(keydownSource.indexOf("event.key === 'ContextMenu'"))

  assert.ok(contextBranch.indexOf('const rect = event.currentTarget.getBoundingClientRect()') < contextBranch.indexOf('selectNode(nodeId)'))
  assert.ok(contextBranch.indexOf('selectNode(nodeId)') < contextBranch.indexOf('showNodeMenu('))

  const showMenuStart = appSource.indexOf('function showNodeMenu')
  const showMenuEnd = appSource.indexOf('function hideNodeMenu', showMenuStart)
  const showMenuSource = appSource.slice(showMenuStart, showMenuEnd)
  assert.ok(showMenuSource.indexOf("classList.add('visible')") < showMenuSource.indexOf('focusFirstEnabledNodeMenuItem()'))
  assert.match(appSource, /function focusFirstEnabledNodeMenuItem\(\)/)
  assert.match(appSource, /querySelector\('button:not\(\[hidden\]\):not\(\[disabled\]\)'\)/)
})

test('Virtual Dock dynamic context uses localized resources rather than hard-coded English labels', () => {
  const contextStart = appSource.indexOf('function renderVirtualDockContext')
  const contextEnd = appSource.indexOf('function setElementText', contextStart)
  const contextSource = appSource.slice(contextStart, contextEnd)

  assert.doesNotMatch(contextSource, /['`](?:Node|Session|Result|Artifact):|not ready|not available/)
  for (const key of [
    'virtual.hud.contextSummaryIdle',
    'virtual.hud.notAvailable',
  ]) {
    assert.match(contextSource, new RegExp(`t\\('${key.replaceAll('.', '\\.')}'\\)`))
    const occurrences = appSource.match(new RegExp(`'${key.replaceAll('.', '\\.')}':`, 'g')) ?? []
    assert.equal(occurrences.length, 2, `expected zh/en resources for ${key}`)
  }
  assert.match(contextSource, /t\(`virtual\.evidence\.\$\{hud\.session\.evidence\}`\)/)
  assert.match(contextSource, /t\(`virtual\.evidence\.\$\{hud\.inputArtifact\.state\}`\)/)
  assert.match(contextSource, /t\(`virtual\.evidence\.\$\{hud\.outputArtifact\.state\}`\)/)
})

test('Inspector renders Unity session evidence as bounded localized text rather than raw ready state', () => {
  const valueStart = appSource.indexOf('function inspectorPresentationValueText')
  const valueEnd = appSource.indexOf('function handleInspectorTabSelection', valueStart)
  const valueSource = appSource.slice(valueStart, valueEnd)

  assert.match(valueSource, /'session-evidence-unconfirmed': 'inspector\.value\.sessionEvidenceUnconfirmed'/)
  assert.match(appSource, /'inspector\.value\.sessionEvidenceUnconfirmed': '会话已记录；Unity 运行时未确认'/)
  assert.match(appSource, /'inspector\.value\.sessionEvidenceUnconfirmed': 'Session record available; Unity runtime unconfirmed'/)
  assert.doesNotMatch(valueSource, /Unity ready|Unity stable/)
})

test('Canvas keeps visual card drag, SVG edges, and drop points in one scrollable content coordinate system', () => {
  assert.match(appSource, /import \{[\s\S]*canvasContentDimensions,[\s\S]*canvasContentPointFromViewport,[\s\S]*clampCardDragDelta,[\s\S]*\} from '\.\/ui\/canvasViewport\.js'/)
  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function nodeSpec(', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /graphContentDimensions\(currentGraphPresentation\.cards(?:, viewport)?\)/)
  assert.match(renderGraphSource, /id="graphContent" class="graph-content"/)

  const dragStart = appSource.indexOf('function startNodeDrag')
  const dragEnd = appSource.indexOf('function handlePortClick', dragStart)
  const dragSource = appSource.slice(dragStart, dragEnd)
  assert.match(dragSource, /clampCardDragDelta\(\{/)
  assert.match(dragSource, /card: dragCard/)
  assert.doesNotMatch(dragSource, /Math\.max\(\.\.\.dragNodes\.map/)
  assert.match(dragSource, /dragNode\.x = position\.x \+ delta\.dx/)
  assert.match(dragSource, /dragNode\.y = position\.y \+ delta\.dy/)

  const edgesStart = appSource.indexOf('function renderEdges()')
  const edgesEnd = appSource.indexOf('function startNodeDrag', edgesStart)
  const edgesSource = appSource.slice(edgesStart, edgesEnd)
  assert.match(edgesSource, /graphContentElement\(\)/)
  assert.match(edgesSource, /node\.offsetLeft/)
  assert.match(edgesSource, /node\.offsetTop/)
  assert.doesNotMatch(edgesSource, /getBoundingClientRect\(/)

  const pointStart = appSource.indexOf('function canvasPointFromEvent')
  const pointEnd = appSource.indexOf('function nextNodeId', pointStart)
  const pointSource = appSource.slice(pointStart, pointEnd)
  assert.match(pointSource, /canvasContentPointFromViewport\(\{/)
  assert.match(pointSource, /scrollLeft: elements\.graphCanvas\.scrollLeft/)
  assert.match(pointSource, /scrollTop: elements\.graphCanvas\.scrollTop/)

  const graphCanvasRule = stylesSource.match(/\.graph-canvas\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  assert.match(graphCanvasRule, /overflow:\s*auto/)
  assert.match(stylesSource, /\.graph-content\s*\{[\s\S]*position:\s*relative/)
})

test('Canvas viewport provides transient fit and bounded zoom controls without changing graph persistence', () => {
  assert.match(indexSource, /id="canvasViewportControls"[^>]+role="toolbar"[^>]+aria-controls="graphCanvas"[^>]+data-i18n-aria-label="canvas\.viewportAria"/)
  assert.match(indexSource, /id="canvasFitView"[^>]+data-i18n-aria-label="canvas\.fitView"[^>]+data-i18n-title="canvas\.fitView"/)
  assert.match(indexSource, /id="canvasZoomOut"[^>]+data-i18n-aria-label="canvas\.zoomOutAria"/)
  assert.match(indexSource, /id="canvasZoomLevel"[^>]+aria-live="polite"[^>]+data-i18n-aria-label="canvas\.zoomLevelAria"/)
  assert.match(indexSource, /id="canvasZoomIn"[^>]+data-i18n-aria-label="canvas\.zoomInAria"/)

  const fitView = indexSource.match(/<button\b[^>]*id="canvasFitView"[^>]*>[\s\S]*?<\/button>/i)?.[0]
  assert.ok(fitView)
  assert.match(fitView, /href="#workbench-icon-fit-view"/)
  assert.doesNotMatch(fitView, /data-i18n="canvas\.fitView"/)

  for (const [key, selector] of [
    ['canvasFitView', '#canvasFitView'],
    ['canvasZoomOut', '#canvasZoomOut'],
    ['canvasZoomIn', '#canvasZoomIn'],
    ['canvasZoomLevel', '#canvasZoomLevel'],
  ]) {
    assert.equal(new RegExp(`${key}:\\s*'${selector}'`).test(domRefsSource), true)
  }
  assert.match(eventBindingControllerSource, /target: elements\.canvasFitView, type: 'click'/)
  assert.match(eventBindingControllerSource, /target: elements\.canvasZoomOut, type: 'click'/)
  assert.match(eventBindingControllerSource, /target: elements\.canvasZoomIn, type: 'click'/)

  for (const key of [
    'canvas.viewportAria',
    'canvas.fitView',
    'canvas.zoomOutAria',
    'canvas.zoomInAria',
    'canvas.zoomLevelAria',
  ]) {
    const occurrences = appSource.match(new RegExp(`'${key.replaceAll('.', '\\.')}':`, 'g')) ?? []
    assert.equal(occurrences.length, 2, `expected zh/en resources for ${key}`)
  }

  const stateStart = appSource.indexOf('const state = {')
  const stateEnd = appSource.indexOf('\n}\n\nlet activeWorkpiecePreview', stateStart)
  const stateSource = appSource.slice(stateStart, stateEnd)
  assert.match(stateSource, /canvasViewport:\s*\{\s*zoom:\s*1\s*\}/)

  const snapshotStart = appSource.indexOf('function currentRunSnapshot()')
  const snapshotEnd = appSource.indexOf('function exportCurrentRunSnapshot()', snapshotStart)
  const snapshotSource = appSource.slice(snapshotStart, snapshotEnd)
  assert.doesNotMatch(snapshotSource, /canvasViewport/)

  const arrangeStart = appSource.indexOf('function arrangeCanvasNodes()')
  const arrangeEnd = appSource.indexOf('function deleteSelectedNode()', arrangeStart)
  const arrangeSource = appSource.slice(arrangeStart, arrangeEnd)
  assert.doesNotMatch(arrangeSource, /canvasViewport/)
})

test('Canvas viewport uses a scaled scroll surface while returning drag, drop, and edge positions to world coordinates', () => {
  assert.match(appSource, /canvasWorldDeltaFromViewport/)
  assert.match(appSource, /canvasWorldScrollPosition/)
  assert.match(appSource, /canvasViewportScrollOffsets/)
  assert.match(appSource, /fitCanvasZoom/)
  assert.match(appSource, /scaledCanvasContentDimensions/)

  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function handleCanvasCardKeydown', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /id="graphScaleSurface" class="graph-scale-surface"/)
  assert.match(renderGraphSource, /transform:scale\(\$\{zoom\}\)/)
  assert.match(renderGraphSource, /scaledCanvasContentDimensions\(\{\s*content,\s*zoom\s*\}\)/)

  const dragStart = appSource.indexOf('function startNodeDrag')
  const dragEnd = appSource.indexOf('function handlePortClick', dragStart)
  const dragSource = appSource.slice(dragStart, dragEnd)
  assert.match(dragSource, /canvasWorldDeltaFromViewport\(\{[\s\S]*clientDx:[\s\S]*clientDy:[\s\S]*zoom: currentCanvasZoom\(\)/)
  assert.match(dragSource, /elements\.graphCanvas\.scrollLeft - start\.scrollLeft/)
  assert.match(dragSource, /elements\.graphCanvas\.scrollTop - start\.scrollTop/)

  const edgeStart = appSource.indexOf('function getPortPoint')
  const edgeEnd = appSource.indexOf('function startNodeDrag', edgeStart)
  const edgeSource = appSource.slice(edgeStart, edgeEnd)
  assert.match(edgeSource, /node\.offsetLeft/)
  assert.match(edgeSource, /node\.offsetTop/)
  assert.doesNotMatch(edgeSource, /getBoundingClientRect\(/)

  const pointStart = appSource.indexOf('function canvasPointFromEvent')
  const pointEnd = appSource.indexOf('function nextNodeId', pointStart)
  const pointSource = appSource.slice(pointStart, pointEnd)
  assert.match(pointSource, /zoom: currentCanvasZoom\(\)/)

  assert.match(stylesSource, /\.graph-canvas\s*\{[\s\S]*overflow:\s*auto/)
  assert.match(stylesSource, /\.graph-scale-surface\s*\{[\s\S]*position:\s*relative/)
  assert.match(stylesSource, /\.graph-content\s*\{[\s\S]*transform-origin:\s*top left/)
})

test('Canvas viewport preserves its transient zoom and world scroll across renderer updates without auto-fitting', () => {
  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function handleCanvasCardKeydown', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /canvasWorldScrollPosition\(\{/)
  assert.match(renderGraphSource, /restoreCanvasWorldScroll\(scrollPosition, content\.origin\)/)
  assert.doesNotMatch(renderGraphSource, /fitCanvasZoom\(/)

  const fitStart = appSource.indexOf('function fitCanvasView()')
  const fitEnd = appSource.indexOf('function changeCanvasZoom', fitStart)
  const fitSource = appSource.slice(fitStart, fitEnd)
  assert.match(fitSource, /fitCanvasZoom\(\{/)
  assert.match(fitSource, /fitCanvasWorldScrollPosition\(\{[\s\S]*bounds: fitContent/)
  assert.doesNotMatch(fitSource, /left:\s*-content\.origin\.x/)
})

test('catalog templates create process, logic, and VM nodes at the Canvas drop point', () => {
  const processGap = Number(appSource.match(/const PROCESS_GAP = (\d+)/)?.[1])
  assert.equal(processGap, 280)

  const catalogStart = appSource.indexOf('function renderCatalogTemplates(')
  const catalogEnd = appSource.indexOf('function catalogDropTemplate(', catalogStart)
  const catalogSource = appSource.slice(catalogStart, catalogEnd)
  assert.match(catalogSource, /application\/x-workflow-node-template/)

  const dropStart = appSource.indexOf('function handleCatalogDrop(event)')
  const dropEnd = appSource.indexOf('function graphContentElement()', dropStart)
  const dropSource = appSource.slice(dropStart, dropEnd)
  assert.match(dropSource, /addProcessGroup\(process, point\.x - PROCESS_GAP, point\.y\)/)
  assert.match(dropSource, /addLogicNode\(template\.logicKind, point\.x, point\.y\)/)
  assert.match(dropSource, /addVirtualMachiningNode\(point\.x, point\.y\)/)

  const content = { height: 1600, origin: { x: 0, y: 0 }, width: 2400 }
  for (const zoom of [0.5, 1, 2]) {
    const visibleCard = { x: 460, y: 180 }
    const point = canvasContentPointFromViewport({
      cardHeight: 124,
      cardWidth: 220,
      clientX: (visibleCard.x + 110) * zoom,
      clientY: (visibleCard.y + 62) * zoom,
      content,
      margin: 28,
      rect: { left: 0, top: 0 },
      zoom,
    })
    const realProcessX = point.x - processGap + processGap
    assert.equal(realProcessX, visibleCard.x)
    assert.equal(point.y, visibleCard.y)
  }
})

test('Canvas separates true card fit bounds from zoom-aware interactive extent', () => {
  const extentStart = appSource.indexOf('function graphContentExtent(')
  const extentEnd = appSource.indexOf('function graphContentBounds()', extentStart)
  const extentSource = appSource.slice(extentStart, extentEnd)
  assert.match(extentSource, /zoom:\s*currentCanvasZoom\(\)/)

  const fitStart = appSource.indexOf('function fitCanvasView()')
  const fitEnd = appSource.indexOf('function changeCanvasZoom', fitStart)
  const fitSource = appSource.slice(fitStart, fitEnd)
  assert.match(fitSource, /const fitContent = graphFitContentExtent\(cards\)/)
  assert.match(fitSource, /content:\s*fitContent/)
  assert.match(fitSource, /fitCanvasWorldScrollPosition\(\{[\s\S]*bounds: fitContent/)
})

test('empty Canvas uses its actual viewport instead of a legacy 960px presentation floor', () => {
  const dimensionsStart = appSource.indexOf('function graphContentDimensions(')
  const dimensionsEnd = appSource.indexOf('function graphContentExtent(', dimensionsStart)
  const dimensionsSource = appSource.slice(dimensionsStart, dimensionsEnd)
  assert.match(dimensionsSource, /minWidth:\s*NODE_WIDTH \+ NODE_MARGIN \* 2/)
  assert.doesNotMatch(dimensionsSource, /minWidth:\s*960/)

  const extentStart = appSource.indexOf('function graphContentExtent(')
  const extentEnd = appSource.indexOf('function graphFitContentExtent(', extentStart)
  const extentSource = appSource.slice(extentStart, extentEnd)
  assert.match(extentSource, /minWidth:\s*NODE_WIDTH \+ NODE_MARGIN \* 2/)
  assert.doesNotMatch(extentSource, /minWidth:\s*960/)
})

test('Canvas preserves workflow scroll through display-origin changes and fit resets physical scroll', () => {
  const boundsStart = appSource.indexOf('function graphContentBounds()')
  const boundsEnd = appSource.indexOf('function currentCanvasZoom()', boundsStart)
  const boundsSource = appSource.slice(boundsStart, boundsEnd)
  assert.match(boundsSource, /content\?\.dataset\.contentOriginX/)
  assert.match(boundsSource, /content\?\.dataset\.contentOriginY/)

  const restoreStart = appSource.indexOf('function restoreCanvasWorldScroll(')
  const restoreEnd = appSource.indexOf('function renderGraphAtCanvasWorldScroll', restoreStart)
  const restoreSource = appSource.slice(restoreStart, restoreEnd)
  assert.match(restoreSource, /canvasViewportScrollOffsets\(\{ position, zoom: currentCanvasZoom\(\), origin \}\)/)

  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function handleCanvasCardKeydown', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /const previousContent = graphContentBounds\(\)/)
  assert.match(renderGraphSource, /origin: previousContent\.origin/)
  assert.match(renderGraphSource, /data-content-origin-x="\$\{content\.origin\.x\}"/)
  assert.match(renderGraphSource, /data-content-origin-y="\$\{content\.origin\.y\}"/)
  assert.match(renderGraphSource, /restoreCanvasWorldScroll\(scrollPosition, content\.origin\)/)
})

test('narrow Canvas keeps graphCanvas as the only horizontal workflow scroller', () => {
  const narrowStart = stylesSource.indexOf('@media (max-width: 820px)')
  assert.notEqual(narrowStart, -1)
  const narrowStyles = stylesSource.slice(narrowStart)
  assert.match(narrowStyles, /\.canvas-panel\s*\{[\s\S]*?overflow:\s*visible/)
  assert.doesNotMatch(narrowStyles, /\.graph-canvas\s*\{[\s\S]*?min-width:\s*820px/)
  assert.match(stylesSource, /\.graph-canvas\s*\{[\s\S]*?overflow:\s*auto/)
  assert.match(stylesSource, /\.platform-shell\s*\{[\s\S]*?overflow:\s*auto/)
})

test('Canvas rebuilds its zoom-aware scroll surface after a layout or viewport resize', () => {
  const bindEventsStart = appSource.indexOf('function bindEvents()')
  const bindEventsEnd = appSource.indexOf('function installUnityRuntimeErrorGuard()', bindEventsStart)
  const bindEventsSource = appSource.slice(bindEventsStart, bindEventsEnd)
  assert.match(bindEventsSource, /bindCanvasViewportResize\(\)/)

  const restoreLayoutStart = appSource.indexOf('function restoreWorkbenchLayout()')
  const restoreLayoutEnd = appSource.indexOf('function readStoredWorkbenchLayout()', restoreLayoutStart)
  const restoreLayoutSource = appSource.slice(restoreLayoutStart, restoreLayoutEnd)
  assert.match(restoreLayoutSource, /refreshCanvasViewportAfterLayoutChange\(\)/)

  const resizeKeyboardStart = appSource.indexOf('function resizeWorkbenchSplitterWithKeyboard')
  const resizeKeyboardEnd = appSource.indexOf('function startWorkbenchResize', resizeKeyboardStart)
  const resizeKeyboardSource = appSource.slice(resizeKeyboardStart, resizeKeyboardEnd)
  assert.match(resizeKeyboardSource, /refreshCanvasViewportAfterLayoutChange\(\)/)

  const splitterStart = appSource.indexOf('function startWorkbenchResize')
  const splitterEnd = appSource.indexOf('function renderCatalog()', splitterStart)
  const splitterSource = appSource.slice(splitterStart, splitterEnd)
  assert.match(splitterSource, /const stop = \(\) => \{[\s\S]*?refreshCanvasViewportAfterLayoutChange\(\)/)

  const resizeBindingStart = appSource.indexOf('function bindCanvasViewportResize()')
  const resizeBindingEnd = appSource.indexOf('function renderCatalog()', resizeBindingStart)
  const resizeBindingSource = appSource.slice(resizeBindingStart, resizeBindingEnd)
  assert.match(resizeBindingSource, /window\.addEventListener\('resize', refreshCanvasViewportAfterLayoutChange\)/)
})

test('Canvas stabilizes one post-layout scrollbar feedback pass without changing the world scroll target', () => {
  const viewportSizeStart = appSource.indexOf('function canvasViewportSize()')
  const viewportSizeEnd = appSource.indexOf('function graphContentDimensions', viewportSizeStart)
  assert.notEqual(viewportSizeStart, -1)
  assert.notEqual(viewportSizeEnd, -1)
  const viewportSizeSource = appSource.slice(viewportSizeStart, viewportSizeEnd)
  assert.match(viewportSizeSource, /clientWidth/)
  assert.match(viewportSizeSource, /clientHeight/)
  assert.match(viewportSizeSource, /function canvasViewportSizesEqual/)

  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function handleCanvasCardKeydown', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /const viewport = canvasViewportSize\(\)/)
  assert.match(renderGraphSource, /const settledViewport = canvasViewportSize\(\)/)
  assert.match(renderGraphSource, /!canvasViewportStabilizing && !canvasViewportSizesEqual\(viewport, settledViewport\)/)
  assert.match(renderGraphSource, /pendingCanvasScrollPosition = scrollPosition/)
  assert.match(renderGraphSource, /canvasViewportStabilizing = true/)
  assert.match(renderGraphSource, /renderGraph\(\)/)
})

test('Canvas CSS keeps the transformed surface and logical content at least as large as the final viewport', () => {
  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function handleCanvasCardKeydown', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /--canvas-viewport-logical-size:\$\{100 \/ zoom\}%/)

  const scaleSurfaceRule = stylesSource.match(/\.graph-scale-surface\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  assert.match(scaleSurfaceRule, /min-width:\s*100%/)
  assert.match(scaleSurfaceRule, /min-height:\s*100%/)

  const graphContentRule = stylesSource.match(/\.graph-content\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  assert.match(graphContentRule, /min-width:\s*var\(--canvas-viewport-logical-size\)/)
  assert.match(graphContentRule, /min-height:\s*var\(--canvas-viewport-logical-size\)/)
})

test('process microflow accepts a legacy selected process member through a transient canonical target', () => {
  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function nodeSpec(', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /canonicalNodeId: microflow\.dataset\.canonicalNodeId/)

  const graphCardStart = appSource.indexOf('function graphCardHtml')
  const graphCardEnd = appSource.indexOf('function graphCardIcon', graphCardStart)
  const graphCardSource = appSource.slice(graphCardStart, graphCardEnd)
  assert.match(graphCardSource, /data-canonical-node-id="\$\{escapeHtml\(card\.canonicalNodeId\)\}"/)

  const actionStart = appSource.indexOf('function handleProcessMicroflowAction')
  const actionEnd = appSource.indexOf('function renderVirtualDockContext', actionStart)
  const actionSource = appSource.slice(actionStart, actionEnd)
  assert.match(actionSource, /const selected = canonicalInspectorNode\(selectedNode\(\)\)/)
  assert.match(actionSource, /if \(!selected \|\| action\.canonicalNodeId !== selected\.id\) return/)
  assert.doesNotMatch(actionSource, /action\.canonicalNodeId !== state\.selectedNodeId/)
  assert.doesNotMatch(actionSource, /selectNode\(/)
})

test('unified graph cards keep technical VM detail in the Inspector while retaining a compact status card', () => {
  assert.match(appSource, /import \{ graphCardStatusDescriptor \} from '\.\/ui\/graphCardStatus\.js'/)
  const graphCardStart = appSource.indexOf('function graphCardHtml')
  const graphCardEnd = appSource.indexOf('function graphCardIcon', graphCardStart)
  const graphCardSource = appSource.slice(graphCardStart, graphCardEnd)
  assert.match(graphCardSource, /graphCardStatusDescriptor\(card\.status\)/)
  assert.match(graphCardSource, /class="node-status" data-status-tone="\$\{status\.tone\}"/)
  assert.match(graphCardSource, /t\(status\.labelKey\)/)
  assert.match(graphCardSource, /const cardTitle = card\.title/)
  assert.match(graphCardSource, /const summaryHtml = isProcessGroup \? ''/)
  assert.match(graphCardSource, /\$\{summaryHtml\}/)
  assert.doesNotMatch(graphCardSource, /spec\.tags/)
  assert.doesNotMatch(graphCardSource, /data-design-surface-thickness/)

  const nodeSpecStart = appSource.indexOf('function nodeSpec(')
  const nodeSpecEnd = appSource.indexOf('function renderEdges()', nodeSpecStart)
  const nodeSpecSource = appSource.slice(nodeSpecStart, nodeSpecEnd)
  assert.doesNotMatch(nodeSpecSource, /canvas\.designThickness/)
  assert.doesNotMatch(nodeSpecSource, /canvas\.executionThickness/)
  assert.doesNotMatch(nodeSpecSource, /canvas\.previewActive/)
  assert.doesNotMatch(nodeSpecSource, /canvas\.previewAvailable/)

  for (const key of [
    'canvas.cardStatus.notRun',
    'canvas.cardStatus.resultAvailable',
    'canvas.cardStatus.previewRequestable',
  ]) {
    const occurrences = appSource.match(new RegExp(`'${key.replaceAll('.', '\\.')}':`, 'g')) ?? []
    assert.equal(occurrences.length, 2, `expected zh/en resource entries for ${key}`)
  }
  assert.match(stylesSource, /\.node-status\[data-status-tone="danger"\]/)
  const nodeRule = stylesSource.match(/\.node\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  assert.match(nodeRule, /overflow:\s*hidden/)
})

test('graph card status resources distinguish failure and runtime instability', () => {
  for (const key of [
    'canvas.cardStatus.failure',
    'canvas.cardStatus.runtimeUnstable',
  ]) {
    const occurrences = appSource.match(new RegExp(`'${key.replaceAll('.', '\\.')}':`, 'g')) ?? []
    assert.equal(occurrences.length, 2, `expected zh/en resource entries for ${key}`)
  }
})

test('Inspector tabs and Canvas cards provide linked ARIA panels and keyboard command access', () => {
  assert.match(appSource, /import \{ nextInspectorTabId \} from '\.\/ui\/inspectorTabNavigation\.js'/)
  const inspectorTabsStart = appSource.indexOf('function inspectorTabsHtml')
  const inspectorTabsEnd = appSource.indexOf('function inspectorPresentationContentHtml', inspectorTabsStart)
  const inspectorTabsSource = appSource.slice(inspectorTabsStart, inspectorTabsEnd)
  assert.match(inspectorTabsSource, /role="tab"/)
  assert.match(inspectorTabsSource, /aria-controls="\$\{panelId\}"/)
  assert.match(inspectorTabsSource, /id="\$\{tabId\}"/)
  assert.match(inspectorTabsSource, /tabindex="\$\{presentation\.activeTab === tab\.id \? '0' : '-1'\}"/)

  const panelStart = appSource.indexOf('function inspectorPresentationContentHtml')
  const panelEnd = appSource.indexOf('function inspectorPresentationSectionHtml', panelStart)
  const panelSource = appSource.slice(panelStart, panelEnd)
  assert.match(panelSource, /role="tabpanel"/)
  assert.match(panelSource, /aria-labelledby="\$\{tabId\}"/)

  const renderInspectorStart = appSource.indexOf('function renderInspector()')
  const renderInspectorEnd = appSource.indexOf('function canonicalInspectorNode', renderInspectorStart)
  const renderInspectorSource = appSource.slice(renderInspectorStart, renderInspectorEnd)
  assert.match(renderInspectorSource, /tab\.addEventListener\('keydown'/)
  assert.match(renderInspectorSource, /nextInspectorTabId\(presentation\.tabs, tab\.dataset\.inspectorTab, event\.key\)/)

  const graphCardStart = appSource.indexOf('function graphCardHtml')
  const graphCardEnd = appSource.indexOf('function graphCardIcon', graphCardStart)
  const graphCardSource = appSource.slice(graphCardStart, graphCardEnd)
  assert.match(graphCardSource, /tabindex="0"/)
  assert.match(graphCardSource, /t\('canvas\.cardAria'\)/)
  assert.doesNotMatch(graphCardSource, /role="button"/)

  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function nodeSpec(', renderGraphStart)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)
  assert.match(renderGraphSource, /nodeElement\.addEventListener\('keydown', \(event\) => handleCanvasCardKeydown\(event, nodeId\)\)/)

  const cardKeydownStart = appSource.indexOf('function handleCanvasCardKeydown')
  const cardKeydownEnd = appSource.indexOf('function graphStatusByNodeId', cardKeydownStart)
  const cardKeydownSource = appSource.slice(cardKeydownStart, cardKeydownEnd)
  assert.match(cardKeydownSource, /event\.key === ' '/)
  assert.match(cardKeydownSource, /event\.key === 'Enter'/)
  assert.match(cardKeydownSource, /event\.key === 'ContextMenu'/)
  assert.match(cardKeydownSource, /event\.key === 'F10' && event\.shiftKey/)
  assert.match(cardKeydownSource, /showNodeMenu\(/)

  for (const key of ['canvas.cardAria']) {
    const occurrences = appSource.match(new RegExp(`'${key.replaceAll('.', '\\.')}':`, 'g')) ?? []
    assert.equal(occurrences.length, 2, `expected zh/en resource entries for ${key}`)
  }
  assert.match(stylesSource, /\.node:focus-visible/)
})

test('Canvas renderer consumes GraphPresentation cards while retaining real command and edge routes', () => {
  assert.match(appSource, /import \{ createGraphDisplayIdentity, createGraphPresentation \} from '\.\/ui\/graphPresentation\.js'/)
  const renderGraphStart = appSource.indexOf('function renderGraph()')
  const renderGraphEnd = appSource.indexOf('function nodeSpec(', renderGraphStart)
  assert.notEqual(renderGraphStart, -1)
  assert.notEqual(renderGraphEnd, -1)
  const renderGraphSource = appSource.slice(renderGraphStart, renderGraphEnd)

  assert.match(renderGraphSource, /createGraphPresentation\(\{/)
  assert.match(renderGraphSource, /data-card="\$\{escapeHtml\(card\.id\)\}"/)
  assert.match(renderGraphSource, /data-node="\$\{escapeHtml\(card\.canonicalNodeId\)\}"/)
  assert.match(renderGraphSource, /data-node="\$\{escapeHtml\(card\.ports\.input\.nodeId\)\}"/)
  assert.match(renderGraphSource, /data-inspector-tab/)

  const nodeDoubleClickStart = renderGraphSource.indexOf("nodeElement.addEventListener('dblclick'")
  const nodeDoubleClickEnd = renderGraphSource.indexOf("nodeElement.addEventListener('contextmenu'", nodeDoubleClickStart)
  assert.notEqual(nodeDoubleClickStart, -1)
  assert.notEqual(nodeDoubleClickEnd, -1)
  const nodeDoubleClickSource = renderGraphSource.slice(nodeDoubleClickStart, nodeDoubleClickEnd)
  assert.match(nodeDoubleClickSource, /event\.target\.closest\('\.port, \.process-microflow'\)/)

  const renderEdgesStart = appSource.indexOf('function renderEdges()')
  const renderEdgesEnd = appSource.indexOf('function getPortPoint', renderEdgesStart)
  assert.notEqual(renderEdgesStart, -1)
  assert.notEqual(renderEdgesEnd, -1)
  const renderEdgesSource = appSource.slice(renderEdgesStart, renderEdgesEnd)

  assert.match(renderEdgesSource, /currentGraphPresentation\?\.edges/)
  assert.match(renderEdgesSource, /data-edge-index="\$\{edge\.realEdgeIndex\}"/)
})

test('Bottom Inspector consumes InspectorPresentation tabs without forcing a Bottom Panel change', () => {
  assert.match(appSource, /import \{ createInspectorPresentation \} from '\.\/ui\/inspectorPresentation\.js'/)
  const renderInspectorStart = appSource.indexOf('function renderInspector()')
  const renderInspectorEnd = appSource.indexOf('function renderVirtualDockContext', renderInspectorStart)
  assert.notEqual(renderInspectorStart, -1)
  assert.notEqual(renderInspectorEnd, -1)
  const renderInspectorSource = appSource.slice(renderInspectorStart, renderInspectorEnd)

  assert.match(renderInspectorSource, /createInspectorPresentation\(\{/)
  assert.match(renderInspectorSource, /data-inspector-tab/)
  assert.doesNotMatch(renderInspectorSource, /selectBottomPanel\(/)
  assert.match(appSource, /function handleInspectorTabSelection\(tabId\)/)
  assert.match(appSource, /function handleProcessMicroflowAction\(action\)/)
})
