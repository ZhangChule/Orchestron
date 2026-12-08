import { createVirtualMachiningWidget } from './virtualMachiningWidget.js'
import { CLOSED_LOOP_DEMO } from './runtime/workflowClosedLoopDemo.js'
import {
  TRIDEXEL_EXPORT_DEMO,
  createTriDexelExportDemoVirtualParams,
} from './runtime/workflowTriDexelExportDemo.js'
import { executeNode } from './runtime/workflowNodeExecutor.js'
import { createProcessParameterState } from './runtime/workflowLogicNodes.js'
import { arrangeWorkflowNodes } from './runtime/workflowLayout.js'
import {
  resolveUpstreamNodeResultOfType,
  upstreamNodeIds,
} from './runtime/workflowResultResolution.js'
import {
  DEFAULT_STIFFNESS_AVERAGE,
  DEFAULT_STIFFNESS_FILE_NAME,
  DEFAULT_STIFFNESS_FILE_PATH,
  defaultVirtualStiffnessPoints,
} from './runtime/workflowStiffnessDefaults.js'
import { averageStiffnessFromText } from './runtime/stiffnessAverage.js'
import {
  appendPreviewOperationToMachiningJobPayload,
  buildUnityMachiningJobPayload,
  buildUnitySceneInputPayload,
} from './runtime/unityPreviewAdapter.js'
import {
  createPreviewOperation,
  isMatchingPreviewOperationEvent,
  resolveSceneInputReadiness,
} from './runtime/unityPreviewOperationProtocol.js'
import {
  buildThicknessSemanticsForPrediction,
  normalizeCompensationWorkflowResponse,
  postprocessWallErrorPointsForDesignSurface,
  requestWithCompatibleRadialDepth,
  summarizeDesignSurfaceError,
  validateThicknessSemanticsForPrediction,
} from './runtime/virtualMachiningThicknessSemantics.js'
import {
  WORKPIECE_PRESETS,
  defaultWorkpieceParams,
  normalizeVirtualMachiningParams,
  parseToolpathText,
} from './runtime/virtualMachiningNodeConfig.js'
import {
  RUN_MODES,
  createRunStartedEvent,
  executableNodesForRunMode,
  expandedUpstreamNodeIdsForSelected,
  prepareWorkflowStateForRunMode,
} from './runtime/workflowRunModes.js'
import { addWorkflowEdge } from './runtime/workflowGraph.js'
import {
  allocateWorkflowNodeId,
  rebaseWorkflowNodeIdCounter,
} from './runtime/workflowNodeIdAllocator.js'
import {
  addGeometryArtifact,
  createGeometryArtifactFromPredictionResult,
  createGeometryArtifactFromTriDexelImport,
  createGeometryArtifactEvent,
  createGeometryArtifactFromUnityResult,
  createCurrentThicknessFieldFromPredictionPoints,
  deriveCurrentThicknessFieldFromTriDexelArtifact,
  findGeometryArtifactsForNode,
  resolveGeometryArtifactForVirtualNode,
  validateGeometryArtifactForUnityPreview,
  workpieceDimensionsFromGeometryArtifact,
} from './runtime/workflowGeometryArtifacts.js'
import {
  captureVirtualProcessBase,
  virtualNodeRuntimeParameterView,
  virtualNodeWithRuntimeProcessParameters,
} from './runtime/workflowParameterBase.js'
import {
  createRunSnapshot,
  restoreRunSnapshot,
} from './runtime/workflowSnapshot.js'
import {
  appendExecutionEvent,
  createExecutionEvent,
  createInitialWorkflowState,
  exportWorkflowState,
  markNodeAndDirectDownstreamResultsStale,
  updateWorkflowState,
} from './runtime/workflowExecutionCore.js'
import {
  activateVisualizationSession,
  addVisualizationSession,
  completeVisualizationSession,
  createVisualizationSession,
  createVisualizationSessionRetry,
  failVisualizationSession,
  findVisualizationSession,
  invalidateVisualizationSession,
  latestVisualizationSessionForNode,
  retireVisualizationSessionsForDeletedNodes,
  visualizationSessionDiagnostics,
} from './runtime/workflowVisualizationSessions.js'
import * as THREE from 'three'
import { OrbitControls } from './vendor/OrbitControls.js'
import { createDomRefs } from './ui/domRefs.js'
import { bindWorkflowEventController } from './ui/eventBindingController.js'
import {
  CANVAS_ZOOM_LIMITS,
  canvasCardBounds,
  canvasContentDimensions,
  canvasContentExtent,
  canvasContentPointFromViewport,
  canvasViewportScrollOffsets,
  canvasWorldDeltaFromViewport,
  canvasWorldScrollPosition,
  clampCanvasZoom,
  clampCardDragDelta,
  fitCanvasZoom,
  fitCanvasWorldScrollPosition,
  scaledCanvasContentDimensions,
} from './ui/canvasViewport.js'
import { graphCardStatusDescriptor } from './ui/graphCardStatus.js'
import { createGraphDisplayIdentity, createGraphPresentation } from './ui/graphPresentation.js'
import { graphRuntimeStatusByNodeId } from './ui/graphRuntimeStatus.js'
import { createInspectorPresentation } from './ui/inspectorPresentation.js'
import { nextInspectorTabId } from './ui/inspectorTabNavigation.js'
import {
  createDiagnosticsPresentation,
  DIAGNOSTIC_SEVERITIES,
  DIAGNOSTIC_SOURCES,
  filterDiagnosticItems,
} from './ui/diagnosticsPresentation.js'
import { createVmErrorResultAnalysis, serializeVmErrorResultCsv } from './ui/vmErrorResultAnalysis.js'
import { createVmErrorResultsEditorView } from './ui/resultsEditorView.js'
import { createTechnicalPreviewPlan, runTechnicalPreviewOrchestration } from './ui/technicalPreviewShortcut.js'
import { createUnityOperatorView } from './ui/unityOperatorView.js'
import {
  createWorkbenchCommandDescriptors,
  createWorkbenchStatusDescriptor,
} from './ui/workbenchShellView.js'
import {
  previewRuntimeStatusLabel,
  previewRuntimeStatusTone,
  shortPreviewNodeLabel,
} from './ui/previewRuntimeStatusView.js'

const translations = {
  zh: {
    'actions.addLogic': '添加逻辑节点',
    'actions.addVirtual': '添加虚拟加工',
    'actions.clearLinks': '清空连线',
    'actions.close': '关闭',
    'actions.configure': '配置节点',
    'actions.deleteNode': '删除节点',
    'actions.deleteLink': '\u5220\u9664\u8fde\u7ebf',
    'actions.exportSnapshot': '导出快照',
    'actions.import': '导入文件',
    'actions.importTriDexel': '导入 TriDexel',
    'actions.importSnapshot': '导入快照',
    'actions.load': '加载工艺',
    'actions.loadClosedLoopDemo': '加载闭环 Demo',
    'actions.loadTriDexelExportDemo': '加载 TriDexel Demo',
    'actions.loadScene': '加载场景',
    'actions.loadVirtual': '加载 Unity',
    'actions.reloadUnityRuntime': '重载 Unity',
    'actions.openApp': '打开独立 App',
    'actions.resetLayout': '整理画布',
    'actions.arrangeCanvas': '整理画布',
    'actions.resetScene': '重置场景',
    'actions.returnToCanvas': '返回画布',
    'results.editorAria': '当前 VM 误差结果表',
    'actions.runFromNode': '\u4ece\u6b64\u8282\u70b9\u8fd0\u884c',
    'actions.run': '运行流程',
    'actions.runFromSelected': '从选中节点运行',
    'actions.save': '保存配置',
    'actions.exportTriDexel': '导出已捕获 TriDexel',
    'actions.previewCutting': '预览切削过程',
    'actions.technicalPreviewShortcut': '执行预览工序',
    'canvas.label': '工作流画布',
    'canvas.aria': '工作流画布',
    'canvas.emptyWorkflow': '工作流尚未放置节点',
    'canvas.viewportAria': '画布视口控制',
    'canvas.fitView': '适应视图',
    'canvas.zoomOutAria': '缩小画布',
    'canvas.zoomInAria': '放大画布',
    'canvas.zoomLevelAria': '当前画布缩放倍率',
    'catalog.help': '拖拽到画布会自动补齐输入、工艺和输出节点。',
    'catalog.label': '工艺目录',
    'catalog.process.arppl': 'ARPPL 点到平面配准',
    'catalog.process.arpplMeta': '点云对齐与位姿求解',
    'catalog.process.wallThickness': '壁厚补偿',
    'catalog.process.wallThicknessMeta': '由壁厚误差生成补偿方案',
    'catalog.title': '可用工艺 App',
    'nodes.title': '节点库',
    'nodes.libraryAria': '工作流节点库',
    'nodes.libraryDragHint': '拖拽到画布创建节点；配置、结果与工艺 I/O 在 Bottom Inspector 查看。',
    'nodes.dragTemplateAria': '拖拽到画布创建节点',
    'nodes.dragTemplateTitle': '拖拽到画布创建节点',
    'nodes.processLabel': '工艺节点',
    'nodes.processHelp': '拖拽工艺 App 到画布。',
    'nodes.logicLabel': '逻辑节点',
    'nodes.logicHelp': '添加条件、终止、参数更新或人工审核节点。',
    'nodes.logicSelectAria': '逻辑节点类型',
    'nodes.virtualLabel': '虚拟节点',
    'nodes.virtualHelp': '创建虚拟加工预测与预览节点。',
    'nodes.virtualTemplate': '虚拟加工',
    'nodes.virtualTemplateMeta': '预测壁厚误差并执行受控预览',
    'nodes.examplesLabel': '示例 / 开发工具',
    'dialog.fileHint': '选择 source/target 后，平台会读取模型格式、点数、法向与包围盒，便于确认输入对象。',
    'dialog.inputTitle': '配置输入节点',
    'dialog.logicTitle': '配置逻辑节点',
    'dialog.title': '配置工艺节点',
    'dialog.outputTitle': '查看输出节点',
    'dialog.processTitle': '配置工艺节点',
    'dialog.virtualTitle': '配置虚拟加工节点',
    'dialog.viewDetails': '查看/编辑详细参数',
    'edge.from': '从',
    'edge.to': '到',
    'endpoint.label': '服务地址',
    'field.bbox': '包围盒',
    'field.format': '格式',
    'field.nodeIdentity': '节点标识',
    'field.nodeIdentityHelp': '名称用于当前及后续显示；不会改变计算、技术 ID 或已有历史记录。',
    'field.nodeName': '节点名称',
    'field.no': '否',
    'field.normals': '法向',
    'field.points': '点数',
    'field.technicalId': '技术 ID',
    'field.unknown': '未知',
    'field.workflowOrdinal': '当前流程序号',
    'field.yes': '是',
    'files.geometry': '几何信息',
    'files.source': '源点云',
    'files.target': '目标点云',
    'files.unselected': '未选择',
    'files.stiffness': '刚度文件',
    'inspector.commandHint': '\u8282\u70b9\u547d\u4ee4\u8bf7\u4f7f\u7528\u753b\u5e03\u4e2d\u7684\u8282\u70b9\u53f3\u952e\u83dc\u5355\uff1bVM preview \u547d\u4ee4\u8bf7\u4f7f\u7528 VM \u8282\u70b9\u53f3\u952e\u6216 Virtual Machining \u9762\u677f\u3002',
    'inspector.label': '检查器',
    'language.label': '语言',
    'logic.condition': 'condition',
    'logic.conditionMeta': '阈值判断',
    'logic.humanReview': 'human-review',
    'logic.humanReviewMeta': '人工确认点',
    'logic.parameterUpdate': 'parameter-update',
    'logic.parameterUpdateMeta': '参数更新意图',
    'logic.stop': 'stop / convergence',
    'logic.stopMeta': '迭代终止条件',
    'mode.saved': '保存记录模式',
    'mode.stateless': '无状态模式',
    'node.input': '输入',
    'node.logic': '逻辑',
    'node.logicModelOnly': '最小运行语义',
    'node.inputMeta': 'source / target',
    'node.inputName': '点云文件',
    'node.output': '输出',
    'node.outputMeta': 'matrix / xyz / angles',
    'node.outputName': '位姿结果',
    'node.process': '工艺',
    'node.processMeta': 'ARPPL register-files',
    'node.virtual': '虚拟加工',
    'node.virtualMeta': '工艺参数 -> 壁厚误差',
    'node.virtualName': '虚拟加工',
    'node.wtcInputMeta': '误差输入',
    'node.wtcInputName': '壁厚误差',
    'node.wtcOutputMeta': '补偿方案',
    'node.wtcOutputName': '补偿结果',
    'node.wtcProcessMeta': '壁厚补偿',
    'palette.next': '后续工艺 App',
    'palette.reserved': '预留',
    'page.title': '工艺调试',
    'param.alpha': '鲁棒损失 alpha',
    'param.approveLabel': 'approveLabel',
    'param.axialDepth': '轴向切深',
    'param.baseHeight': '底座高度',
    'param.baseWidth': '底座宽度',
    'param.compMethod': '补偿方法',
    'param.cuttingMode': '铣削方向',
    'param.density': '密度',
    'param.diameter': '刀具直径',
    'param.elasticModulus': '弹性模量',
    'param.errorPoints': '误差点 JSON',
    'param.falseLabel': 'falseLabel',
    'param.feedRate': '进给速度',
    'param.full': '全采样',
    'param.half': '1/2 采样',
    'param.height': '高度',
    'param.helixAngle': '螺旋角',
    'param.help': '参数说明',
    'param.helpText': 'u 是 ARPPL 位移偏置；alpha 控制鲁棒损失类型；Lower/Upper tol 对应独立 App 的 lower tolerance / upper tolerance；采样比例只影响配准输入点数，默认全采样；visual pts 只影响结果可视化点数。',
    'param.immersionAngle': '浸入角',
    'param.keyPoints': '刚度测点 JSON',
    'param.length': '长度',
    'param.lowerTol': 'Lower tol',
    'param.material': '材料牌号',
    'param.maxIterations': 'maxIterations',
    'param.metricPath': 'metricPath',
    'param.modelVersion': '模型版本',
    'param.note': 'note',
    'param.operator': 'operator',
    'param.persist': '保存结果到独立 App 记录',
    'param.poissonRatio': '泊松比',
    'param.quarter': '1/4 采样',
    'param.prompt': 'prompt',
    'param.radialDepth': '径向切深',
    'param.rejectLabel': 'rejectLabel',
    'param.reviewerRole': 'reviewerRole',
    'param.sampleRatio': '配准采样比例',
    'param.sourcePath': 'sourcePath',
    'param.stopReason': 'stopReason',
    'param.spindleSpeed': '主轴转速',
    'param.targetPath': 'targetPath',
    'param.teeth': '齿数',
    'param.threshold': 'threshold',
    'param.thickness': '壁厚',
    'param.tolerance': 'tolerance',
    'param.toolLength': '刀刃长度',
    'param.toolOverall': '刀具总长',
    'param.toolType': '刀具类型',
    'param.workpiecePreview': '工件示意',
    'param.trueLabel': 'trueLabel',
    'param.upperTol': 'Upper tol',
    'param.updateMode': 'updateMode',
    'param.virtualHelpText': '虚拟加工节点加载根目录 virtual_machining_platform 中的 Unity 场景，并按节点参数生成可传递给补偿工艺的壁厚误差结果。',
    'param.visualPts': 'visual pts',
    'param.previewCutting': '壁厚误差预测完成后可预览切削过程',
    'param.wtcHelpText': 'method 控制补偿策略；radial_depth 是当前径向切深；points 可以由虚拟加工节点自动补齐，也可以手工粘贴。',
    'result.empty': '暂无结果',
    'result.matrix': '变换矩阵',
    'result.pose': '位姿',
    'result.raw': '原始输出',
    'result.record': '结果记录',
    'result.sourceTarget': '输入模型',
    'runtime.eventLog': '事件日志',
    'runtime.label': '运行快照',
    'bottom.title': '工作流详情',
    'bottom.aria': '工作流详情',
    'bottom.collapse': '折叠',
    'bottom.expand': '展开',
    'bottom.collapsePanel': '折叠底部面板',
    'bottom.expandPanel': '展开底部面板',
    'bottom.dataflowState': '数据流状态',
    'bottom.dataflowAria': '工作流数据流状态摘要',
    'bottom.eventLogAria': '执行事件日志',
    'bottom.unityDiagnostics': 'Unity 诊断',
    'bottom.unityDiagnosticsAria': 'Unity 预览诊断摘要',
    'bottom.tabsAria': '工作流详情页签',
    'bottom.snapshotTitle': '通过画布命令栏导入 / 导出',
    'bottom.snapshotHelp': 'Snapshot 暂时保留为全局命令。请使用画布命令栏的导出快照或导入快照保存与恢复 workflow graph 和 runtime state。',
    'status.currentNodeEndpoint': '当前节点 Endpoint',
    'status.connecting': '请选择目标输入端口',
    'status.done': '执行成功',
    'status.geometry': '正在读取几何',
    'status.invalidLink': '端口类型不匹配',
    'status.linkCreated': '连线已建立',
    'status.linkDeleted': '\u5df2\u5220\u9664\u8fde\u7ebf\u3002',
    'status.linkFilled': '参数已由连线补齐',
    'status.logicExecutionBlocked': '本阶段 LogicNode 使用最小本地运行语义。',
    'status.loading': '正在加载 manifest',
    'status.demoLoaded': '\u95ed\u73af\u6f14\u793a\u5df2\u52a0\u8f7d',
    'status.snapshotExported': '\u5feb\u7167\u5df2\u5bfc\u51fa',
    'status.snapshotImported': '\u5feb\u7167\u5df2\u5bfc\u5165',
    'status.snapshotImportFailed': '\u5feb\u7167\u5bfc\u5165\u5931\u8d25',
    'status.nodeAdded': '节点已添加',
    'status.nodeDeleted': '节点已删除',
    'status.noLinks': '请先连接节点',
    'status.noRunnable': '当前画布没有可运行节点',
    'status.ready': '就绪',
    'status.runBlocked': '\u8fd0\u884c\u5df2\u963b\u6b62',
    'status.running': '正在运行',
    'status.saved': '配置已保存',
    'commands.exportSnapshotAria': '导出运行快照',
    'commands.exportSnapshotTooltip': '将当前运行状态导出为 JSON 快照',
    'commands.importSnapshotAria': '导入运行快照',
    'commands.importSnapshotTooltip': '从 JSON 文件导入运行快照',
    'commands.arrangeCanvasAria': '整理画布',
    'commands.arrangeCanvasTooltip': '使用现有布局规则整理画布节点',
    'commands.runFromSelectedAria': '从所选节点运行',
    'commands.runFromSelectedTooltip': '从当前选中的节点开始运行',
    'commands.runWorkflowAria': '运行工作流',
    'commands.runWorkflowTooltip': '运行当前工作流中的全部可执行节点',
    'topbar.title': '工艺调试',
    'topbar.context': '工作流编排',
    'workbench.commandsAria': '工作台命令',
    'workbench.activityAria': '工作台活动入口',
    'workbench.activityNodes': '节点',
    'workbench.activityNodesTooltip': '聚焦节点库',
    'workbench.activityRun': '运行',
    'workbench.activityRunTooltip': '聚焦运行工作流命令，不自动执行',
    'workbench.activityArtifacts': '产物',
    'workbench.activityArtifactsTooltip': '打开底部数据流状态中的 Geometry Artifacts 摘要',
    'workbench.activityProblems': '问题',
    'workbench.activityProblemsTooltip': '打开底部 Unity 诊断，不执行命令',
    'workbench.splitterLeft': '调整节点库宽度',
      'workbench.splitterRight': '调整 Unity 侧栏宽度',
      'workbench.splitterBottom': '调整底部面板高度',
      'workbench.statusCommandReady': '命令栏已就绪',
      'workbench.statusAccessiblePrefix': '工作台状态',
    'virtual.dockTitle': 'Unity 加工场景',
    'virtual.label': '虚拟加工',
    'unity.rail.collapse': '折叠 Unity 面板',
    'unity.rail.expand': '展开 Unity 面板',
    'virtual.technicalPreviewIdle': '选择具有可用预测结果的 VM 后可执行',
    'virtual.dockAria': '虚拟加工预览',
    'virtual.contextAria': '当前 VM 上下文',
    'virtual.logAria': '虚拟加工日志',
    'diagnostics.runtimeLog': 'Unity 原始日志与兼容细节',
    'virtual.operatorEvidence': '工序证据',
   'virtual.operatorEvidenceAria': '虚拟加工工业工序证据',
   'virtual.hud.operatorContext': '当前 VM',
   'virtual.hud.contextSummaryIdle': '未选择 VM',
   'virtual.statusIdle': 'Unity 未加载',
    'virtual.runtimeLoadingProgress': 'Unity 运行时加载进度',
   'virtual.controlHelpTitle': '预览控制说明',
    'virtual.controlHelp': '选择一个虚拟加工节点后，执行预览工序会按 Unity bridge 的能力完成场景输入与加工。当前 build 不会确认场景导入完成；只有加工完成回调能确认结果。维护操作用于加载、重载或重置运行时。',
    'virtual.sceneControls': '预览操作',
    'virtual.manualSceneControls': '维护与兼容操作',
    'virtual.artifactControls': '几何数据',
    'virtual.tabGeometry': '工件/材料',
    'virtual.tabProcess': '工艺',
    'virtual.tabStiffness': '刚度',
    'virtual.tabTool': '刀具',
  },
  en: {
    'actions.addLogic': 'Add Logic Node',
    'actions.addVirtual': 'Add Virtual Node',
    'actions.clearLinks': 'Clear Links',
    'actions.close': 'Close',
    'actions.configure': 'Configure Node',
    'actions.deleteNode': 'Delete Node',
    'actions.deleteLink': 'Delete Link',
    'actions.exportSnapshot': 'Export Snapshot',
    'actions.import': 'Import File',
    'actions.importTriDexel': 'Import TriDexel',
    'actions.importSnapshot': 'Import Snapshot',
    'actions.load': 'Load Process',
    'actions.loadClosedLoopDemo': 'Load Closed-loop Demo',
    'actions.loadTriDexelExportDemo': 'Load TriDexel Demo',
    'actions.loadScene': 'Load Scene',
    'actions.loadVirtual': 'Load Unity',
    'actions.reloadUnityRuntime': 'Reload Runtime',
    'actions.openApp': 'Open App',
    'actions.resetLayout': 'Arrange',
    'actions.arrangeCanvas': 'Arrange Canvas',
    'actions.resetScene': 'Reset Scene',
    'actions.returnToCanvas': 'Return to Canvas',
    'results.editorAria': 'Current VM error result table',
    'actions.run': 'Run Workflow',
    'actions.runFromNode': 'Run From This Node',
    'actions.runFromSelected': 'Run From Selected',
    'actions.save': 'Save',
    'actions.exportTriDexel': 'Export captured TriDexel',
    'actions.previewCutting': 'Preview Cutting',
    'actions.technicalPreviewShortcut': 'Execute preview process',
    'canvas.label': 'Workflow Canvas',
    'canvas.aria': 'Workflow canvas',
    'canvas.emptyWorkflow': 'No nodes placed in the workflow',
    'canvas.viewportAria': 'Canvas viewport controls',
    'canvas.fitView': 'Fit view',
    'canvas.zoomOutAria': 'Zoom out canvas',
    'canvas.zoomInAria': 'Zoom in canvas',
    'canvas.zoomLevelAria': 'Current canvas zoom level',
    'catalog.help': 'Drag an app onto the canvas to add its input, process, and output nodes.',
    'catalog.label': 'Catalog',
    'catalog.process.arppl': 'ARPPL point-to-plane registration',
    'catalog.process.arpplMeta': 'Align a point-cloud pair and solve the pose',
    'catalog.process.wallThickness': 'Wall thickness compensation',
    'catalog.process.wallThicknessMeta': 'Create a compensation plan from wall-error data',
    'catalog.title': 'Process Apps',
    'nodes.title': 'Node Library',
    'nodes.libraryAria': 'Workflow node library',
    'nodes.libraryDragHint': 'Drag a node onto the canvas; inspect configuration, results, and process I/O in Bottom Inspector.',
    'nodes.dragTemplateAria': 'Drag onto the canvas to create a node',
    'nodes.dragTemplateTitle': 'Drag onto the canvas to create a node',
    'nodes.processLabel': 'Process Nodes',
    'nodes.processHelp': 'Drag a process app onto the canvas.',
    'nodes.logicLabel': 'Logic Nodes',
    'nodes.logicHelp': 'Add condition, stop, parameter-update, or human-review nodes.',
    'nodes.logicSelectAria': 'Logic node type',
    'nodes.virtualLabel': 'Virtual Nodes',
    'nodes.virtualHelp': 'Create virtual machining prediction and preview nodes.',
    'nodes.virtualTemplate': 'Virtual machining',
    'nodes.virtualTemplateMeta': 'Predict wall error and run a controlled preview',
    'nodes.examplesLabel': 'Examples / Dev Tools',
    'dialog.fileHint': 'After selecting source/target, the platform reads format, point count, normals, and bounding box so the input can be checked.',
    'dialog.inputTitle': 'Configure Input Node',
    'dialog.logicTitle': 'Configure Logic Node',
    'dialog.title': 'Configure Process Node',
    'dialog.outputTitle': 'Inspect Output Node',
    'dialog.processTitle': 'Configure Process Node',
    'dialog.virtualTitle': 'Configure Virtual Machining Node',
    'dialog.viewDetails': 'View / edit details',
    'edge.from': 'From',
    'edge.to': 'To',
    'endpoint.label': 'API Base',
    'field.bbox': 'Bounding Box',
    'field.format': 'Format',
    'field.nodeIdentity': 'Node identity',
    'field.nodeIdentityHelp': 'The name affects current and future display only; it does not change calculation, technical IDs, or existing history.',
    'field.nodeName': 'Node name',
    'field.no': 'No',
    'field.normals': 'Normals',
    'field.points': 'Points',
    'field.technicalId': 'Technical ID',
    'field.unknown': 'Unknown',
    'field.workflowOrdinal': 'Current workflow sequence',
    'field.yes': 'Yes',
    'files.geometry': 'Geometry',
    'files.source': 'Source Cloud',
    'files.target': 'Target Cloud',
    'files.unselected': 'Not Selected',
    'files.stiffness': 'Stiffness File',
    'inspector.label': 'Inspector',
    'inspector.commandHint': 'Use the canvas node context menu for node commands; use the VM node menu or Virtual Machining panel for preview commands.',
    'language.label': 'Language',
    'logic.condition': 'condition',
    'logic.conditionMeta': 'threshold branch',
    'logic.humanReview': 'human-review',
    'logic.humanReviewMeta': 'human checkpoint',
    'logic.parameterUpdate': 'parameter-update',
    'logic.parameterUpdateMeta': 'parameter intent',
    'logic.stop': 'stop / convergence',
    'logic.stopMeta': 'iteration guard',
    'mode.saved': 'Saved Record Mode',
    'mode.stateless': 'Stateless Mode',
    'node.input': 'Input',
    'node.logic': 'Logic',
    'node.logicModelOnly': 'minimal runtime',
    'node.inputMeta': 'source / target',
    'node.inputName': 'Point Cloud Files',
    'node.output': 'Output',
    'node.outputMeta': 'matrix / xyz / angles',
    'node.outputName': 'Pose Result',
    'node.process': 'Process',
    'node.processMeta': 'ARPPL register-files',
    'node.virtual': 'Virtual Machining',
    'node.virtualMeta': 'process params -> wall error',
    'node.virtualName': 'Virtual Machining',
    'node.wtcInputMeta': 'error points',
    'node.wtcInputName': 'Wall Error',
    'node.wtcOutputMeta': 'compensation plan',
    'node.wtcOutputName': 'Compensation Result',
    'node.wtcProcessMeta': 'wall compensation',
    'palette.next': 'Next Process App',
    'palette.reserved': 'Reserved',
    'page.title': 'Process Tuning',
    'param.alpha': 'Robust loss alpha',
    'param.approveLabel': 'approveLabel',
    'param.axialDepth': 'Axial Depth',
    'param.baseHeight': 'Base Height',
    'param.baseWidth': 'Base Width',
    'param.compMethod': 'Compensation Method',
    'param.cuttingMode': 'Cutting Mode',
    'param.density': 'Density',
    'param.diameter': 'Tool Diameter',
    'param.elasticModulus': 'Elastic Modulus',
    'param.errorPoints': '误差点 JSON',
    'param.falseLabel': 'falseLabel',
    'param.feedRate': 'Feed Rate',
    'param.full': 'Full sampling',
    'param.half': '1/2 sampling',
    'param.height': 'Height',
    'param.helixAngle': 'Helix Angle',
    'param.help': 'Parameter Help',
    'param.helpText': 'u 是 ARPPL 位移偏置；alpha 控制鲁棒损失类型；Lower/Upper tol 对应独立 App 的 lower tolerance / upper tolerance；采样比例只影响配准输入点数，默认全采样；visual pts 只影响结果可视化点数。',
    'param.immersionAngle': 'Immersion Angle',
    'param.keyPoints': 'Stiffness Points JSON',
    'param.length': 'Length',
    'param.lowerTol': 'Lower tol',
    'param.material': 'Material Grade',
    'param.maxIterations': 'maxIterations',
    'param.metricPath': 'metricPath',
    'param.modelVersion': 'Model Version',
    'param.note': 'note',
    'param.operator': 'operator',
    'param.persist': '保存结果到独立 App 记录',
    'param.poissonRatio': 'Poisson Ratio',
    'param.quarter': '1/4 sampling',
    'param.prompt': 'prompt',
    'param.radialDepth': 'Radial Depth',
    'param.rejectLabel': 'rejectLabel',
    'param.reviewerRole': 'reviewerRole',
    'param.sampleRatio': 'Registration sampling ratio',
    'param.sourcePath': 'sourcePath',
    'param.stopReason': 'stopReason',
    'param.spindleSpeed': 'Spindle Speed',
    'param.targetPath': 'targetPath',
    'param.teeth': 'Teeth',
    'param.threshold': 'threshold',
    'param.thickness': 'Wall Thickness',
    'param.tolerance': 'tolerance',
    'param.toolLength': 'Cutter Length',
    'param.toolOverall': 'Overall Length',
    'param.toolType': 'Tool Type',
    'param.workpiecePreview': 'Workpiece Preview',
    'param.trueLabel': 'trueLabel',
    'param.upperTol': 'Upper tol',
    'param.updateMode': 'updateMode',
    'param.virtualHelpText': '虚拟加工节点加载根目录 virtual_machining_platform 中的 Unity 场景，并按节点参数生成可传递给补偿工艺的壁厚误差结果。',
    'param.visualPts': 'visual pts',
    'param.previewCutting': 'Cutting preview is available after wall-error prediction',
    'param.wtcHelpText': 'method 控制补偿策略；radial_depth 是当前径向切深；points 可以由虚拟加工节点自动补齐，也可以手工粘贴。',
    'result.empty': 'No Result',
    'result.matrix': 'Transform Matrix',
    'result.pose': 'Pose',
    'result.raw': 'Raw Output',
    'result.record': 'Result Record',
    'result.sourceTarget': 'Input Models',
    'runtime.eventLog': 'Event Log',
    'runtime.label': 'Run Snapshot',
    'bottom.title': 'Workflow Details',
    'bottom.aria': 'Workflow details',
    'bottom.collapse': 'Collapse',
    'bottom.expand': 'Expand',
    'bottom.collapsePanel': 'Collapse bottom panel',
    'bottom.expandPanel': 'Expand bottom panel',
    'bottom.dataflowState': 'Dataflow State',
    'bottom.dataflowAria': 'Workflow dataflow state summary',
    'bottom.eventLogAria': 'Execution event log',
    'bottom.unityDiagnostics': 'Unity Diagnostics',
    'bottom.unityDiagnosticsAria': 'Unity preview diagnostics summary',
    'bottom.tabsAria': 'Workflow detail tabs',
      'bottom.snapshotTitle': 'Import / export from the Canvas command bar',
      'bottom.snapshotHelp': 'Use the Canvas command bar to export or import a snapshot of the workflow graph and runtime state.',
    'status.currentNodeEndpoint': 'Current node endpoint',
    'status.connecting': 'Choose a target input port',
    'status.done': 'Succeeded',
    'status.geometry': 'Reading geometry',
    'status.invalidLink': 'Port types do not match',
    'status.linkCreated': 'Link created',
    'status.linkDeleted': 'Link deleted.',
    'status.linkFilled': 'Parameters filled from link',
    'status.logicExecutionBlocked': 'Logic nodes use the minimal local runtime semantics in this phase.',
    'status.loading': 'Loading manifest',
    'status.demoLoaded': 'Closed-loop demo loaded',
    'status.snapshotExported': 'Snapshot exported',
    'status.snapshotImported': 'Snapshot imported',
    'status.snapshotImportFailed': 'Snapshot import failed',
    'status.nodeAdded': 'Node added',
    'status.nodeDeleted': 'Node deleted',
    'status.noLinks': 'Connect nodes first',
    'status.noRunnable': 'No runnable nodes on the canvas',
    'status.ready': 'Ready',
    'status.runBlocked': 'Run blocked',
    'status.running': 'Running',
    'status.saved': 'Configuration saved',
    'commands.exportSnapshotAria': 'Export run snapshot',
    'commands.exportSnapshotTooltip': 'Export the current runtime state as a JSON snapshot',
    'commands.importSnapshotAria': 'Import run snapshot',
    'commands.importSnapshotTooltip': 'Import a run snapshot from a JSON file',
    'commands.arrangeCanvasAria': 'Arrange canvas',
    'commands.arrangeCanvasTooltip': 'Arrange canvas nodes using the existing layout rules',
    'commands.runFromSelectedAria': 'Run from selected node',
    'commands.runFromSelectedTooltip': 'Run starting from the currently selected node',
    'commands.runWorkflowAria': 'Run workflow',
    'commands.runWorkflowTooltip': 'Run all executable nodes in the current workflow',
    'topbar.title': 'Process Tuning',
    'topbar.context': 'Workflow Orchestration',
    'workbench.commandsAria': 'Workbench commands',
    'workbench.activityAria': 'Workbench activity entry points',
    'workbench.activityNodes': 'Nodes',
    'workbench.activityNodesTooltip': 'Focus node library',
    'workbench.activityRun': 'Run',
    'workbench.activityRunTooltip': 'Focus Run Workflow; does not execute it',
    'workbench.activityArtifacts': 'Artifacts',
    'workbench.activityArtifactsTooltip': 'Open the Geometry Artifacts summary in Bottom Dataflow State',
    'workbench.activityProblems': 'Problems',
    'workbench.activityProblemsTooltip': 'Open Bottom Unity Diagnostics without executing a command',
    'workbench.splitterLeft': 'Resize node library',
      'workbench.splitterRight': 'Resize Unity sidebar',
      'workbench.splitterBottom': 'Resize bottom panel',
      'workbench.statusCommandReady': 'Command bar ready',
      'workbench.statusAccessiblePrefix': 'Workbench status',
    'virtual.dockTitle': 'Unity Machining Scene',
    'virtual.label': 'Virtual Machining',
    'unity.rail.collapse': 'Collapse Unity panel',
    'unity.rail.expand': 'Expand Unity panel',
    'virtual.technicalPreviewIdle': 'Select a VM with an available prediction to execute the preview process.',
    'virtual.dockAria': 'Virtual machining preview',
    'virtual.contextAria': 'Current VM context',
    'virtual.logAria': 'Virtual machining log',
    'diagnostics.runtimeLog': 'Unity raw log and compatibility details',
    'virtual.operatorEvidence': 'Operation evidence',
   'virtual.operatorEvidenceAria': 'Virtual machining industrial operation evidence',
   'virtual.hud.operatorContext': 'Current VM',
   'virtual.hud.contextSummaryIdle': 'No VM selected',
   'virtual.statusIdle': 'Unity not loaded',
    'virtual.runtimeLoadingProgress': 'Unity runtime loading progress',
   'virtual.controlHelpTitle': 'Preview control notes',
    'virtual.controlHelp': 'Select a Virtual Machining node, then execute the preview process. The available Unity bridge performs scene input and machining; the current build cannot confirm scene import, while the machining-completed callback confirms a result. Maintenance actions load, reload, or reset the runtime.',
    'virtual.sceneControls': 'Preview operation',
    'virtual.manualSceneControls': 'Maintenance and compatibility',
    'virtual.artifactControls': 'Geometry Data',
    'virtual.tabGeometry': 'Workpiece / Material',
    'virtual.tabProcess': 'Process',
    'virtual.tabStiffness': 'Stiffness',
    'virtual.tabTool': 'Tool',
  },
}

Object.assign(translations.zh, {
  'inspector.tab.overview': '\u6982\u89c8',
  'inspector.tab.input': '\u8f93\u5165',
  'inspector.tab.process': '\u5de5\u827a',
  'inspector.tab.output': '\u8f93\u51fa',
  'inspector.tab.parameters': '\u53c2\u6570',
  'inspector.tab.prediction-result': '\u9884\u6d4b\u7ed3\u679c',
  'inspector.tab.unity-session': 'Unity \u4f1a\u8bdd',
  'inspector.tab.condition': '\u6761\u4ef6',
  'inspector.tab.io': 'I/O \u6458\u8981',
  'inspector.field.nodeName': '\u8282\u70b9\u540d\u79f0',
  'inspector.field.nodeId': '\u6280\u672f ID',
  'inspector.field.groupId': '\u5de5\u827a\u7ec4 ID',
  'inspector.field.processKind': '\u5de5\u827a\u7c7b\u578b',
  'inspector.field.workflowStatus': '\u5de5\u4f5c\u6d41\u72b6\u6001',
  'inspector.field.inputNodeId': '\u8f93\u5165\u8282\u70b9',
  'inspector.field.inputLabel': '\u8f93\u5165\u6807\u7b7e',
  'inspector.field.inputArtifactRole': '\u8f93\u5165\u6570\u636e\u89d2\u8272',
  'inspector.field.method': '\u65b9\u6cd5',
  'inspector.field.modelVersion': '\u6a21\u578b\u7248\u672c',
  'inspector.field.outputNodeId': '\u8f93\u51fa\u8282\u70b9',
  'inspector.field.outputLabel': '\u8f93\u51fa\u6807\u7b7e',
  'inspector.field.outputArtifactRole': '\u8f93\u51fa\u6570\u636e\u89d2\u8272',
  'inspector.field.latestResultVersion': '\u6700\u65b0\u7ed3\u679c\u7248\u672c',
  'inspector.field.resultStatus': '\u7ed3\u679c\u72b6\u6001',
  'inspector.field.workpieceSource': '\u5de5\u4ef6\u6765\u6e90',
  'inspector.field.workpieceReference': '\u5de5\u4ef6\u5f15\u7528',
  'inspector.field.material': '\u6750\u6599',
  'inspector.field.toolId': '\u5200\u5177 ID',
  'inspector.field.toolDiameter': '\u5200\u5177\u76f4\u5f84',
  'inspector.field.spindleSpeed': '\u4e3b\u8f74\u8f6c\u901f',
  'inspector.field.feedRate': '\u8fdb\u7ed9\u901f\u5ea6',
  'inspector.field.axialDepth': '\u8f74\u5411\u5207\u6df1',
  'inspector.field.designRadialDepth': '\u8bbe\u8ba1\u5f84\u5411\u5207\u6df1',
  'inspector.field.executionRadialDepth': '\u6267\u884c\u5f84\u5411\u5207\u6df1',
  'inspector.field.runtimeBaseVersion': '\u6267\u884c\u53c2\u6570\u57fa\u7ebf',
  'inspector.field.sourcePatchIds': '\u5e94\u7528\u8865\u4e01',
  'inspector.field.stiffnessFile': '\u521a\u5ea6\u6587\u4ef6',
  'inspector.field.toolpathSegmentCount': '\u5200\u8f68\u6bb5\u6570',
  'inspector.field.resultCreatedAt': '\u7ed3\u679c\u751f\u6210\u65f6\u95f4',
  'inspector.field.resultStale': '\u7ed3\u679c\u8fc7\u671f',
  'inspector.field.pointCount': '\u8bef\u5dee\u6d4b\u70b9\u6570',
  'inspector.field.averageAbsDesignSurfaceError': '\u5e73\u5747\u7edd\u5bf9\u8bbe\u8ba1\u9762\u8bef\u5dee',
  'inspector.field.availability': '\u53ef\u7528\u6027',
  'inspector.field.sessionId': '\u4f1a\u8bdd ID',
  'inspector.field.sessionStatus': '\u4f1a\u8bdd\u72b6\u6001',
  'inspector.field.geometryArtifactId': '\u51e0\u4f55\u4ea7\u7269',
  'inspector.field.sessionResultVersion': '\u4f1a\u8bdd\u7ed3\u679c\u7248\u672c',
  'inspector.field.sessionParameterBaseVersion': '\u4f1a\u8bdd\u53c2\u6570\u57fa\u7ebf',
  'inspector.field.sessionCreatedAt': '\u4f1a\u8bdd\u521b\u5efa\u65f6\u95f4',
  'inspector.field.sessionSource': '\u4f1a\u8bdd\u6765\u6e90',
  'inspector.field.sessionWarning': '\u8fd0\u884c\u65f6\u8b66\u544a',
  'inspector.field.logicKind': '\u903b\u8f91\u7c7b\u578b',
  'inspector.field.condition': '\u6761\u4ef6',
  'inspector.field.metricPath': '\u6307\u6807\u8def\u5f84',
  'inspector.field.operator': '\u8fd0\u7b97\u7b26',
  'inspector.field.threshold': '\u9608\u503c',
  'inspector.field.runtimeModel': '\u8fd0\u884c\u65f6\u6a21\u578b',
  'inspector.value.readOnlyCurrentVmResultAnalysis': '\u5f53\u524d VM \u7ed3\u679c\u7684\u53ea\u8bfb\u5206\u6790',
  'inspector.value.logicIoRetained': '\u903b\u8f91\u8f93\u5165/\u8f93\u51fa\u4fdd\u7559\u5728\u5de5\u4f5c\u6d41\u56fe\u4e2d',
  'inspector.value.sessionEvidenceUnconfirmed': '会话已记录；Unity 运行时未确认',
  'inspector.value.sessionEvidenceCompleted': '已记录完成事件；Unity 空闲未确认',
  'inspector.value.sessionEvidenceInvalidated': '会话已标记为失效',
  'inspector.value.sessionEvidenceFailed': '已记录会话失败',
  'inspector.value.sessionEvidenceRecorded': '已记录会话状态',
  'canvas.processFlowSummary': '\u8f93\u5165 \u2192 \u5de5\u827a \u2192 \u8f93\u51fa',
  'canvas.microflowAria': '\u6253\u5f00\u68c0\u67e5\u5668\u9875\u7b7e',
  'canvas.cardAria': '\u5de5\u4f5c\u6d41\u5361\u7247',
  'canvas.cardStatus.notRun': '待运行',
  'canvas.cardStatus.running': '运行中',
  'canvas.cardStatus.completed': '已完成',
  'canvas.cardStatus.prepared': '场景已准备',
  'canvas.cardStatus.resultAvailable': '结果可用',
  'canvas.cardStatus.previewRequestable': '可请求预览',
  'canvas.cardStatus.invalidated': '状态已失效',
  'canvas.cardStatus.attention': '需要关注',
  'canvas.cardStatus.unknown': '状态未知',
  'canvas.designThickness': '设计厚度',
  'canvas.executionThickness': '执行厚度',
  'canvas.previewActive': '当前预览',
  'canvas.previewAvailable': '预览数据可用',
  'unit.mm': 'mm',
  'virtual.dockContext.node': '\u8282\u70b9',
  'virtual.dockContext.session': '\u4f1a\u8bdd',
  'virtual.dockContext.result': '\u7ed3\u679c',
  'virtual.dockContext.artifact': '\u4ea7\u7269',
  'virtual.dockContext.notReady': '\u672a\u5c31\u7eea',
  'virtual.dockContext.notAvailable': '\u4e0d\u53ef\u7528',
  'virtual.operator.selectVm': '\u8bf7\u9009\u62e9\u4e00\u4e2a\u865a\u62df\u52a0\u5de5\u8282\u70b9\u4ee5\u67e5\u770b\u5de5\u5e8f\u8bc1\u636e',
  'virtual.hud.selectedVm': '\u5f53\u524d VM',
  'virtual.hud.session': '\u53ef\u89c6\u5316\u4f1a\u8bdd',
  'virtual.hud.resultVersion': '\u7ed3\u679c\u7248\u672c',
  'virtual.hud.inputArtifact': '\u8f93\u5165\u4ea7\u7269',
  'virtual.hud.outputArtifact': 'TriDexel \u8f93\u51fa\u4ea7\u7269',
  'virtual.hud.thickness': '\u539a\u5ea6\u6458\u8981',
  'virtual.hud.designSurface': '\u8bbe\u8ba1\u9762',
  'virtual.hud.executionSurface': '\u6267\u884c\u9762',
  'virtual.hud.notAvailable': '\u4e0d\u53ef\u7528',
  'diagnostics.pendingCapture': '\u5f85\u6355\u83b7 TriDexel',
  'diagnostics.runtimeStatus': '\u8fd0\u884c\u65f6\u72b6\u6001',
  'diagnostics.runtimeWarning': '\u8fd0\u884c\u65f6\u8b66\u544a',
  'diagnostics.runtimeLog': '\u0055nity \u539f\u59cb\u65e5\u5fd7\u4e0e\u517c\u5bb9\u7ec6\u8282',
  'virtual.legend.designSurfaceError': '\u8bbe\u8ba1\u9762\u8bef\u5dee',
  'virtual.legend.pointCount': '\u6d4b\u70b9',
  'virtual.legend.range': '\u8303\u56f4',
  'virtual.step.process-solution': '\u5de5\u827a\u6c42\u89e3',
  'virtual.step.input-entity': '\u8f93\u5165\u5b9e\u4f53\u51c6\u5907',
  'virtual.step.scene-input': 'Unity \u573a\u666f\u8f93\u5165\u4e0e\u53ef\u89c6\u5316\u4e0a\u4e0b\u6587',
  'virtual.step.machining': '\u4eff\u771f\u52a0\u5de5\u4efb\u52a1',
  'virtual.step.tridexel-archive': 'TriDexel \u5b9e\u4f53\u5f52\u6863',
  'virtual.step.downstream-handoff': '\u4e0b\u6e38\u4ea4\u63a5',
  'virtual.evidence.result-available': '\u9884\u6d4b\u7ed3\u679c\u53ef\u7528',
  'virtual.evidence.result-recorded': '\u5df2\u8bb0\u5f55\u7ed3\u679c\u7248\u672c\uff1b\u5b8c\u6574\u9884\u6d4b\u672a\u786e\u8ba4',
  'virtual.evidence.artifact-available': '\u4ea7\u7269\u53ef\u7528',
  'virtual.evidence.parametric-input': '\u53c2\u6570\u5316\u8f93\u5165',
  'virtual.evidence.blocked': '\u88ab\u5f53\u524d\u8bc1\u636e\u963b\u6b62',
  'virtual.evidence.not-prepared': '\u573a\u666f\u8f93\u5165\u5c1a\u672a\u53d1\u8d77',
  'virtual.evidence.prepared-for-other-vm': '\u5df2\u8bb0\u5f55\u4e3a\u5176\u4ed6 VM \u7684\u573a\u666f',
  'virtual.evidence.prepared-for-other-session': '\u5df2\u8bb0\u5f55\u4e3a\u5f53\u524d VM \u7684\u65e7\u4f1a\u8bdd',
  'virtual.evidence.frontend-state-updated': '\u524d\u7aef\u5df2\u66f4\u65b0\u573a\u666f\u8bb0\u5f55',
  'virtual.evidence.not-started': '\u5c1a\u672a\u5f00\u59cb\u52a0\u5de5',
  'virtual.evidence.awaiting-completed-callback': '\u7b49\u5f85 completed \u56de\u8c03',
  'virtual.evidence.invalidated': '\u9884\u89c8\u5df2\u5931\u6548',
  'virtual.evidence.failed': '\u9884\u6d4b\u6216\u4f1a\u8bdd\u5df2\u5931\u8d25',
  'virtual.evidence.stale': '\u8bc1\u636e\u5df2\u8fc7\u671f',
  'virtual.evidence.timeout': '\u7b49\u5f85\u8d85\u65f6',
  'virtual.evidence.warning': '\u8fd0\u884c\u65f6\u8b66\u544a / \u9700\u6062\u590d',
  'virtual.evidence.completed-callback-received': '\u5df2\u6536\u5230 completed \u56de\u8c03',
  'virtual.evidence.not-available': '\u65e0\u53ef\u7528\u8bc1\u636e',
  'virtual.evidence.artifact-captured': 'TriDexel \u4ea7\u7269\u5df2\u6355\u83b7',
  'virtual.evidence.awaiting-artifact-capture': '\u7b49\u5f85 TriDexel \u4ea7\u7269\u6355\u83b7',
  'virtual.evidence.no-downstream-consumer': '\u65e0\u4e0b\u6e38\u6d88\u8d39\u8005',
  'virtual.evidence.awaiting-artifact': '\u7b49\u5f85\u53ef\u4ea4\u63a5\u4ea7\u7269',
  'virtual.evidence.session-recorded-unconfirmed': '\u4f1a\u8bdd\u5df2\u8bb0\u5f55\uff1bUnity idle \u672a\u786e\u8ba4',
  'virtual.technicalPreviewStage.validate-current-result': '\u6821\u9a8c\u5f53\u524d\u9884\u6d4b\u7ed3\u679c',
  'virtual.technicalPreviewStage.prepare-scene': '\u91cd\u7f6e\u5e76\u5bfc\u5165\u573a\u666f',
  'virtual.technicalPreviewStage.start-machining': '\u542f\u52a8\u4eff\u771f\u52a0\u5de5',
  'virtual.technicalPreviewStage.wait-for-completed': '\u7b49\u5f85 completed \u56de\u8c03',
  'virtual.technicalPreviewStage.capture-tridexel': '\u786e\u8ba4 TriDexel \u4ea7\u7269\u6355\u83b7',
  'virtual.technicalPreviewStage.report-terminal-state': '\u62a5\u544a\u7ec8\u6001\u8bc1\u636e',
  'virtual.technicalPreviewEvidence.validated': '\u6821\u9a8c\u901a\u8fc7',
  'virtual.technicalPreviewEvidence.command-sent-unconfirmed': '\u547d\u4ee4\u5df2\u53d1\u9001\uff1bUnity \u5185\u90e8\u672a\u9a8c\u8bc1',
  'virtual.technicalPreviewEvidence.awaiting-completed-callback': '\u7b49\u5f85 completed \u56de\u8c03',
  'virtual.technicalPreviewEvidence.callback-received': '\u5df2\u6536\u5230 completed \u56de\u8c03',
  'virtual.technicalPreviewEvidence.artifact-captured-unconfirmed-idle': 'artifact \u5df2\u6355\u83b7\uff1bUnity idle \u672a\u786e\u8ba4',
  'virtual.technicalPreviewEvidence.callback-received-artifact-unconfirmed': '\u5df2\u6536\u5230\u56de\u8c03\uff1bartifact \u6355\u83b7\u672a\u786e\u8ba4',
  'virtual.technicalPreviewEvidence.guard-rejected': '\u65e2\u6709 guard \u5df2\u62d2\u7edd',
  'virtual.technicalPreviewEvidence.selection-changed': '\u6240\u9009 VM \u6216\u4f1a\u8bdd\u5df2\u53d8\u5316\uff1b\u64cd\u4f5c\u5df2\u505c\u6b62',
  'virtual.technicalPreviewEvidence.failed': '\u5df2\u505c\u6b62\uff1b\u8bf7\u68c0\u67e5\u5f53\u524d\u8bc1\u636e',
  'virtual.technicalPreviewReason.no-latest-prediction': '\u6ca1\u6709\u5f53\u524d\u53ef\u7528\u9884\u6d4b\u7ed3\u679c',
  'virtual.technicalPreviewReason.runtime-unstable': 'Unity \u8fd0\u884c\u65f6\u72b6\u6001\u4e0d\u7a33\u5b9a',
  'virtual.technicalPreviewReason.repeated-runtime-warning': 'Unity \u8fd0\u884c\u65f6\u8b66\u544a\u5c1a\u672a\u6062\u590d\uff1b\u8bf7\u4f7f\u7528\u73b0\u6709 Reload Runtime \u6216 Reset Scene \u5165\u53e3',
  'virtual.technicalPreviewReason.preview-permission-unconfirmed': 'Unity \u4e0b\u4e00\u6b65\u9884\u89c8\u8bb8\u53ef\u5c1a\u672a\u786e\u8ba4',
  'virtual.technicalPreviewReason.preview-in-flight': '\u5df2\u6709\u9884\u89c8\u6b63\u5728\u6267\u884c',
  'virtual.technicalPreviewReason.preview-guard-rejected': '\u65e2\u6709 preview guard \u5df2\u62d2\u7edd',
  'virtual.technicalPreviewReason.selection-changed': '\u6240\u9009 VM \u6216\u4f1a\u8bdd\u5df2\u53d8\u5316',
  'canvas.cardStatus.failure': '\u8fd0\u884c\u5931\u8d25',
  'canvas.cardStatus.runtimeUnstable': '\u8fd0\u884c\u65f6\u4e0d\u7a33\u5b9a',
})

Object.assign(translations.en, {
  'inspector.tab.overview': 'Overview',
  'inspector.tab.input': 'Input',
  'inspector.tab.process': 'Process',
  'inspector.tab.output': 'Output',
  'inspector.tab.parameters': 'Parameters',
  'inspector.tab.prediction-result': 'Prediction result',
  'inspector.tab.unity-session': 'Unity session',
  'inspector.tab.condition': 'Condition',
  'inspector.tab.io': 'I/O summary',
  'inspector.field.nodeName': 'Node name',
  'inspector.field.nodeId': 'Technical ID',
  'inspector.field.groupId': 'Process group ID',
  'inspector.field.processKind': 'Process type',
  'inspector.field.workflowStatus': 'Workflow status',
  'inspector.field.inputNodeId': 'Input node',
  'inspector.field.inputLabel': 'Input label',
  'inspector.field.inputArtifactRole': 'Input data role',
  'inspector.field.method': 'Method',
  'inspector.field.modelVersion': 'Model version',
  'inspector.field.outputNodeId': 'Output node',
  'inspector.field.outputLabel': 'Output label',
  'inspector.field.outputArtifactRole': 'Output data role',
  'inspector.field.latestResultVersion': 'Latest result version',
  'inspector.field.resultStatus': 'Result status',
  'inspector.field.workpieceSource': 'Workpiece source',
  'inspector.field.workpieceReference': 'Workpiece reference',
  'inspector.field.material': 'Material',
  'inspector.field.toolId': 'Tool ID',
  'inspector.field.toolDiameter': 'Tool diameter',
  'inspector.field.spindleSpeed': 'Spindle speed',
  'inspector.field.feedRate': 'Feed rate',
  'inspector.field.axialDepth': 'Axial depth',
  'inspector.field.designRadialDepth': 'Design radial depth',
  'inspector.field.executionRadialDepth': 'Execution radial depth',
  'inspector.field.runtimeBaseVersion': 'Execution parameter base',
  'inspector.field.sourcePatchIds': 'Applied patches',
  'inspector.field.stiffnessFile': 'Stiffness file',
  'inspector.field.toolpathSegmentCount': 'Toolpath segments',
  'inspector.field.resultCreatedAt': 'Result created at',
  'inspector.field.resultStale': 'Result stale',
  'inspector.field.pointCount': 'Error points',
  'inspector.field.averageAbsDesignSurfaceError': 'Average absolute design-surface error',
  'inspector.field.availability': 'Availability',
  'inspector.field.sessionId': 'Session ID',
  'inspector.field.sessionStatus': 'Session status',
  'inspector.field.geometryArtifactId': 'Geometry artifact',
  'inspector.field.sessionResultVersion': 'Session result version',
  'inspector.field.sessionParameterBaseVersion': 'Session parameter base',
  'inspector.field.sessionCreatedAt': 'Session created at',
  'inspector.field.sessionSource': 'Session source',
  'inspector.field.sessionWarning': 'Runtime warning',
  'inspector.field.logicKind': 'Logic type',
  'inspector.field.condition': 'Condition',
  'inspector.field.metricPath': 'Metric path',
  'inspector.field.operator': 'Operator',
  'inspector.field.threshold': 'Threshold',
  'inspector.field.runtimeModel': 'Runtime model',
  'inspector.value.readOnlyCurrentVmResultAnalysis': 'Read-only analysis of the current VM result',
  'inspector.value.logicIoRetained': 'Logic input/output remains in the workflow graph',
  'inspector.value.sessionEvidenceUnconfirmed': 'Session record available; Unity runtime unconfirmed',
  'inspector.value.sessionEvidenceCompleted': 'Completion recorded; Unity idle unconfirmed',
  'inspector.value.sessionEvidenceInvalidated': 'Session marked invalidated',
  'inspector.value.sessionEvidenceFailed': 'Session failure recorded',
  'inspector.value.sessionEvidenceRecorded': 'Session state recorded',
  'canvas.processFlowSummary': 'Input \u2192 Process \u2192 Output',
  'canvas.microflowAria': 'Open Inspector tab',
  'canvas.cardAria': 'Workflow card',
  'canvas.cardStatus.notRun': 'Not run',
  'canvas.cardStatus.running': 'Running',
  'canvas.cardStatus.completed': 'Completed',
  'canvas.cardStatus.prepared': 'Scene prepared',
  'canvas.cardStatus.resultAvailable': 'Result available',
  'canvas.cardStatus.previewRequestable': 'Preview may be requested',
  'canvas.cardStatus.invalidated': 'Status invalidated',
  'canvas.cardStatus.attention': 'Attention required',
  'canvas.cardStatus.unknown': 'Status unknown',
  'canvas.designThickness': 'Design thickness',
  'canvas.executionThickness': 'Execution thickness',
  'canvas.previewActive': 'Current preview',
  'canvas.previewAvailable': 'Preview data available',
  'unit.mm': 'mm',
  'virtual.dockContext.node': 'Node',
  'virtual.dockContext.session': 'Session',
  'virtual.dockContext.result': 'Result',
  'virtual.dockContext.artifact': 'Artifact',
  'virtual.dockContext.notReady': 'Not ready',
  'virtual.dockContext.notAvailable': 'Not available',
  'virtual.operator.selectVm': 'Select a Virtual Machining node to inspect industrial operation evidence.',
  'virtual.hud.selectedVm': 'Selected VM',
  'virtual.hud.session': 'Visualization session',
  'virtual.hud.resultVersion': 'Result version',
  'virtual.hud.inputArtifact': 'Input artifact',
  'virtual.hud.outputArtifact': 'TriDexel output artifact',
  'virtual.hud.thickness': 'Thickness summary',
  'virtual.hud.designSurface': 'Design surface',
  'virtual.hud.executionSurface': 'Execution surface',
  'virtual.hud.notAvailable': 'Not available',
  'diagnostics.pendingCapture': 'Pending TriDexel capture',
  'diagnostics.runtimeStatus': 'Runtime status',
  'diagnostics.runtimeWarning': 'Runtime warning',
  'diagnostics.runtimeLog': 'Unity raw log and compatibility details',
  'virtual.legend.designSurfaceError': 'Design-surface error',
  'virtual.legend.pointCount': 'points',
  'virtual.legend.range': 'range',
  'virtual.step.process-solution': 'Process solution',
  'virtual.step.input-entity': 'Input entity preparation',
  'virtual.step.scene-input': 'Unity scene input and visualization context',
  'virtual.step.machining': 'Simulated machining task',
  'virtual.step.tridexel-archive': 'TriDexel entity archive',
  'virtual.step.downstream-handoff': 'Downstream handoff',
  'virtual.evidence.result-available': 'Prediction result available',
  'virtual.evidence.result-recorded': 'Result version recorded; full prediction unconfirmed',
  'virtual.evidence.artifact-available': 'Artifact available',
  'virtual.evidence.parametric-input': 'Parametric input',
  'virtual.evidence.blocked': 'Blocked by current evidence',
  'virtual.evidence.not-prepared': 'Scene input not started',
  'virtual.evidence.prepared-for-other-vm': 'Recorded for another VM',
  'virtual.evidence.prepared-for-other-session': 'Recorded for an older session of this VM',
  'virtual.evidence.frontend-state-updated': 'Frontend scene record updated',
  'virtual.evidence.not-started': 'Machining not started',
  'virtual.evidence.awaiting-completed-callback': 'Awaiting completed callback',
  'virtual.evidence.invalidated': 'Preview invalidated',
  'virtual.evidence.failed': 'Prediction or session failed',
  'virtual.evidence.stale': 'Evidence is stale',
  'virtual.evidence.timeout': 'Waiting timed out',
  'virtual.evidence.warning': 'Runtime warning / recovery required',
  'virtual.evidence.completed-callback-received': 'Completed callback received',
  'virtual.evidence.not-available': 'No available evidence',
  'virtual.evidence.artifact-captured': 'TriDexel artifact captured',
  'virtual.evidence.awaiting-artifact-capture': 'Awaiting TriDexel artifact capture',
  'virtual.evidence.no-downstream-consumer': 'No downstream consumer',
  'virtual.evidence.awaiting-artifact': 'Awaiting handoff artifact',
  'virtual.evidence.session-recorded-unconfirmed': 'Session recorded; Unity idle unconfirmed',
  'virtual.technicalPreviewStage.validate-current-result': 'Validate current prediction result',
  'virtual.technicalPreviewStage.prepare-scene': 'Reset and import scene',
  'virtual.technicalPreviewStage.start-machining': 'Start simulated machining',
  'virtual.technicalPreviewStage.wait-for-completed': 'Await completed callback',
  'virtual.technicalPreviewStage.capture-tridexel': 'Confirm TriDexel artifact capture',
  'virtual.technicalPreviewStage.report-terminal-state': 'Report terminal evidence',
  'virtual.technicalPreviewEvidence.validated': 'Validation passed',
  'virtual.technicalPreviewEvidence.command-sent-unconfirmed': 'Command sent; Unity internal completion unconfirmed',
  'virtual.technicalPreviewEvidence.awaiting-completed-callback': 'Awaiting completed callback',
  'virtual.technicalPreviewEvidence.callback-received': 'Completed callback received',
  'virtual.technicalPreviewEvidence.artifact-captured-unconfirmed-idle': 'Artifact captured; Unity idle unconfirmed',
  'virtual.technicalPreviewEvidence.callback-received-artifact-unconfirmed': 'Completed callback received; artifact capture unconfirmed',
  'virtual.technicalPreviewEvidence.guard-rejected': 'Existing guard rejected the operation',
  'virtual.technicalPreviewEvidence.selection-changed': 'Selected VM or session changed; operation stopped',
  'virtual.technicalPreviewEvidence.failed': 'Stopped; inspect current evidence',
  'virtual.technicalPreviewReason.no-latest-prediction': 'No current available prediction result',
  'virtual.technicalPreviewReason.runtime-unstable': 'Unity runtime is unstable',
  'virtual.technicalPreviewReason.repeated-runtime-warning': 'Unity runtime warning has not recovered; use the existing Reload Runtime or Reset Scene entry.',
  'virtual.technicalPreviewReason.preview-permission-unconfirmed': 'Unity permission for the next preview is not yet confirmed',
  'virtual.technicalPreviewReason.preview-in-flight': 'A preview is already in flight',
  'virtual.technicalPreviewReason.preview-guard-rejected': 'Existing preview guard rejected the operation',
  'virtual.technicalPreviewReason.selection-changed': 'Selected VM or session changed',
  'canvas.cardStatus.failure': 'Run failed',
  'canvas.cardStatus.runtimeUnstable': 'Runtime unstable',
})

Object.assign(translations.zh, {
  'actions.exportVmErrorResults': '导出误差结果表（CSV）',
  'results.editorLabel': '结果分析',
  'results.eyebrow': '虚拟加工 · 当前预测结果',
  'results.title': '误差结果表',
  'results.currentPrediction': '当前预测',
  'results.maxAbsDesignSurfaceError': '最大绝对设计面误差',
  'results.meanAbsDesignSurfaceError': '平均绝对设计面误差',
  'results.pointCount': '测点数',
  'results.defaultOrder': '\u6309\u6d4b\u70b9\u7d22\u5f15 I \u2191\u3001J \u2191\u3001K \u2191 \u7684\u77e9\u9635\u987a\u5e8f\u6392\u5217\uff1b\u9644\u52a0\u6267\u884c\u8bed\u4e49\u5b57\u6bb5\u53ef\u6309\u9700\u5c55\u5f00\u3002',
  'results.stale': '当前预测已过期，仍按原始结果只读展示。',
  'results.staleReason': '原因',
  'results.metadataOnly': '当前结果仅有元数据；完整预测点表不可用，因此不能导出 CSV。',
  'results.noCurrentResult': '当前 VM 没有可审查的预测结果。',
  'results.emptyPointTable': '当前预测点表为空。',
  'results.sourceNote': '仅使用当前 VM 的 prediction result；不读取 Unity machining payload 坐标。',
  'results.table': '测点误差',
  'results.showMoreColumns': '显示更多列',
  'results.hideMoreColumns': '隐藏附加列',
  'results.exportFailed': 'CSV 导出失败；请重试或使用浏览器的保存功能。',
  'results.column.pointId': '测点 ID',
  'results.column.xMm': 'X (mm)',
  'results.column.yMm': 'Y (mm)',
  'results.column.zMm': 'Z (mm)',
  'results.column.designSurfaceErrorMm': '设计面误差 (mm)',
  'results.column.executionSurfaceErrorMm': '执行面误差 (mm)',
  'results.column.computedActualThicknessMm': '推导实际厚度 (mm)',
  'results.column.executionRadialDepthMm': '执行径向切深 (mm)',
  'results.column.stiffnessNPerMm': '刚度 (N/mm)',
})

Object.assign(translations.en, {
  'actions.exportVmErrorResults': 'Export error results (CSV)',
  'results.editorLabel': 'Results analysis',
  'results.eyebrow': 'Virtual machining · Current prediction result',
  'results.title': 'Error result table',
  'results.currentPrediction': 'Current prediction',
  'results.maxAbsDesignSurfaceError': 'Max absolute design-surface error',
  'results.meanAbsDesignSurfaceError': 'Mean absolute design-surface error',
  'results.pointCount': 'Points',
  'results.defaultOrder': 'Sorted in matrix order: I \u2191, then J \u2191, then K \u2191; execution fields can be expanded when needed.',
  'results.stale': 'The current prediction is stale and remains available as read-only evidence.',
  'results.staleReason': 'Reason',
  'results.metadataOnly': 'Only current-result metadata is available; no complete prediction point table can be exported.',
  'results.noCurrentResult': 'This VM has no reviewable current prediction result.',
  'results.emptyPointTable': 'The current prediction point table is empty.',
  'results.sourceNote': 'Uses only the current VM prediction result; Unity machining-payload coordinates are not read.',
  'results.table': 'Point errors',
  'results.showMoreColumns': 'Show more columns',
  'results.hideMoreColumns': 'Hide extra columns',
  'results.exportFailed': 'CSV export failed. Retry or use the browser save option.',
  'results.column.pointId': 'Point ID',
  'results.column.xMm': 'X (mm)',
  'results.column.yMm': 'Y (mm)',
  'results.column.zMm': 'Z (mm)',
  'results.column.designSurfaceErrorMm': 'Design-surface error (mm)',
  'results.column.executionSurfaceErrorMm': 'Execution-surface error (mm)',
  'results.column.computedActualThicknessMm': 'Computed actual thickness (mm)',
  'results.column.executionRadialDepthMm': 'Execution radial depth (mm)',
  'results.column.stiffnessNPerMm': 'Stiffness (N/mm)',
})

Object.assign(translations.zh, {
  'diagnostics.filterSource': '来源',
  'diagnostics.filterSeverity': '严重程度',
  'diagnostics.source.all': '全部来源',
  'diagnostics.source.runtime': '运行时',
  'diagnostics.source.session': '会话',
  'diagnostics.source.result': '结果',
  'diagnostics.source.artifact': '产物',
  'diagnostics.source.run': '运行记录',
  'diagnostics.severity.all': '全部级别',
  'diagnostics.severity.error': '错误',
  'diagnostics.severity.warning': '警告',
  'diagnostics.severity.info': '信息',
  'diagnostics.item.runtime-status': '运行时状态',
  'diagnostics.item.guard-reason': '技术快捷操作守卫',
  'diagnostics.item.session-status': '预览会话',
  'diagnostics.item.result-stale': '结果已过时',
  'diagnostics.item.artifact-stale': '产物已过时',
  'diagnostics.item.run-event': '运行事件',
  'diagnostics.item.workflow-status': '工作流状态',
  'diagnostics.jump.canvas': '画布',
  'diagnostics.jump.inspector': 'Inspector',
  'diagnostics.jump.unity': 'Unity',
  'diagnostics.empty': '当前筛选下没有诊断项。',
  'diagnostics.runtimeLog': 'Unity 原始日志与兼容细节',
})

Object.assign(translations.en, {
  'diagnostics.filterSource': 'Source',
  'diagnostics.filterSeverity': 'Severity',
  'diagnostics.source.all': 'All sources',
  'diagnostics.source.runtime': 'Runtime',
  'diagnostics.source.session': 'Session',
  'diagnostics.source.result': 'Result',
  'diagnostics.source.artifact': 'Artifact',
  'diagnostics.source.run': 'Run record',
  'diagnostics.severity.all': 'All severities',
  'diagnostics.severity.error': 'Error',
  'diagnostics.severity.warning': 'Warning',
  'diagnostics.severity.info': 'Info',
  'diagnostics.item.runtime-status': 'Runtime status',
  'diagnostics.item.guard-reason': 'Technical action guard',
  'diagnostics.item.session-status': 'Preview session',
  'diagnostics.item.result-stale': 'Stale result',
  'diagnostics.item.artifact-stale': 'Stale artifact',
  'diagnostics.item.run-event': 'Run event',
  'diagnostics.item.workflow-status': 'Workflow status',
  'diagnostics.jump.canvas': 'Canvas',
  'diagnostics.jump.inspector': 'Inspector',
  'diagnostics.jump.unity': 'Unity',
  'diagnostics.empty': 'No diagnostic items match the current filters.',
  'diagnostics.runtimeLog': 'Unity raw log and compatibility details',
})

Object.assign(translations.zh, {
  'results.column.zMmBackendPrediction': 'Z\uff08\u540e\u7aef\u9884\u6d4b\u5750\u6807\uff0cmm\uff09',
  'runtime.eventCount': '{count} \u4e2a\u4e8b\u4ef6',
  'runtime.eventCountArchived': '{count} \u4e2a\u4e8b\u4ef6\uff08{archived} \u4e2a\u5df2\u5f52\u6863\u8fd0\u884c\uff09',
  'runtime.eventEmpty': '\u6682\u65e0\u4e8b\u4ef6',
  'runtime.eventUnknown': '\u4e8b\u4ef6',
  'runtime.meta.result': '\u7ed3\u679c',
  'runtime.meta.preview': '\u9884\u89c8',
  'runtime.meta.artifact': '\u4ea7\u7269',
  'runtime.meta.geometry': '\u51e0\u4f55',
  'runtime.meta.label': '\u6807\u7b7e',
  'runtime.meta.stale': '\u5df2\u8fc7\u65f6',
  'runtime.meta.reason': '\u539f\u56e0',
  'runtime.meta.skip': '\u8df3\u8fc7',
  'runtime.meta.base': '\u57fa\u7ebf',
  'runtime.meta.patch': '\u8865\u4e01',
  'runtime.meta.block': '\u963b\u65ad',
  'dataflow.summary': '{bases} \u4e2a\u53c2\u6570\u57fa\u7ebf / {patches} \u4e2a\u8865\u4e01 / {results} \u4e2a\u7ed3\u679c',
  'dataflow.parameterBases': '\u53c2\u6570\u57fa\u7ebf',
  'dataflow.parameterPatches': '\u53c2\u6570\u8865\u4e01',
  'dataflow.resultVersions': '\u7ed3\u679c\u7248\u672c',
  'dataflow.geometryArtifacts': '\u51e0\u4f55\u4ea7\u7269',
  'dataflow.stale': '{count} \u4e2a\u5df2\u8fc7\u65f6',
  'dataflow.activeRefs': '{count} \u4e2a\u6d3b\u52a8\u5f15\u7528',
  'dataflow.none': '\u65e0',
  'diagnostics.none': '\u65e0',
  'diagnostics.idle': '\u7a7a\u95f2',
  'diagnostics.exportRequested': '\u5df2\u8bf7\u6c42\u5bfc\u51fa',
  'diagnostics.unknown': '\u672a\u77e5',
  'diagnostics.frontendCommandAllowed': '\u524d\u7aef\u547d\u4ee4\u5141\u8bb8',
  'diagnostics.unityIdle': 'Unity \u7a7a\u95f2\u72b6\u6001',
  'diagnostics.unityIdleUnconfirmed': '\u672a\u786e\u8ba4',
  'diagnostics.detail.block': '\u963b\u65ad\u539f\u56e0',
  'diagnostics.detail.runtime': '\u8fd0\u884c\u65f6',
  'diagnostics.detail.lastError': '\u4e0a\u6b21\u9519\u8bef',
  'diagnostics.detail.runtimeWarning': '\u8fd0\u884c\u65f6\u8b66\u544a',
  'diagnostics.detail.session': '\u4f1a\u8bdd',
  'diagnostics.detail.rerun': '\u9700\u91cd\u8dd1\u8282\u70b9',
  'diagnostics.detail.node': '\u8282\u70b9',
  'diagnostics.detail.status': '\u72b6\u6001',
  'virtual.previewStatus.busy': 'Unity \u9884\u89c8\u72b6\u6001\uff1a\u6b63\u5728\u9884\u89c8\uff1a{node}',
  'virtual.previewStatus.reloading': 'Unity \u9884\u89c8\u72b6\u6001\uff1a\u6b63\u5728\u91cd\u65b0\u52a0\u8f7d Unity \u8fd0\u884c\u65f6',
  'virtual.previewStatus.runtimeUnstable': 'Unity \u9884\u89c8\u72b6\u6001\uff1a\u8fd0\u884c\u65f6\u6545\u969c\uff1b\u8bf7\u91cd\u65b0\u52a0\u8f7d Unity \u8fd0\u884c\u65f6',
  'virtual.previewStatus.invalidated': 'Unity \u9884\u89c8\u72b6\u6001\uff1a\u9884\u89c8\u5df2\u4e2d\u65ad\uff1b\u8bf7\u91cd\u65b0\u52a0\u8f7d Unity \u8fd0\u884c\u65f6',
  'virtual.previewStatus.sceneInputConfirmed': 'Unity \u9884\u89c8\u72b6\u6001\uff1a\u573a\u666f\u8f93\u5165\u5df2\u786e\u8ba4\uff1b\u53ef\u6267\u884c\u9884\u89c8\u547d\u4ee4',
  'virtual.previewStatus.sceneInputUnconfirmed': 'Unity \u9884\u89c8\u72b6\u6001\uff1a\u5df2\u53d1\u9001\u573a\u666f\u8f93\u5165\u547d\u4ee4\uff1bUnity \u786e\u8ba4\u4e0d\u53ef\u7528',
  'virtual.previewStatus.previewRequestable': 'Unity \u9884\u89c8\u72b6\u6001\uff1a\u53ef\u6267\u884c\u9884\u89c8\u547d\u4ee4\uff1bUnity \u7a7a\u95f2\u72b6\u6001\u672a\u786e\u8ba4',
})

Object.assign(translations.en, {
  'results.column.zMmBackendPrediction': 'Z (backend prediction coordinate, mm)',
  'runtime.eventCount': '{count} events',
  'runtime.eventCountArchived': '{count} events ({archived} archived runs)',
  'runtime.eventEmpty': 'No events',
  'runtime.eventUnknown': 'event',
  'runtime.meta.result': 'result',
  'runtime.meta.preview': 'preview',
  'runtime.meta.artifact': 'artifact',
  'runtime.meta.geometry': 'geometry',
  'runtime.meta.label': 'label',
  'runtime.meta.stale': 'stale',
  'runtime.meta.reason': 'reason',
  'runtime.meta.skip': 'skip',
  'runtime.meta.base': 'base',
  'runtime.meta.patch': 'patch',
  'runtime.meta.block': 'block',
  'dataflow.summary': '{bases} bases / {patches} patches / {results} results',
  'dataflow.parameterBases': 'Parameter Bases',
  'dataflow.parameterPatches': 'Parameter Patches',
  'dataflow.resultVersions': 'Result Versions',
  'dataflow.geometryArtifacts': 'Geometry Artifacts',
  'dataflow.stale': '{count} stale',
  'dataflow.activeRefs': '{count} active refs',
  'dataflow.none': 'none',
  'diagnostics.none': 'none',
  'diagnostics.idle': 'idle',
  'diagnostics.exportRequested': 'export requested',
  'diagnostics.unknown': 'unknown',
  'diagnostics.frontendCommandAllowed': 'frontend command allowed',
  'diagnostics.unityIdle': 'Unity idle',
  'diagnostics.unityIdleUnconfirmed': 'unconfirmed',
  'diagnostics.detail.block': 'block',
  'diagnostics.detail.runtime': 'runtime',
  'diagnostics.detail.lastError': 'last error',
  'diagnostics.detail.runtimeWarning': 'warning',
  'diagnostics.detail.session': 'session',
  'diagnostics.detail.rerun': 'rerun',
  'diagnostics.detail.node': 'node',
  'diagnostics.detail.status': 'status',
  'virtual.previewStatus.busy': 'Unity Preview Status: Preview running: {node}',
  'virtual.previewStatus.reloading': 'Unity Preview Status: Reloading Unity runtime',
  'virtual.previewStatus.runtimeUnstable': 'Unity Preview Status: Runtime faulted; reload Unity runtime',
  'virtual.previewStatus.invalidated': 'Unity Preview Status: Preview interrupted; reload Unity runtime',
  'virtual.previewStatus.sceneInputConfirmed': 'Unity Preview Status: Scene input confirmed; preview command available',
  'virtual.previewStatus.sceneInputUnconfirmed': 'Unity Preview Status: Scene input command sent; Unity confirmation unavailable',
  'virtual.previewStatus.previewRequestable': 'Unity Preview Status: Preview command available; Unity idle unconfirmed',
})

Object.assign(translations.zh, {
  'virtual.inspector.workflowLabel': '\u5de5\u4f5c\u6d41\u540d\u79f0',
  'virtual.inspector.nodeId': '\u8282\u70b9 ID',
  'virtual.inspector.geometrySource': '\u51e0\u4f55\u6765\u6e90',
  'virtual.inspector.geometryArtifact': '\u51e0\u4f55\u4ea7\u7269',
  'virtual.inspector.designSurfaceThickness': '\u8bbe\u8ba1\u9762\u539a\u5ea6',
  'virtual.inspector.executionSurfaceThickness': '\u6267\u884c\u9762\u539a\u5ea6',
  'virtual.inspector.currentThicknessField': '\u5f53\u524d\u539a\u5ea6\u5b57\u6bb5',
  'virtual.inspector.executionRadialDepthField': '\u6267\u884c\u5f84\u5411\u5207\u6df1\u5b57\u6bb5',
  'virtual.inspector.runtimeBase': '\u6267\u884c\u53c2\u6570\u57fa\u7ebf',
  'virtual.inspector.sourcePatches': '\u6765\u6e90\u8865\u4e01',
  'virtual.inspector.previewSession': '\u9884\u89c8\u4f1a\u8bdd',
  'virtual.inspector.previewSource': '\u9884\u89c8\u6765\u6e90',
  'virtual.inspector.fieldSummary': '\u6570\u91cf {count} / \u6700\u5c0f {min} / \u6700\u5927 {max} / \u5e73\u5747 {mean}',
  'virtual.value.notAvailable': '\u4e0d\u53ef\u7528',
  'virtual.value.notConfigured': '\u672a\u914d\u7f6e',
  'virtual.value.notRunYet': '\u5c1a\u672a\u8fd0\u884c',
  'virtual.value.none': '\u65e0',
  'virtual.value.notReady': '\u672a\u5c31\u7eea',
  'virtual.value.active': '\u6d3b\u52a8',
  'virtual.value.notSelected': '\u672a\u9009\u62e9',
  'virtual.value.notResolved': '\u672a\u89e3\u6790',
  'virtual.geometry.fileArtifact': '\u6587\u4ef6 {fileName} / {artifactId}',
  'virtual.geometry.fileUnavailable': '\u6587\u4ef6 {fileName} / {reason}',
  'virtual.geometry.upstreamArtifact': '\u4e0a\u6e38 {nodeId} / {artifactId}',
  'virtual.geometry.upstreamUnavailable': '\u4e0a\u6e38 {nodeId} / {reason}',
  'virtual.geometry.parametric': '\u53c2\u6570\u5316',
  'virtual.artifact.stale': '\u5df2\u8fc7\u65f6',
  'virtual.artifact.fresh': '\u6700\u65b0',
})

Object.assign(translations.en, {
  'virtual.inspector.workflowLabel': 'Workflow label',
  'virtual.inspector.nodeId': 'Node ID',
  'virtual.inspector.geometrySource': 'Geometry source',
  'virtual.inspector.geometryArtifact': 'Geometry artifact',
  'virtual.inspector.designSurfaceThickness': 'Design surface thickness',
  'virtual.inspector.executionSurfaceThickness': 'Execution surface thickness',
  'virtual.inspector.currentThicknessField': 'Current thickness field',
  'virtual.inspector.executionRadialDepthField': 'Execution radial depth field',
  'virtual.inspector.runtimeBase': 'Runtime base',
  'virtual.inspector.sourcePatches': 'Source patches',
  'virtual.inspector.previewSession': 'Preview session',
  'virtual.inspector.previewSource': 'Preview source',
  'virtual.inspector.fieldSummary': 'count {count} / min {min} / max {max} / mean {mean}',
  'virtual.value.notAvailable': 'Not available',
  'virtual.value.notConfigured': 'Not configured',
  'virtual.value.notRunYet': 'Not run yet',
  'virtual.value.none': 'None',
  'virtual.value.notReady': 'Not ready',
  'virtual.value.active': 'Active',
  'virtual.value.notSelected': 'Not selected',
  'virtual.value.notResolved': 'Not resolved',
  'virtual.geometry.fileArtifact': 'File {fileName} / {artifactId}',
  'virtual.geometry.fileUnavailable': 'File {fileName} / {reason}',
  'virtual.geometry.upstreamArtifact': 'Upstream {nodeId} / {artifactId}',
  'virtual.geometry.upstreamUnavailable': 'Upstream {nodeId} / {reason}',
  'virtual.geometry.parametric': 'Parametric',
  'virtual.artifact.stale': 'Stale',
  'virtual.artifact.fresh': 'Fresh',
})

Object.assign(translations.zh, {
  'bottom.eventLogSummary': '\u6700\u8fd1\u4e8b\u4ef6',
  'bottom.dataflowSummary': '\u5df2\u5b58\u72b6\u6001\u6982\u89c8',
  'bottom.unityRuntimeSummary': '\u8fd0\u884c\u65f6\u6458\u8981',
  'bottom.inspectorSummary': '\u5f53\u524d\u5bf9\u8c61',
  'diagnostics.commandAvailability': '\u524d\u7aef\u547d\u4ee4\u53ef\u7528\u6027',
  'diagnostics.noErrorsOrWarnings': '\u65e0\u9519\u8bef\u6216\u8b66\u544a',
})

Object.assign(translations.en, {
  'bottom.eventLogSummary': 'Recent events',
  'bottom.dataflowSummary': 'Stored state overview',
  'bottom.unityRuntimeSummary': 'Runtime summary',
  'bottom.inspectorSummary': 'Selected object',
  'diagnostics.commandAvailability': 'Frontend command availability',
  'diagnostics.noErrorsOrWarnings': 'No errors or warnings',
})

const NODE_WIDTH = 220
const NODE_HEIGHT = 124
const NODE_MARGIN = 28
const PROCESS_GAP = 280
const CANVAS_FIT_PADDING = 24

const MATERIAL_LIBRARY = [
  {
    density: '2.81',
    elasticModulus: '71.7',
    id: '7075-T6',
    label: '7075-T6',
    name: '7075-T6',
    poissonRatio: '0.33',
  },
]

const TOOL_LIBRARY = [
  {
    cutter_length: '10',
    diameter: '4.0',
    helix_angle: '30',
    id: 'flat_end_mill',
    imageUrl: './tool-library/flat-end-mill.png',
    immersion_angle: '90',
    label: '平底铣刀',
    overall_length: '32',
    teeth: '2',
    type: 'flat_end_mill',
  },
]

const processRegistry = [
  {
    catalogMetaKey: 'catalog.process.arpplMeta',
    catalogNameKey: 'catalog.process.arppl',
    id: 'arppl-process-a',
    kind: 'arppl',
    fallbackName: 'ARPPL point-to-plane registration',
    inputType: 'point_cloud_pair',
    outputType: 'pose',
    defaultApiBase: defaultApiBase(),
    standaloneUrl: defaultStandaloneUrl(),
    defaultParameters: {
      u: '0.001',
      alpha: '-inf',
      lower_tol: '-0.2',
      upper_tol: '20',
      max_outer: '30',
      max_inner: '6',
      sample_ratio: 'full',
      visual_sample_size: '20000',
      persistRecord: true,
    },
  },
  {
    catalogMetaKey: 'catalog.process.wallThicknessMeta',
    catalogNameKey: 'catalog.process.wallThickness',
    id: 'wall-thickness-compensation',
    kind: 'wall-thickness-compensation',
    fallbackName: 'Wall thickness compensation',
    inputType: 'wall_error',
    outputType: 'compensation_plan',
    defaultApiBase: defaultWallCompensationApiBase(),
    standaloneUrl: defaultWallCompensationStandaloneUrl(),
    defaultParameters: {
      method: 'stiffness_based',
      radial_depth: '1.0',
      model_version: 'v1.0',
      reference_average_stiffness: String(DEFAULT_STIFFNESS_AVERAGE),
      milling_average_stiffness: String(DEFAULT_STIFFNESS_AVERAGE),
      reference_stiffness_file_name: DEFAULT_STIFFNESS_FILE_NAME,
      milling_stiffness_file_name: DEFAULT_STIFFNESS_FILE_NAME,
      error_points: JSON.stringify(defaultWallErrorPoints(), null, 2),
    },
  },
]

const LOGIC_NODE_DEFINITIONS = {
  condition: {
    kind: 'condition',
    nameKey: 'logic.condition',
    metaKey: 'logic.conditionMeta',
    defaultParameters: {
      metricPath: 'max_wall_error',
      operator: '>',
      threshold: '0.05',
      trueLabel: 'true',
      falseLabel: 'false',
    },
  },
  stop: {
    kind: 'stop',
    nameKey: 'logic.stop',
    metaKey: 'logic.stopMeta',
    defaultParameters: {
      metricPath: 'wall_error.summary.max',
      tolerance: '0.02',
      maxIterations: '3',
      stopReason: 'converged',
    },
  },
  'parameter-update': {
    kind: 'parameter-update',
    nameKey: 'logic.parameterUpdate',
    metaKey: 'logic.parameterUpdateMeta',
    defaultParameters: {
      sourcePath: 'compensation_plan.radial_depth_delta',
      targetPath: 'process_parameters.radial_depth',
      updateMode: 'add',
      note: '',
    },
  },
  'human-review': {
    kind: 'human-review',
    nameKey: 'logic.humanReview',
    metaKey: 'logic.humanReviewMeta',
    defaultParameters: {
      prompt: 'Review workflow result before continuing.',
      approveLabel: 'Approve',
      rejectLabel: 'Reject',
      reviewerRole: '',
    },
  },
}

const WORKBENCH_LAYOUT_VERSION = 'workflow-platform-ia-ui-redesign-v9'
const WORKBENCH_LAYOUT_VERSION_STORAGE_KEY = 'workflow-workbench-layout-version'
const WORKBENCH_LAYOUT_STORAGE_KEY = 'workflow-workbench-layout'
const WORKBENCH_LAYOUT_DEFAULTS = {
  bottomHeight: 280,
  leftWidth: 232,
  rightWidth: 400,
}
const WORKBENCH_LAYOUT_LIMITS = {
  bottomHeight: { max: 620, min: 150 },
  leftWidth: { max: 420, min: 160 },
  rightWidth: { max: 900, min: 360 },
}

function normalizeWorkflowLanguage(value) {
  const normalized = typeof value === 'string'
    ? value.trim().toLowerCase().replaceAll('_', '-')
    : ''
  if (normalized === 'zh' || normalized.startsWith('zh-')) return 'zh'
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en'
  return 'zh'
}

const state = {
  activeInspectorTab: 'overview',
  canvasViewport: { zoom: 1 },
  connectingFrom: null,
  diagnosticFilters: { severity: 'all', source: 'all' },
  editorView: { kind: 'canvas' },
  edges: [],
  idCounter: 1,
  language: normalizeWorkflowLanguage(localStorage.getItem('workflow-language')),
  lastResponse: null,
  nodes: [],
  pendingGeometryCaptureSessionId: null,
  pendingTriDexelExportDownload: false,
  preparedVirtualSceneSessionId: null,
  previewRuntimeStatus: {
    current_session_id: null,
    last_runtime_warning: null,
    node_short_label: null,
    requires_rerun_node_id: null,
    safe_to_preview: true,
    status: 'preview_requestable',
    updated_at: null,
  },
  selectedEdgeIndex: null,
  selectedNodeId: null,
  technicalPreviewShortcut: null,
  virtualMachining: null,
  virtualPreviewInFlight: false,
  workbenchStatus: { fact: '', severity: 'info', tone: 'neutral' },
  workflowState: createInitialWorkflowState(),
}

let activeWorkpiecePreview = null
let currentGraphPresentation = null
let pendingCanvasScrollPosition = null
let canvasViewportStabilizing = false
let activeUnityScenePreparationAbortController = null

const elements = createDomRefs(document)
const workbenchCommandDescriptors = createWorkbenchCommandDescriptors()

bootstrap()

function bootstrap() {
  if (localStorage.getItem('workflow-language') !== state.language) {
    localStorage.setItem('workflow-language', state.language)
  }
  state.virtualMachining = createVirtualMachiningWidget({
    canvas: elements.virtualMachiningCanvas,
    log: elements.virtualMachiningLog,
    progress: elements.virtualMachiningProgress,
    status: elements.virtualMachiningStatus,
  })
  installUnityRuntimeErrorGuard()
  installWorkflowGeometryArtifactListener()
  translate()
  renderCatalog()
  renderGraph()
  bindEvents()
  migrateWorkbenchLayoutState()
  restoreBottomPanelState()
  restoreWorkbenchLayout()
  restoreUnityRailState()
  publishWorkflowRuntimeState()
}

function bindEvents() {
  bindWorkflowEventController({
    elements,
    document,
    window,
    commandDescriptors: workbenchCommandDescriptors,
    handlers: {
      changeLanguage(language) {
        state.language = normalizeWorkflowLanguage(language)
        localStorage.setItem('workflow-language', state.language)
        translate()
        renderCatalog()
        renderGraph()
        refreshLocalizedRuntimeViews()
        if (elements.nodeDialog.open) renderDialogContent()
      },
      fitCanvasView,
      returnToCanvas,
      zoomCanvasIn: () => changeCanvasZoom(1),
      zoomCanvasOut: () => changeCanvasZoom(-1),
      saveApiBaseFromField,
      loadManifestForSelection: () => void loadManifestForSelection(),
      runWorkflowAll: () => void runWorkflow(RUN_MODES.RUN_ALL),
      runWorkflowFromSelected: () => void runWorkflow(RUN_MODES.RUN_FROM_SELECTED),
      resetLayout,
      loadClosedLoopDemo,
      loadTriDexelExportDemo,
      exportCurrentRunSnapshot,
      exportTriDexelImageForSelectedNode: () => void exportTriDexelImageForSelectedNode(),
      openTriDexelArtifactImport: () => elements.triDexelArtifactImportFile?.click(),
      importTriDexelArtifactFromFile: () => void importTriDexelArtifactFromFile(elements.triDexelArtifactImportFile),
      openRunSnapshotImport: () => elements.snapshotImportFile?.click(),
      importRunSnapshotFromFile: () => void importRunSnapshotFromFile(),
      selectBottomPanel,
      toggleBottomPanel,
      toggleUnityRail,
      loadVirtualMachining: () => void state.virtualMachining.load(),
      runTechnicalPreviewShortcut: () => void runTechnicalPreviewShortcut(),
      reloadVirtualRuntime: () => void reloadVirtualMachiningRuntime(),
      resetVirtualScene: () => void resetVirtualMachiningScene(),
      disposeActiveWorkpiecePreview,
      handleCatalogDrop,
      menuConfigure() {
        hideNodeMenu()
        openNodeDialog()
      },
      menuRun() {
        hideNodeMenu()
        void runWorkflow(RUN_MODES.RUN_FROM_SELECTED)
      },
      menuOpenApp() {
        hideNodeMenu()
        openStandaloneApp()
      },
      menuPreviewCutting() {
        hideNodeMenu()
        void previewSelectedVirtualCutting()
      },
      menuDeleteNode() {
        hideNodeMenu()
        deleteSelectedNode()
      },
      menuDeleteLink() {
        deleteSelectedEdge()
      },
      hideEdgeMenu,
      hideNodeMenu,
      renderEdges,
    },
  })
  bindWorkbenchSplitters()
  bindCanvasViewportResize()
}

function installUnityRuntimeErrorGuard() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  const handleRecoverableUnityError = (event) => {
    const error = event?.reason ?? event?.error ?? event?.message ?? event
    const handled = state.virtualMachining?.handleRuntimeError?.(error)
    if (!handled) return
    abortActiveUnityScenePreparation(error)
    invalidateCurrentVisualizationPreview(error)
    event?.preventDefault?.()
    event?.stopImmediatePropagation?.()
    updatePreviewRuntimeStatus({
      current_session_id: state.workflowState?.active_visualization_session_id ?? null,
      last_runtime_warning: errorMessage(error, 'Unity runtime faulted'),
      safe_to_preview: false,
      status: 'runtime_unstable',
    })
    setStatus(previewRuntimeStatusLabel(currentPreviewRuntimeStatus(), t), 'error')
  }
  window.addEventListener('error', handleRecoverableUnityError, true)
  window.addEventListener('unhandledrejection', handleRecoverableUnityError, true)
}

function isRecoverableUnityPreviewError(error) {
  const message = String(error?.message ?? error ?? '')
  return /null function|function signature mismatch|table index is out of bounds|memory access out of bounds|playerloop internal function has been called recursively|called recursively/i.test(message)
}

function abortActiveUnityScenePreparation(error) {
  const controller = activeUnityScenePreparationAbortController
  if (!controller || controller.signal?.aborted) return false
  controller.abort(error instanceof Error ? error : new Error(String(error ?? 'Unity runtime faulted')))
  return true
}

function invalidateCurrentVisualizationPreview(error) {
  const sessionId = state.pendingGeometryCaptureSessionId ?? state.workflowState.active_visualization_session_id
  if (!sessionId) return null
  const session = findVisualizationSession(state.workflowState, sessionId)
  if (!session?.visualization_session_id) return null
  const runtimeWarning = errorMessage(error, 'Unity runtime faulted')
  state.workflowState = invalidateVisualizationSession(state.workflowState, session.visualization_session_id, {
    runtime_warning: runtimeWarning,
  })
  if (state.pendingGeometryCaptureSessionId === session.visualization_session_id) {
    state.pendingGeometryCaptureSessionId = null
  }
  state.pendingTriDexelExportDownload = false
  state.virtualPreviewInFlight = false
  updatePreviewRuntimeStatus({
    current_session_id: session.visualization_session_id,
    last_runtime_warning: runtimeWarning,
    node_id: session.virtual_node_id,
    node_short_label: shortPreviewNodeLabel(session.virtual_node_id, session.node_display_label),
    requires_rerun_node_id: session.virtual_node_id,
    safe_to_preview: false,
    status: 'runtime_unstable',
  })
  recordRuntimeEvent({
    event_type: 'preview_session_invalidated',
    node_id: session.virtual_node_id,
    node_type: 'virtual',
    payload: {
      geometry_artifact_id: session.geometry_artifact_id ?? session.scene_payload?.geometry_artifact_id ?? null,
      node_display_label: session.node_display_label,
      node_result_version_id: session.node_result_version_id,
      runtime_warning: runtimeWarning,
      state_change_summary: visualizationSessionDiagnostics(session),
      visualization_session_id: session.visualization_session_id,
    },
    summary: `Unity preview session invalidated: ${session.visualization_session_id}`,
  })
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof window.CustomEvent === 'function') {
    window.dispatchEvent(new window.CustomEvent('WorkflowUnityRuntimeInvalidated', {
      detail: {
        runtime_warning: runtimeWarning,
        visualization_session_id: session.visualization_session_id,
      },
    }))
  }
  publishWorkflowRuntimeState()
  renderGraph()
  return session
}
function installWorkflowGeometryArtifactListener() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  const handler = (event) => captureUnityGeometryArtifact(event?.detail ?? {})
  window.addEventListener('UnityMachiningCompleted', handler)
}

function captureUnityGeometryArtifact(detail, { operation = null, sessionId = null } = {}) {
  if (operation && !isMatchingPreviewOperationEvent(detail, operation, 'machining_completed')) return null
  if (!operation && detail?.protocol_version) return null
  if (!detail?.triDexelImageBase64) return null
  const pendingSessionId = sessionId ?? state.pendingGeometryCaptureSessionId
  const eventSessionId = unityEventVisualizationSessionId(detail)
  if (eventSessionId && eventSessionId !== pendingSessionId) return null
  const session = pendingSessionId ? findVisualizationSession(state.workflowState, pendingSessionId) : null
  if (!session?.visualization_session_id || !session.virtual_node_id || session.status === 'invalidated') {
    if (state.pendingTriDexelExportDownload) state.pendingTriDexelExportDownload = false
    if (state.pendingGeometryCaptureSessionId === pendingSessionId) state.pendingGeometryCaptureSessionId = null
    return null
  }
  state.pendingGeometryCaptureSessionId = null
  const alreadyCaptured = (state.workflowState.geometry_artifacts ?? [])
    .find((artifact) => artifact.source_visualization_session_id === session.visualization_session_id)
  if (alreadyCaptured) {
    if (state.pendingTriDexelExportDownload) {
      state.pendingTriDexelExportDownload = false
      downloadTriDexelArtifact(alreadyCaptured)
    }
    return alreadyCaptured
  }

  const sourceNode = state.nodes.find((node) => node.id === session.virtual_node_id)
  const currentThicknessField = createCurrentThicknessFieldFromPredictionPoints(sourceNode?.data?.wallErrorPoints ?? [], {
    source_node_id: session.virtual_node_id,
    source_result_version_id: session.node_result_version_id,
  })
  const artifact = createGeometryArtifactFromUnityResult(session, detail, {
    derived_fields: {
      current_thickness_field: currentThicknessField,
    },
    run_id: state.workflowState.run_id,
  })
  state.workflowState = addGeometryArtifact({
    ...state.workflowState,
    active_geometry_artifact_refs: {
      ...(state.workflowState.active_geometry_artifact_refs ?? {}),
      [session.virtual_node_id]: artifact.artifact_id,
    },
  }, artifact)
  recordRuntimeEvent(createGeometryArtifactEvent('geometry_artifact_created', {
    artifact_id: artifact.artifact_id,
    run_id: state.workflowState.run_id,
    source_node_id: artifact.source_node_id,
    source_result_version_id: artifact.source_result_version_id,
    source_visualization_session_id: artifact.source_visualization_session_id,
  }))
  publishWorkflowRuntimeState()
  renderGraph()
  if (state.pendingTriDexelExportDownload) {
    state.pendingTriDexelExportDownload = false
    downloadTriDexelArtifact(artifact)
  }
  return artifact
}

function unityEventVisualizationSessionId(detail = {}) {
  const sessionId = detail?.visualization_session_id
    ?? detail?.visualizationSessionId
    ?? detail?.session_id
    ?? detail?.sessionId
    ?? null
  return typeof sessionId === 'string' && sessionId ? sessionId : null
}

function t(key) {
  return translations[state.language]?.[key] ?? translations.en[key] ?? key
}

function formatTranslation(key, values = {}) {
  return t(key).replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder)
}

function translate() {
  document.documentElement.lang = state.language === 'zh' ? 'zh-CN' : 'en'
  document.title = t('page.title')
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n)
  })
  document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => {
    element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel))
  })
  document.querySelectorAll('[data-i18n-title]').forEach((element) => {
    element.setAttribute('title', t(element.dataset.i18nTitle))
  })
  renderStatusLanguageControl()
  syncWorkbenchShellDescriptors()
}

function renderStatusLanguageControl() {
  const languageLabel = state.language === 'en' ? 'English' : '中文'
  if (elements.statusLanguageValue) elements.statusLanguageValue.textContent = languageLabel
  document.querySelectorAll('[data-language-option]').forEach((option) => {
    const selected = option.dataset.languageOption === state.language
    option.setAttribute('aria-current', selected ? 'true' : 'false')
  })
}

function syncWorkbenchShellDescriptors() {
  renderWorkbenchStatus()
  for (const command of workbenchCommandDescriptors) {
    const element = elements[command.elementKey]
    if (!element) continue
    element.dataset.workbenchCommand = command.id
    element.dataset.iconName = command.iconName
  }
}

function renderWorkbenchStatus() {
  const status = createWorkbenchStatusDescriptor({
    fact: state.workbenchStatus.fact,
    severity: state.workbenchStatus.severity,
    tone: state.workbenchStatus.tone,
    accessibleLabelPrefix: t('workbench.statusAccessiblePrefix'),
  })
  if (elements.workbenchStatus) {
    elements.workbenchStatus.textContent = status.fact
    elements.workbenchStatus.dataset.severity = status.severity
    elements.workbenchStatus.dataset.tone = status.tone
    elements.workbenchStatus.setAttribute('aria-label', status.accessibleLabel)
  }
}

function selectBottomPanel(panelName) {
  const target = panelName || 'event-log'
  document.querySelectorAll('[data-bottom-tab]').forEach((button) => {
    const isActive = button.dataset.bottomTab === target
    button.classList.toggle('active', isActive)
    button.setAttribute('aria-selected', String(isActive))
    button.tabIndex = isActive ? 0 : -1
  })
  document.querySelectorAll('[data-bottom-panel]').forEach((panel) => {
    const isActive = panel.dataset.bottomPanel === target
    panel.classList.toggle('active', isActive)
    panel.hidden = !isActive
  })
  localStorage.setItem('workflow-bottom-panel-tab', target)
}

function migrateWorkbenchLayoutState() {
  try {
    if (localStorage.getItem(WORKBENCH_LAYOUT_VERSION_STORAGE_KEY) === WORKBENCH_LAYOUT_VERSION) return
    const savedLayout = JSON.parse(localStorage.getItem(WORKBENCH_LAYOUT_STORAGE_KEY) || 'null')
    if (savedLayout && typeof savedLayout === 'object' && Number(savedLayout.rightWidth) === 520) {
      const migratedLayout = {
        ...savedLayout,
        rightWidth: WORKBENCH_LAYOUT_DEFAULTS.rightWidth,
      }
      localStorage.setItem(WORKBENCH_LAYOUT_STORAGE_KEY, JSON.stringify(migratedLayout))
    }
    localStorage.removeItem('workflow-bottom-panel-collapsed')
    localStorage.removeItem('workflow-unity-focus-layout')
    localStorage.setItem(WORKBENCH_LAYOUT_VERSION_STORAGE_KEY, WORKBENCH_LAYOUT_VERSION)
  } catch (error) {
    console.warn('Workbench layout migration failed', error)
  }
}

function restoreBottomPanelState() {
  const savedTab = localStorage.getItem('workflow-bottom-panel-tab') || 'inspector'
  selectBottomPanel(savedTab)
  toggleBottomPanel(localStorage.getItem('workflow-bottom-panel-collapsed') === 'true')
}

function toggleBottomPanel(forceCollapsed) {
  if (!elements.bottomPanel) return
  const shouldCollapse = forceCollapsed ?? !elements.bottomPanel.classList.contains('collapsed')
  elements.bottomPanel.classList.toggle('collapsed', shouldCollapse)
  elements.bottomPanel.closest('.canvas-panel')?.classList.toggle('bottom-panel-collapsed', shouldCollapse)
  elements.toggleBottomPanel?.setAttribute('aria-expanded', String(!shouldCollapse))
  updateCollapseToggleControl(elements.toggleBottomPanel, {
    collapsed: shouldCollapse,
    collapseIcon: 'chevron-down',
    collapseKey: 'bottom.collapsePanel',
    expandIcon: 'chevron-up',
    expandKey: 'bottom.expandPanel',
  })
  localStorage.setItem('workflow-bottom-panel-collapsed', String(shouldCollapse))
  refreshCanvasViewportAfterLayoutChange()
}

function restoreUnityRailState() {
  toggleUnityRail(localStorage.getItem('workflow-unity-rail-collapsed') === 'true')
}

function toggleUnityRail(forceCollapsed) {
  if (!elements.workflowWorkbench || !elements.rightRail) return
  const shouldCollapse = forceCollapsed ?? !elements.workflowWorkbench.classList.contains('unity-rail-collapsed')
  elements.workflowWorkbench.classList.toggle('unity-rail-collapsed', shouldCollapse)
  elements.rightRail.classList.toggle('collapsed', shouldCollapse)
  elements.toggleUnityRail?.setAttribute('aria-expanded', String(!shouldCollapse))
  updateCollapseToggleControl(elements.toggleUnityRail, {
    collapsed: shouldCollapse,
    collapseIcon: 'chevron-right',
    collapseKey: 'unity.rail.collapse',
    expandIcon: 'chevron-left',
    expandKey: 'unity.rail.expand',
  })
  localStorage.setItem('workflow-unity-rail-collapsed', String(shouldCollapse))
  refreshCanvasViewportAfterLayoutChange()
}

function updateCollapseToggleControl(button, { collapsed, collapseKey, expandKey, collapseIcon, expandIcon }) {
  if (!button) return
  const labelKey = collapsed ? expandKey : collapseKey
  const iconName = collapsed ? expandIcon : collapseIcon
  button.dataset.i18nAriaLabel = labelKey
  button.dataset.i18nTitle = labelKey
  button.setAttribute('aria-label', t(labelKey))
  button.setAttribute('title', t(labelKey))
  button.querySelector('use')?.setAttribute('href', `#workbench-icon-${iconName}`)
}

function restoreWorkbenchLayout() {
  applyWorkbenchLayout(readStoredWorkbenchLayout())
  refreshCanvasViewportAfterLayoutChange()
}

function readStoredWorkbenchLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem(WORKBENCH_LAYOUT_STORAGE_KEY) || 'null')
    if (!saved || typeof saved !== 'object') return { ...WORKBENCH_LAYOUT_DEFAULTS }
    return normalizeWorkbenchLayout(saved)
  } catch (error) {
    console.warn('Workbench layout restore failed', error)
    return { ...WORKBENCH_LAYOUT_DEFAULTS }
  }
}

function normalizeWorkbenchLayout(layout) {
  return {
    bottomHeight: clamp(Number(layout?.bottomHeight ?? WORKBENCH_LAYOUT_DEFAULTS.bottomHeight), WORKBENCH_LAYOUT_LIMITS.bottomHeight.min, WORKBENCH_LAYOUT_LIMITS.bottomHeight.max),
    leftWidth: clamp(Number(layout?.leftWidth ?? WORKBENCH_LAYOUT_DEFAULTS.leftWidth), WORKBENCH_LAYOUT_LIMITS.leftWidth.min, WORKBENCH_LAYOUT_LIMITS.leftWidth.max),
    rightWidth: clamp(Number(layout?.rightWidth ?? WORKBENCH_LAYOUT_DEFAULTS.rightWidth), WORKBENCH_LAYOUT_LIMITS.rightWidth.min, WORKBENCH_LAYOUT_LIMITS.rightWidth.max),
  }
}

function currentWorkbenchLayout() {
  const styles = getComputedStyle(document.documentElement)
  return normalizeWorkbenchLayout({
    bottomHeight: parseCssPixelValue(styles.getPropertyValue('--workbench-bottom-height'), WORKBENCH_LAYOUT_DEFAULTS.bottomHeight),
    leftWidth: parseCssPixelValue(styles.getPropertyValue('--workbench-left-width'), WORKBENCH_LAYOUT_DEFAULTS.leftWidth),
    rightWidth: parseCssPixelValue(styles.getPropertyValue('--workbench-right-width'), WORKBENCH_LAYOUT_DEFAULTS.rightWidth),
  })
}

function parseCssPixelValue(value, fallback) {
  const parsed = Number.parseFloat(String(value || '').trim())
  return Number.isFinite(parsed) ? parsed : fallback
}

function applyWorkbenchLayout(layout) {
  const next = normalizeWorkbenchLayout(layout)
  document.documentElement.style.setProperty('--workbench-left-width', String(next.leftWidth) + 'px')
  document.documentElement.style.setProperty('--workbench-right-width', String(next.rightWidth) + 'px')
  document.documentElement.style.setProperty('--workbench-bottom-height', String(next.bottomHeight) + 'px')
  elements.leftCanvasSplitter?.setAttribute('aria-valuenow', String(Math.round(next.leftWidth)))
  elements.canvasRightSplitter?.setAttribute('aria-valuenow', String(Math.round(next.rightWidth)))
  elements.canvasBottomSplitter?.setAttribute('aria-valuenow', String(Math.round(next.bottomHeight)))
  return next
}

function saveWorkbenchLayout(layout) {
  const next = applyWorkbenchLayout(layout)
  try {
    localStorage.setItem(WORKBENCH_LAYOUT_STORAGE_KEY, JSON.stringify(next))
  } catch (error) {
    console.warn('Workbench layout save failed', error)
  }
  return next
}

function resetWorkbenchLayoutPreferences() {
  try {
    localStorage.removeItem(WORKBENCH_LAYOUT_STORAGE_KEY)
  } catch (error) {
    console.warn('Workbench layout reset failed', error)
  }
  saveWorkbenchLayout(WORKBENCH_LAYOUT_DEFAULTS)
  refreshCanvasViewportAfterLayoutChange()
}

function bindWorkbenchSplitters() {
  bindWorkbenchSplitter(elements.leftCanvasSplitter, 'left')
  bindWorkbenchSplitter(elements.canvasRightSplitter, 'right')
  bindWorkbenchSplitter(elements.canvasBottomSplitter, 'bottom')
}

function bindWorkbenchSplitter(handle, target) {
  if (!handle) return
  handle.addEventListener('dblclick', resetWorkbenchLayoutPreferences)
  handle.addEventListener('pointerdown', (event) => startWorkbenchResize(event, target, handle))
  handle.addEventListener('keydown', (event) => resizeWorkbenchSplitterWithKeyboard(event, target))
}

function resizeWorkbenchSplitterWithKeyboard(event, target) {
  const dimensionByTarget = {
    bottom: 'bottomHeight',
    left: 'leftWidth',
    right: 'rightWidth',
  }
  const dimension = dimensionByTarget[target]
  if (!dimension) return

  const directionByTarget = {
    bottom: { ArrowDown: -1, ArrowUp: 1 },
    left: { ArrowLeft: -1, ArrowRight: 1 },
    right: { ArrowLeft: 1, ArrowRight: -1 },
  }
  const direction = directionByTarget[target][event.key]
  const limits = WORKBENCH_LAYOUT_LIMITS[dimension]
  const next = currentWorkbenchLayout()
  if (event.key === 'Home') {
    next[dimension] = limits.min
  } else if (event.key === 'End') {
    next[dimension] = limits.max
  } else if (Number.isInteger(direction)) {
    next[dimension] += direction * (event.shiftKey ? 32 : 16)
  } else {
    return
  }

  event.preventDefault()
  saveWorkbenchLayout(next)
  refreshCanvasViewportAfterLayoutChange()
}

function startWorkbenchResize(event, target, handle) {
  if (!elements.workflowWorkbench) return
  event.preventDefault()
  const isBottom = target === 'bottom'
  handle.classList.add('dragging')
  document.body.classList.add('workbench-resizing')
  document.body.classList.toggle('workbench-resizing-bottom', isBottom)
  handle.setPointerCapture?.(event.pointerId)

  const update = (moveEvent) => {
    const workspaceRect = elements.workflowWorkbench.getBoundingClientRect()
    const canvasRect = elements.graphCanvas?.closest('.canvas-panel')?.getBoundingClientRect() ?? workspaceRect
    const next = currentWorkbenchLayout()

    if (target === 'left') {
      next.leftWidth = clamp(moveEvent.clientX - workspaceRect.left, WORKBENCH_LAYOUT_LIMITS.leftWidth.min, WORKBENCH_LAYOUT_LIMITS.leftWidth.max)
    } else if (target === 'right') {
      next.rightWidth = clamp(workspaceRect.right - moveEvent.clientX, WORKBENCH_LAYOUT_LIMITS.rightWidth.min, WORKBENCH_LAYOUT_LIMITS.rightWidth.max)
    } else if (target === 'bottom') {
      next.bottomHeight = clamp(canvasRect.bottom - moveEvent.clientY, WORKBENCH_LAYOUT_LIMITS.bottomHeight.min, WORKBENCH_LAYOUT_LIMITS.bottomHeight.max)
    }

    saveWorkbenchLayout(next)
    renderEdges()
  }

  const stop = () => {
    handle.classList.remove('dragging')
    document.body.classList.remove('workbench-resizing', 'workbench-resizing-bottom')
    handle.releasePointerCapture?.(event.pointerId)
    document.removeEventListener('pointermove', update)
    document.removeEventListener('pointerup', stop)
    document.removeEventListener('pointercancel', stop)
    refreshCanvasViewportAfterLayoutChange()
  }

  document.addEventListener('pointermove', update)
  document.addEventListener('pointerup', stop)
  document.addEventListener('pointercancel', stop)
}

function bindCanvasViewportResize() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  window.addEventListener('resize', refreshCanvasViewportAfterLayoutChange)
}

function refreshCanvasViewportAfterLayoutChange() {
  if (!elements.graphCanvas || !currentGraphPresentation) return
  renderGraph()
}

function renderCatalog() {
  renderCatalogTemplates(elements.processCatalog, processRegistry.map((process) => ({
    active: process.kind === selectedProcessKind(),
    icon: 'artifacts',
    kind: 'process',
    meta: t(process.catalogMetaKey),
    template: { kind: 'process', processId: process.id },
    title: t(process.catalogNameKey),
  })))
  renderCatalogTemplates(elements.logicCatalog, Object.values(LOGIC_NODE_DEFINITIONS).map((definition) => ({
    icon: 'logic',
    kind: 'logic',
    meta: t(definition.metaKey),
    template: { kind: 'logic', logicKind: definition.kind },
    title: t(definition.nameKey),
  })))
  renderCatalogTemplates(elements.virtualCatalog, [{
    icon: 'virtual',
    kind: 'virtual',
    meta: t('nodes.virtualTemplateMeta'),
    template: { kind: 'virtual' },
    title: t('nodes.virtualTemplate'),
  }])
}

function renderCatalogTemplates(container, templates) {
  if (!container) return
  container.innerHTML = ''
  for (const template of templates) {
    const button = document.createElement('button')
    button.className = template.active ? 'catalog-card active' : 'catalog-card'
    button.type = 'button'
    button.draggable = true
    button.dataset.nodeTemplateKind = template.kind
    button.setAttribute('aria-label', `${template.title} — ${t('nodes.dragTemplateAria')}`)
    button.title = t('nodes.dragTemplateTitle')
    button.innerHTML = `
      <span class="catalog-card-header">
        <span class="catalog-card-icon" aria-hidden="true"><svg class="workbench-icon" viewBox="0 0 24 24"><use href="#workbench-icon-${escapeHtml(template.icon)}"></use></svg></span>
        <strong>${escapeHtml(template.title)}</strong>
      </span>
      <small>${escapeHtml(template.meta)}</small>
    `
    button.addEventListener('dragstart', (event) => {
      const serialized = JSON.stringify(template.template)
      event.dataTransfer?.setData('application/x-workflow-node-template', serialized)
      event.dataTransfer?.setData('text/plain', serialized)
      event.dataTransfer.effectAllowed = 'copy'
    })
    container.appendChild(button)
  }
}

function catalogDropTemplate(event) {
  const transfer = event.dataTransfer
  const serialized = transfer?.getData('application/x-workflow-node-template')
  if (serialized) {
    try {
      const template = JSON.parse(serialized)
      if (!template || typeof template !== 'object') return null
      if (template.kind === 'process' && typeof template.processId === 'string') return template
      if (template.kind === 'logic' && typeof template.logicKind === 'string') return template
      if (template.kind === 'virtual') return { kind: 'virtual' }
    } catch {
      return null
    }
  }

  const legacyProcessId = transfer?.getData('application/x-process-id')
  return legacyProcessId ? { kind: 'process', processId: legacyProcessId } : null
}

function handleCatalogDrop(event) {
  event.preventDefault()
  const template = catalogDropTemplate(event)
  if (!template) return
  const point = canvasPointFromEvent(event)
  if (template.kind === 'process') {
    const process = processRegistry.find((item) => item.id === template.processId)
    if (!process) return
    addProcessGroup(process, point.x - PROCESS_GAP, point.y)
  } else if (template.kind === 'logic') {
    if (!Object.hasOwn(LOGIC_NODE_DEFINITIONS, template.logicKind)) return
    addLogicNode(template.logicKind, point.x, point.y)
  } else if (template.kind === 'virtual') {
    addVirtualMachiningNode(point.x, point.y)
  }
  setStatus(t('status.nodeAdded'), 'done')
}

function graphContentElement() {
  return elements.graphCanvas?.querySelector('#graphContent') ?? null
}

function canvasViewportSize() {
  return {
    height: elements.graphCanvas?.clientHeight ?? 0,
    width: elements.graphCanvas?.clientWidth ?? 0,
  }
}

function canvasViewportSizesEqual(left, right) {
  return left?.height === right?.height && left?.width === right?.width
}

function graphContentDimensions(cards = currentGraphPresentation?.cards ?? [], viewport = canvasViewportSize()) {
  const viewportWidth = viewport.width
  const viewportHeight = viewport.height
  return canvasContentDimensions({
    cards,
    margin: NODE_MARGIN,
    minHeight: NODE_HEIGHT + NODE_MARGIN * 2,
    minWidth: NODE_WIDTH + NODE_MARGIN * 2,
    viewportHeight,
    viewportWidth,
    zoom: currentCanvasZoom(),
  })
}

function graphContentExtent(cards = currentGraphPresentation?.cards ?? [], viewport = canvasViewportSize()) {
  const viewportWidth = viewport.width
  const viewportHeight = viewport.height
  return canvasContentExtent({
    cards,
    margin: NODE_MARGIN,
    minHeight: NODE_HEIGHT + NODE_MARGIN * 2,
    minWidth: NODE_WIDTH + NODE_MARGIN * 2,
    viewportHeight,
    viewportWidth,
    zoom: currentCanvasZoom(),
  })
}

function graphFitContentExtent(cards = currentGraphPresentation?.cards ?? []) {
  return canvasCardBounds({ cards, margin: NODE_MARGIN })
}

function graphContentBounds() {
  const content = graphContentElement()
  const fallback = graphContentExtent()
  const storedOriginX = Number(content?.dataset.contentOriginX)
  const storedOriginY = Number(content?.dataset.contentOriginY)
  return {
    height: content?.clientHeight || fallback.height,
    origin: {
      x: Number.isFinite(storedOriginX) ? storedOriginX : fallback.origin.x,
      y: Number.isFinite(storedOriginY) ? storedOriginY : fallback.origin.y,
    },
    width: content?.clientWidth || fallback.width,
  }
}

function currentCanvasZoom() {
  return clampCanvasZoom(state.canvasViewport?.zoom ?? 1)
}

function restoreCanvasWorldScroll(position, origin = graphContentBounds().origin) {
  if (!elements.graphCanvas) return
  const offsets = canvasViewportScrollOffsets({ position, zoom: currentCanvasZoom(), origin })
  elements.graphCanvas.scrollLeft = offsets.scrollLeft
  elements.graphCanvas.scrollTop = offsets.scrollTop
}

function renderGraphAtCanvasWorldScroll(scrollPosition) {
  pendingCanvasScrollPosition = scrollPosition
  renderGraph()
}

function fitCanvasView() {
  const cards = currentGraphPresentation?.cards ?? []
  const fitContent = graphFitContentExtent(cards)
  const viewport = canvasViewportSize()
  state.canvasViewport.zoom = cards.length
    ? fitCanvasZoom({
      content: fitContent,
      padding: CANVAS_FIT_PADDING,
      viewportHeight: viewport.height,
      viewportWidth: viewport.width,
    })
    : 1
  renderGraphAtCanvasWorldScroll(fitCanvasWorldScrollPosition({
    bounds: fitContent,
    padding: CANVAS_FIT_PADDING,
    zoom: currentCanvasZoom(),
  }))
}

function changeCanvasZoom(direction) {
  const zoom = currentCanvasZoom()
  const previousContent = graphContentBounds()
  const scrollPosition = canvasWorldScrollPosition({
    origin: previousContent.origin,
    scrollLeft: elements.graphCanvas?.scrollLeft,
    scrollTop: elements.graphCanvas?.scrollTop,
    zoom,
  })
  state.canvasViewport.zoom = clampCanvasZoom(zoom + Number(direction || 0) * CANVAS_ZOOM_LIMITS.step)
  renderGraphAtCanvasWorldScroll(scrollPosition)
}

function renderCanvasViewportControls() {
  const zoom = currentCanvasZoom()
  if (elements.canvasZoomLevel) elements.canvasZoomLevel.textContent = `${Math.round(zoom * 100)}%`
  if (elements.canvasZoomOut) elements.canvasZoomOut.disabled = zoom <= CANVAS_ZOOM_LIMITS.min
  if (elements.canvasZoomIn) elements.canvasZoomIn.disabled = zoom >= CANVAS_ZOOM_LIMITS.max
}

function isVmErrorResultsEditorOpen() {
  return state.editorView?.kind === 'vm-error-results' && Boolean(state.editorView?.vmNodeId)
}

function openVmErrorResultAnalysis() {
  const node = canonicalInspectorNode(selectedNode())
  if (!node || node.type !== 'virtual') return
  state.editorView = {
    exportError: null,
    kind: 'vm-error-results',
    showOptionalColumns: false,
    vmNodeId: node.id,
  }
  renderActiveEditor()
}

function returnToCanvas() {
  state.editorView = { kind: 'canvas' }
  renderActiveEditor()
}

function renderActiveEditor() {
  const showingResults = isVmErrorResultsEditorOpen()
  elements.graphCanvas.hidden = showingResults
  elements.vmErrorResultsEditor.hidden = !showingResults
  if (elements.canvasViewportControls) elements.canvasViewportControls.hidden = showingResults
  if (elements.returnToCanvas) elements.returnToCanvas.hidden = !showingResults
  if (elements.editorSurfaceLabel) {
    elements.editorSurfaceLabel.textContent = t(showingResults ? 'results.editorLabel' : 'canvas.label')
  }
  if (showingResults) {
    renderVmErrorResultsEditor()
    return
  }
  renderGraph()
}

function vmErrorResultValue(value, { signed = false } = {}) {
  if (value == null || value === '') return '--'
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return String(value)
  const formatted = formatNumber(numeric)
  return signed && numeric > 0 ? `+${formatted}` : formatted
}

function vmErrorResultsCellHtml(column, row) {
  const value = row?.[column.key]
  const text = column.key === 'pointId'
    ? (value ?? '--')
    : vmErrorResultValue(value, { signed: column.key === 'designSurfaceErrorMm' || column.key === 'executionSurfaceErrorMm' })
  return `<td data-column="${escapeHtml(column.key)}">${escapeHtml(text)}</td>`
}

function vmErrorResultsAvailabilityMessage(view) {
  if (view.availability === 'no-current-result') return t('results.noCurrentResult')
  if (view.availability === 'metadata-only') return t('results.metadataOnly')
  if (view.availability === 'empty') return t('results.emptyPointTable')
  return t('results.defaultOrder')
}

function vmErrorResultsEditorHtml(view, exportError = null) {
  const prediction = view.prediction ?? {}
  const resultVersion = prediction.nodeResultVersionId ?? '--'
  const coordinateSpace = prediction.coordinateSpace ?? '--'
  const canRenderTable = prediction.hasPointTable === true
  const stateMessage = exportError ?? (view.isStale
    ? `${t('results.stale')} ${view.staleReason ? `${t('results.staleReason')}: ${view.staleReason}` : ''}`.trim()
    : vmErrorResultsAvailabilityMessage(view))
  const stateKind = exportError ? 'error' : (view.isStale ? 'stale' : 'info')
  const tableHtml = canRenderTable
    ? `
      <div class="vm-results-editor__table-wrap">
        <table class="vm-results-table">
          <thead><tr>${view.columns.map((column) => `<th scope="col">${escapeHtml(t(column.labelKey))}</th>`).join('')}</tr></thead>
          <tbody>${view.rows.map((row) => `<tr>${view.columns.map((column) => vmErrorResultsCellHtml(column, row)).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>`
    : `<p class="vm-results-editor__empty">${escapeHtml(vmErrorResultsAvailabilityMessage(view))}</p>`
  const moreColumnsLabel = view.optionalColumnsVisible ? t('results.hideMoreColumns') : t('results.showMoreColumns')

  return `
    <div class="vm-results-editor__content">
      <span class="vm-results-editor__eyebrow">${escapeHtml(t('results.eyebrow'))}</span>
      <div class="vm-results-editor__title-row">
        <div>
          <h2>${escapeHtml(t('results.title'))}</h2>
          <p class="vm-results-editor__meta">${escapeHtml(`${view.nodeLabel ?? view.nodeId ?? '--'} · ${resultVersion} · ${coordinateSpace}`)}</p>
        </div>
        <button class="primary-command" type="button" data-vm-results-action="export-csv" ${view.canExport ? '' : 'disabled aria-disabled="true"'}>${escapeHtml(t('actions.exportVmErrorResults'))}</button>
      </div>
      <div class="vm-results-editor__metrics" aria-label="${escapeHtml(t('results.currentPrediction'))}">
        <div class="vm-results-metric"><span>${escapeHtml(t('results.maxAbsDesignSurfaceError'))}</span><strong>${escapeHtml(vmErrorResultValue(view.summary.maxAbsDesignSurfaceErrorMm))} ${escapeHtml(t('unit.mm'))}</strong></div>
        <div class="vm-results-metric"><span>${escapeHtml(t('results.meanAbsDesignSurfaceError'))}</span><strong>${escapeHtml(vmErrorResultValue(view.summary.meanAbsDesignSurfaceErrorMm))} ${escapeHtml(t('unit.mm'))}</strong></div>
        <div class="vm-results-metric"><span>${escapeHtml(t('results.pointCount'))}</span><strong>${escapeHtml(String(view.summary.pointCount ?? 0))}</strong></div>
      </div>
      <p class="vm-results-editor__state" data-state="${stateKind}">${escapeHtml(stateMessage)}</p>
      <div class="vm-results-editor__table-toolbar">
        <h3>${escapeHtml(t('results.table'))}</h3>
        <span>${escapeHtml(resultVersion)}</span>
        <button class="secondary" type="button" data-vm-results-action="toggle-columns" aria-expanded="${String(view.optionalColumnsVisible)}">${escapeHtml(moreColumnsLabel)}</button>
      </div>
      ${tableHtml}
      <p class="vm-results-editor__note">${escapeHtml(t('results.sourceNote'))}</p>
    </div>
  `
}

function renderVmErrorResultsEditor() {
  const vmNode = state.nodes.find((node) => node.id === state.editorView?.vmNodeId)
  if (!vmNode || vmNode.type !== 'virtual') {
    returnToCanvas()
    return
  }
  const analysis = createVmErrorResultAnalysis({
    vmNode,
    workflowState: state.workflowState,
  })
  const view = createVmErrorResultsEditorView({
    analysis,
    showOptionalColumns: state.editorView?.showOptionalColumns === true,
  })
  elements.vmErrorResultsEditor.innerHTML = vmErrorResultsEditorHtml(view, state.editorView?.exportError ?? null)
  elements.vmErrorResultsEditor.querySelectorAll('[data-vm-results-action]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.vmResultsAction === 'toggle-columns') {
        state.editorView = {
          ...state.editorView,
          exportError: null,
          showOptionalColumns: !state.editorView.showOptionalColumns,
        }
        renderVmErrorResultsEditor()
      }
      if (button.dataset.vmResultsAction === 'export-csv') exportVmErrorResultsCsv()
    })
  })
}

function exportVmErrorResultsCsv() {
  const vmNode = state.nodes.find((node) => node.id === state.editorView?.vmNodeId)
  if (!vmNode || vmNode.type !== 'virtual') return
  const analysis = createVmErrorResultAnalysis({ vmNode, workflowState: state.workflowState })
  let url = null
  try {
    const exported = serializeVmErrorResultCsv(analysis)
    const blob = new Blob([exported.csv], { type: 'text/csv;charset=utf-8' })
    url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = exported.filename
    link.click()
  } catch (error) {
    state.editorView = {
      ...state.editorView,
      exportError: `${t('results.exportFailed')} ${errorMessage(error)}`,
    }
    renderVmErrorResultsEditor()
  } finally {
    if (url) URL.revokeObjectURL(url)
  }
}

function renderGraph() {
  if (isVmErrorResultsEditorOpen()) {
    renderActiveEditor()
    return
  }
  const viewport = canvasViewportSize()
  const previousContent = graphContentBounds()
  const scrollPosition = pendingCanvasScrollPosition ?? canvasWorldScrollPosition({
    origin: previousContent.origin,
    scrollLeft: elements.graphCanvas?.scrollLeft,
    scrollTop: elements.graphCanvas?.scrollTop,
    zoom: currentCanvasZoom(),
  })
  pendingCanvasScrollPosition = null
  currentGraphPresentation = createGraphPresentation({
    edges: state.edges,
    nodes: state.nodes,
    selection: { selectedNodeId: state.selectedNodeId },
    statusByNodeId: graphStatusByNodeId(),
  })
  const displayLabels = new Map(currentGraphPresentation.cards.map((card, index) => [card.canonicalNodeId, `#${index + 1}`]))
  const activePreview = activeVisualizationSession()
  const dimensions = graphContentDimensions(currentGraphPresentation.cards, viewport)
  const content = { ...graphContentExtent(currentGraphPresentation.cards, viewport), ...dimensions }
  const zoom = currentCanvasZoom()
  const scaledContent = scaledCanvasContentDimensions({ content, zoom })
  const nodesHtml = currentGraphPresentation.cards
    .map((card) => graphCardHtml(card, displayLabels, activePreview, content.origin))
    .join('')
  const emptyHtml = state.nodes.length
    ? ''
    : `
      <div class="canvas-empty">
        <strong>${escapeHtml(t('canvas.emptyWorkflow'))}</strong>
      </div>
    `

  elements.graphCanvas.innerHTML = `
    <div id="graphScaleSurface" class="graph-scale-surface" style="width:${scaledContent.width}px; height:${scaledContent.height}px">
      <div id="graphContent" class="graph-content" data-content-origin-x="${content.origin.x}" data-content-origin-y="${content.origin.y}" style="--canvas-viewport-logical-size:${100 / zoom}%; width:${content.width}px; height:${content.height}px; transform:scale(${zoom})">
        <svg id="edgeLayer" class="edge-layer" aria-hidden="true">
          <defs>
            <marker id="arrowHead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z"></path>
            </marker>
          </defs>
          <g id="edgePaths"></g>
        </svg>
        ${emptyHtml}
        ${nodesHtml}
      </div>
    </div>
  `

  const settledViewport = canvasViewportSize()
  if (!canvasViewportStabilizing && !canvasViewportSizesEqual(viewport, settledViewport)) {
    pendingCanvasScrollPosition = scrollPosition
    canvasViewportStabilizing = true
    try {
      renderGraph()
    } finally {
      canvasViewportStabilizing = false
    }
    return
  }

  elements.graphCanvas.querySelectorAll('.node').forEach((nodeElement) => {
    const nodeId = nodeElement.dataset.node
    nodeElement.addEventListener('pointerdown', (event) => startNodeDrag(event, nodeId))
    nodeElement.addEventListener('dblclick', (event) => {
      if (event.target.closest('.port, .process-microflow')) return
      selectNode(nodeId)
      openNodeDialog()
    })
    nodeElement.addEventListener('contextmenu', (event) => {
      event.preventDefault()
      selectNode(nodeId)
      showNodeMenu(event.clientX, event.clientY)
    })
    nodeElement.addEventListener('keydown', (event) => handleCanvasCardKeydown(event, nodeId))
  })

  elements.graphCanvas.querySelectorAll('[data-inspector-tab]').forEach((microflow) => {
    microflow.addEventListener('pointerdown', (event) => event.stopPropagation())
    microflow.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      handleProcessMicroflowAction({
        canonicalNodeId: microflow.dataset.canonicalNodeId,
        tab: microflow.dataset.inspectorTab,
        type: 'select-inspector-tab',
      })
    })
  })

  elements.graphCanvas.querySelectorAll('.port').forEach((port) => {
    port.addEventListener('pointerdown', (event) => event.stopPropagation())
    port.addEventListener('click', (event) => {
      event.stopPropagation()
      handlePortClick(port.dataset.node, port.dataset.port)
    })
  })

  restoreCanvasWorldScroll(scrollPosition, content.origin)
  renderEdges()
  renderInspector()
  renderCanvasViewportControls()
  syncApiBaseField()
}

function handleCanvasCardKeydown(event, nodeId) {
  if (event.target !== event.currentTarget) return
  if (event.key === ' ') {
    event.preventDefault()
    selectNode(nodeId)
    focusCanvasCard(nodeId)
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    selectNode(nodeId)
    openNodeDialog()
    return
  }
  if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    selectNode(nodeId)
    showNodeMenu(rect.left + 12, rect.top + 12)
  }
}

function focusCanvasCard(nodeId) {
  const card = Array.from(elements.graphCanvas?.querySelectorAll('.node') ?? [])
    .find((element) => element.dataset.node === nodeId)
  card?.focus()
}

function graphStatusByNodeId() {
  return graphRuntimeStatusByNodeId(state.workflowState)
}

function graphCardHtml(card, displayLabels, activePreview, contentOrigin = {}) {
  const canonicalNode = findNode(card.canonicalNodeId)
  if (!canonicalNode) return ''
  const spec = nodeSpec(canonicalNode)
  const isProcessGroup = card.kind === 'process-group'
  const classes = [
    'node',
    `node-${card.track}`,
    isProcessGroup ? 'node-process-group' : '',
    currentGraphPresentation?.selectedCardId === card.id ? 'active' : '',
    card.memberNodeIds.includes(state.connectingFrom) ? 'connecting' : '',
    activePreview?.virtual_node_id === canonicalNode.id ? 'preview-active' : '',
  ].filter(Boolean).join(' ')
  const displayLabel = displayLabels.get(card.canonicalNodeId) ?? ''
  const cardTitle = card.title ?? spec.name
  const summaryHtml = isProcessGroup ? '' : `<small>${escapeHtml(card.summary)}</small>`
  const status = graphCardStatusDescriptor(card.status)
  const statusHtml = `<span class="node-status" data-status-tone="${status.tone}"><i aria-hidden="true"></i>${escapeHtml(t(status.labelKey))}</span>`
  const microflowHtml = isProcessGroup
    ? `<div class="process-microflow" aria-label="${escapeHtml(t('canvas.microflowAria'))}">${card.microflow.map((step) => `
      <button type="button" data-inspector-tab="${escapeHtml(step.action.tab)}" data-canonical-node-id="${escapeHtml(card.canonicalNodeId)}">${escapeHtml(t(`inspector.tab.${step.action.tab}`))}</button>
    `).join('')}</div>`
    : ''
  const inputPort = isProcessGroup || hasInputPort(canonicalNode)
  const outputPort = isProcessGroup || hasOutputPort(canonicalNode)
  const viewX = card.position.x + Number(contentOrigin.x ?? 0)
  const viewY = card.position.y + Number(contentOrigin.y ?? 0)

  return `
    <article class="${classes}" data-card="${escapeHtml(card.id)}" data-node="${escapeHtml(card.canonicalNodeId)}" tabindex="0" aria-label="${escapeHtml(`${t('canvas.cardAria')}: ${cardTitle}`)}" style="left:${viewX}px; top:${viewY}px">
      ${inputPort ? `<button class="port port-in" type="button" data-node="${escapeHtml(card.ports.input.nodeId)}" data-port="in" aria-label="${escapeHtml(t('edge.to'))}"></button>` : ''}
      ${outputPort ? `<button class="port port-out" type="button" data-node="${escapeHtml(card.ports.output.nodeId)}" data-port="out" aria-label="${escapeHtml(t('edge.from'))}"></button>` : ''}
      <span class="node-heading"><i class="node-kind-icon" aria-hidden="true">${graphCardIcon(card)}</i><b class="node-sequence">${escapeHtml(displayLabel)}</b>${escapeHtml(spec.label)}</span>
      <strong title="${escapeHtml(cardTitle)}">${escapeHtml(cardTitle)}</strong>
      ${summaryHtml}
      ${statusHtml}
      ${microflowHtml}
    </article>
  `
}

function graphCardIcon(card) {
  const icon = card.track === 'logic'
    ? 'logic'
    : card.track === 'virtual'
      ? 'virtual'
      : 'artifacts'
  return `<svg class="workbench-icon" viewBox="0 0 24 24"><use href="#workbench-icon-${icon}"></use></svg>`
}

function nodeSpec(node) {
  if (isLogicNode(node)) {
    const definition = logicNodeDefinition(node.logicKind)
    return {
      label: t('node.logic'),
      name: t(definition.nameKey),
    }
  }

  if (node.type === 'virtual') {
    return {
      label: t('node.virtual'),
      name: t('node.virtualName'),
    }
  }

  const registry = processRegistryByKind(node.processKind)
  if (node.type === 'processInput') {
    if (node.processKind === 'wall-thickness-compensation') {
      return {
        label: t('node.input'),
        name: t('node.wtcInputName'),
      }
    }
    return {
      label: t('node.input'),
      name: t('node.inputName'),
    }
  }

  if (node.type === 'process') {
    const name = node.manifest?.name ?? registry.fallbackName
    if (node.processKind === 'wall-thickness-compensation') {
      return {
        label: t('node.process'),
        name,
      }
    }
    return {
      label: t('node.process'),
      name,
    }
  }

  return {
    label: t('node.output'),
    name: node.processKind === 'wall-thickness-compensation' ? t('node.wtcOutputName') : t('node.outputName'),
  }
}

function renderEdges() {
  const content = graphContentElement()
  const svg = content?.querySelector('#edgeLayer')
  const group = content?.querySelector('#edgePaths')
  if (!content || !svg || !group) return

  svg.setAttribute('width', String(content.clientWidth))
  svg.setAttribute('height', String(content.clientHeight))
  svg.setAttribute('viewBox', `0 0 ${content.clientWidth} ${content.clientHeight}`)

  const projectedEdges = currentGraphPresentation?.edges ?? []
  group.innerHTML = projectedEdges
    .map((edge) => {
      const start = getPortPoint(edge.sourceCardId, edge.sourcePort)
      const end = getPortPoint(edge.targetCardId, edge.targetPort)
      if (!start || !end) return ''
      const handle = Math.max(70, Math.abs(end.x - start.x) * 0.45)
      const d = `M ${start.x} ${start.y} C ${start.x + handle} ${start.y}, ${end.x - handle} ${end.y}, ${end.x} ${end.y}`
      return `<path class="edge-path" data-edge-index="${edge.realEdgeIndex}" d="${d}" marker-end="url(#arrowHead)"></path>`
    })
    .join('')

  group.querySelectorAll('.edge-path').forEach((path) => {
    path.addEventListener('contextmenu', (event) => {
      event.preventDefault()
      event.stopPropagation()
      showEdgeMenu(event.clientX, event.clientY, Number(path.dataset.edgeIndex))
    })
  })
}

function getPortPoint(cardId, port) {
  const node = Array.from(elements.graphCanvas.querySelectorAll('.node'))
    .find((element) => element.dataset.card === cardId)
  if (!node) return null
  return {
    x: node.offsetLeft + (port === 'out' || port === 'output' ? node.offsetWidth : 0),
    y: node.offsetTop + node.offsetHeight / 2,
  }
}

function startNodeDrag(event, nodeId) {
  if (event.button !== 0 || event.target.closest('.port, .process-microflow')) return
  const node = findNode(nodeId)
  if (!node) return
  const card = currentGraphPresentation?.cards.find((candidate) => candidate.id === event.currentTarget?.dataset?.card)
  const dragNodes = (card?.memberNodeIds ?? [nodeId]).map((memberNodeId) => findNode(memberNodeId)).filter(Boolean)
  if (!dragNodes.length) return
  event.preventDefault()
  hideNodeMenu()
  hideEdgeMenu()
  state.selectedNodeId = nodeId

  const nodeElement = event.currentTarget
  const dragCard = card ?? {
    geometry: { height: NODE_HEIGHT, width: NODE_WIDTH },
    position: { x: node.x, y: node.y },
  }
  const startPositions = new Map(dragNodes.map((dragNode) => [dragNode.id, { x: dragNode.x, y: dragNode.y }]))
  const start = {
    pointerX: event.clientX,
    pointerY: event.clientY,
    scrollLeft: elements.graphCanvas.scrollLeft,
    scrollTop: elements.graphCanvas.scrollTop,
  }
  let moved = false

  nodeElement.setPointerCapture?.(event.pointerId)
  nodeElement.classList.add('dragging')
  elements.graphCanvas.querySelectorAll('.node').forEach((element) => {
    element.classList.toggle('active', element.dataset.card === card?.id)
  })
  renderInspector()

  const onMove = (moveEvent) => {
    const requested = canvasWorldDeltaFromViewport({
      clientDx: moveEvent.clientX - start.pointerX + (elements.graphCanvas.scrollLeft - start.scrollLeft),
      clientDy: moveEvent.clientY - start.pointerY + (elements.graphCanvas.scrollTop - start.scrollTop),
      zoom: currentCanvasZoom(),
    })
    const content = graphContentBounds()
    const delta = clampCardDragDelta({
      card: dragCard,
      content,
      margin: NODE_MARGIN,
      requestedDx: requested.dx,
      requestedDy: requested.dy,
    })
    moved = moved || Math.abs(delta.dx) > 2 || Math.abs(delta.dy) > 2
    dragNodes.forEach((dragNode) => {
      const position = startPositions.get(dragNode.id)
      dragNode.x = position.x + delta.dx
      dragNode.y = position.y + delta.dy
    })
    nodeElement.style.left = `${node.x + content.origin.x}px`
    nodeElement.style.top = `${node.y + content.origin.y}px`
    renderEdges()
  }

  const onUp = () => {
    nodeElement.releasePointerCapture?.(event.pointerId)
    nodeElement.classList.remove('dragging')
    nodeElement.removeEventListener('pointermove', onMove)
    nodeElement.removeEventListener('pointerup', onUp)
    nodeElement.removeEventListener('pointercancel', onUp)
    if (!moved) selectNode(nodeId)
  }

  nodeElement.addEventListener('pointermove', onMove)
  nodeElement.addEventListener('pointerup', onUp)
  nodeElement.addEventListener('pointercancel', onUp)
}

function handlePortClick(nodeId, port) {
  selectNode(nodeId, { rerender: false })

  if (port === 'out') {
    state.connectingFrom = nodeId
    setStatus(`${t('edge.from')} ${nodeLabel(nodeId)}: ${t('status.connecting')}`, 'connecting')
    renderGraph()
    return
  }

  if (port === 'in' && state.connectingFrom) {
    const from = state.connectingFrom
    state.connectingFrom = null
    if (from !== nodeId && isValidEdge(from, nodeId)) {
      addEdge(from, nodeId)
      setStatus(t('status.linkCreated'), 'done')
    } else {
      setStatus(t('status.invalidLink'), 'error')
    }
    renderGraph()
  }
}

function isValidEdge(fromId, toId) {
  const from = findNode(fromId)
  const to = findNode(toId)
  if (!from || !to || from.id === to.id) return false
  if (!hasOutputPort(from) || !hasInputPort(to)) return false
  if (pathExists(to.id, from.id)) return false

  if (isLogicNode(from) || isLogicNode(to)) return true

  if (from.groupId && from.groupId === to.groupId) {
    return (from.type === 'processInput' && to.type === 'process') || (from.type === 'process' && to.type === 'processOutput')
  }

  if (to.type === 'process' || to.type === 'processOutput') return false
  return nodeInputTypes(to).includes(nodeOutputType(from))
}

function addEdge(from, to, options = {}) {
  if (state.edges.some((edge) => edge.from === from && edge.to === to)) return
  state.edges = addWorkflowEdge(state.edges, { from, to })
  markWorkflowResultsStale([from, to], 'workflow edge changed')
  const filled = applyConnectionData(from, to)
  if (!options.silent && filled) setStatus(t('status.linkFilled'), 'done')
}

function applyConnectionData(fromId, toId) {
  const from = findNode(fromId)
  const to = findNode(toId)
  const payload = outputPayloadForNode(from)
  if (!from || !to || !payload) return false

  if (to.type === 'processInput' && to.processKind === 'wall-thickness-compensation' && payload.type === 'wall_error') {
    to.data = {
      source: from.id,
      type: 'wall_error',
      wallErrorPoints: clone(payload.points ?? []),
    }
    const process = groupProcess(to.groupId)
    if (process) process.params.error_points = JSON.stringify(to.data.wallErrorPoints, null, 2)
    return true
  }

  if (to.type === 'process' && from.groupId === to.groupId) {
    if (to.processKind === 'wall-thickness-compensation' && payload.type === 'wall_error') {
      to.params.error_points = JSON.stringify(payload.points ?? [], null, 2)
      return true
    }
    return payload.type === processRegistryByKind(to.processKind).inputType
  }

  if (to.type === 'processOutput' && from.groupId === to.groupId) {
    to.data = payload
    to.lastResponse = from.lastResponse ?? null
    return true
  }

  if (to.type === 'virtual') {
    to.data = { ...(to.data ?? {}) }
    if (payload.type === 'compensation_plan') to.data.compensationPlan = payload.plan ?? payload.result
    if (payload.type === 'pose') to.data.pose = payload.result
    if (payload.type === 'process_params') to.params.process = { ...to.params.process, ...(payload.process ?? {}) }
    return true
  }

  return false
}

function propagateFromNode(nodeId, visited = new Set()) {
  if (visited.has(nodeId)) return
  visited.add(nodeId)
  state.edges.filter((edge) => edge.from === nodeId).forEach((edge) => {
    applyConnectionData(edge.from, edge.to)
    propagateFromNode(edge.to, visited)
  })
}

function clearLinks() {
  const previousEdges = clone(state.edges)
  state.edges = []
  state.connectingFrom = null
  state.selectedEdgeIndex = null
  const touchedNodes = [...new Set(previousEdges.flatMap((edge) => [edge.from, edge.to]).filter(Boolean))]
  state.workflowState = markNodeAndDirectDownstreamResultsStale(
    state.workflowState,
    touchedNodes,
    previousEdges,
    'workflow edges cleared',
  )
  publishWorkflowRuntimeState()
  renderGraph()
  setStatus(t('status.ready'), 'ready')
}

function deleteSelectedEdge() {
  if (!Number.isInteger(state.selectedEdgeIndex)) return
  const edge = state.edges[state.selectedEdgeIndex]
  if (!edge) {
    hideEdgeMenu()
    return
  }

  state.edges = state.edges.filter((_edge, index) => index !== state.selectedEdgeIndex)
  state.connectingFrom = null
  state.workflowState = markNodeAndDirectDownstreamResultsStale(
    state.workflowState,
    [edge.from, edge.to].filter(Boolean),
    [edge],
    'workflow edge deleted',
  )
  publishWorkflowRuntimeState()
  hideEdgeMenu()
  renderGraph()
  setStatus(t('status.linkDeleted'), 'done')
}

function resetLayout() {
  arrangeCanvasNodes()
  renderGraph()
}

function canvasLayoutWidth() {
  const canvasRect = elements.graphCanvas?.getBoundingClientRect?.()
  const measuredWidth = canvasRect?.width
  const fallbackWidth = typeof window === 'undefined' ? 1440 : window.innerWidth
  const stableWidth = Number.isFinite(measuredWidth) && measuredWidth > 0
    ? measuredWidth
    : (elements.graphCanvas?.offsetWidth ?? fallbackWidth)
  return Math.max(960, stableWidth)
}

function arrangeCanvasNodes() {
  const canvasWidth = canvasLayoutWidth()
  state.nodes = arrangeWorkflowNodes(state.nodes, {
    canvasWidth,
    edges: state.edges,
    originX: 40,
    originY: 44,
    nodeWidth: NODE_WIDTH,
    processGap: 240,
    rowGap: 136,
    unitGap: 220,
  })
  if (elements.graphCanvas) {
    elements.graphCanvas.scrollLeft = 0
    elements.graphCanvas.scrollTop = 0
  }
}

function deleteSelectedNode() {
  const selected = selectedNode()
  if (!selected) return
  const removeIds = selected.groupId
    ? state.nodes.filter((node) => node.groupId === selected.groupId).map((node) => node.id)
    : [selected.id]
  const removedSessionIds = new Set((state.workflowState.visualization_sessions ?? [])
    .filter((session) => removeIds.includes(session.virtual_node_id))
    .map((session) => session.visualization_session_id))
  const activePreviewSessionId = state.pendingGeometryCaptureSessionId
    ?? state.workflowState.active_visualization_session_id
    ?? null
  const removedActivePreview = state.virtualPreviewInFlight && removedSessionIds.has(activePreviewSessionId)
  if (removedActivePreview) {
    const reason = 'Preview owner was removed from the Canvas.'
    invalidateCurrentVisualizationPreview(new Error(reason))
    state.virtualMachining?.quarantineRuntime?.(reason)
  }
  state.workflowState = retireVisualizationSessionsForDeletedNodes(state.workflowState, removeIds)
  const removedPreviewOwnership = removedSessionIds.has(state.pendingGeometryCaptureSessionId)
    || removedSessionIds.has(state.preparedVirtualSceneSessionId)
    || removedSessionIds.has(state.previewRuntimeStatus?.current_session_id)
    || removedSessionIds.has(state.previewRuntimeStatus?.visualization_session_id)
    || removeIds.includes(state.previewRuntimeStatus?.node_id)
  if (removedPreviewOwnership) {
    state.pendingGeometryCaptureSessionId = null
    state.pendingTriDexelExportDownload = false
    state.preparedVirtualSceneSessionId = null
    state.technicalPreviewShortcut = null
    state.virtualPreviewInFlight = false
    updatePreviewRuntimeStatus({
      block_reason: removedActivePreview ? 'preview_owner_removed' : null,
      current_session_id: null,
      last_runtime_warning: removedActivePreview ? 'Preview owner was removed from the Canvas.' : null,
      node_id: null,
      node_short_label: null,
      requires_rerun_node_id: null,
      safe_to_preview: !removedActivePreview,
      status: removedActivePreview ? 'runtime_unstable' : 'preview_requestable',
      visualization_session_id: null,
    })
  }
  if (removeIds.includes(state.editorView?.vmNodeId)) {
    state.editorView = { kind: 'canvas' }
  }
  state.nodes = state.nodes.filter((node) => !removeIds.includes(node.id))
  state.edges = state.edges.filter((edge) => !removeIds.includes(edge.from) && !removeIds.includes(edge.to))
  state.selectedNodeId = state.nodes[0]?.id ?? null
  renderActiveEditor()
  setStatus(t('status.nodeDeleted'), 'done')
}

function selectNode(nodeId, options = { rerender: true }) {
  const selected = findNode(nodeId)
  state.selectedNodeId = selected?.groupId
    ? groupProcess(selected.groupId)?.id ?? selected.id
    : selected?.id ?? state.nodes[0]?.id ?? null
  if (options.rerender !== false) renderGraph()
  else {
    renderInspector()
    syncApiBaseField()
  }
  renderSelectedVirtualPreviewRuntimeStatus()
}

function renderInspector() {
  const node = canonicalInspectorNode(selectedNode())
  if (!node) {
    elements.inspectorTitle.textContent = t('inspector.label')
    elements.inspectorContent.innerHTML = `<p class="muted">${escapeHtml(t('result.empty'))}</p>`
    renderVirtualDockContext(null)
    return
  }

  const presentation = createInspectorPresentation({
    activeInspectorTab: state.activeInspectorTab,
    canonicalNode: node,
    workflowState: {
      ...state.workflowState,
      workflowNodes: state.nodes,
    },
  })
  state.activeInspectorTab = presentation.activeTab
  elements.inspectorTitle.textContent = nodeLabel(node.id)
  elements.inspectorContent.innerHTML = `
    ${inspectorTabsHtml(presentation)}
    ${inspectorPresentationContentHtml(presentation, node)}
  `
  elements.inspectorContent.querySelectorAll('[data-inspector-tab]').forEach((tab) => {
    tab.addEventListener('click', () => handleInspectorTabSelection(tab.dataset.inspectorTab))
    tab.addEventListener('keydown', (event) => {
      const nextTabId = nextInspectorTabId(presentation.tabs, tab.dataset.inspectorTab, event.key)
      if (!nextTabId) return
      event.preventDefault()
      handleInspectorTabSelection(nextTabId)
      focusInspectorTab(nextTabId)
    })
  })
  elements.inspectorContent.querySelectorAll('[data-inspector-action="open-result-analysis"]').forEach((action) => {
    action.addEventListener('click', () => openVmErrorResultAnalysis())
  })
  renderVirtualDockContext(node)
}

function canonicalInspectorNode(node) {
  if (!node?.groupId) return node
  return groupProcess(node.groupId) ?? node
}

function inspectorTabsHtml(presentation) {
  if (!presentation.tabs.length) return ''
  return `
    <div class="inspector-tabs" role="tablist" aria-label="${escapeHtml(t('inspector.label'))}">
      ${presentation.tabs.map((tab) => {
        const tabId = inspectorTabDomId(presentation.target?.id, tab.id)
        const panelId = inspectorPanelDomId(presentation.target?.id, tab.id)
        return `
          <button class="secondary ${presentation.activeTab === tab.id ? 'active' : ''}" type="button" role="tab" id="${tabId}" aria-controls="${panelId}" aria-selected="${String(presentation.activeTab === tab.id)}" tabindex="${presentation.activeTab === tab.id ? '0' : '-1'}" data-inspector-tab="${escapeHtml(tab.id)}">${escapeHtml(t(tab.labelKey))}</button>
        `
      }).join('')}
    </div>
  `
}

function inspectorPresentationContentHtml(presentation, node) {
  const section = presentation.sections.find((candidate) => candidate.id === presentation.activeTab)
  const tabId = inspectorTabDomId(presentation.target?.id, presentation.activeTab)
  const panelId = inspectorPanelDomId(presentation.target?.id, presentation.activeTab)
  let content = ''
  if (!section) content = `<p class="muted">${escapeHtml(t('result.empty'))}</p>`
  if (presentation.target.kind === 'process') {
    if (presentation.activeTab === 'input') content = inputInspectorHtml(groupInput(node.groupId) ?? node)
    if (presentation.activeTab === 'process') content = processInspectorHtml(node)
    if (presentation.activeTab === 'output') content = outputInspectorHtml(groupOutput(node.groupId) ?? node)
  }
  if (presentation.target.kind === 'virtual' && presentation.activeTab === 'prediction-result') {
    const resultAction = presentation.actions.find((action) => action.type === 'open-result-analysis')
    content = `${inspectorPresentationSectionHtml(section)}
      <section class="inspector-section">
        <p class="muted">${escapeHtml(t('inspector.value.readOnlyCurrentVmResultAnalysis'))}</p>
        <button class="secondary" type="button" data-inspector-action="open-result-analysis" data-node-id="${escapeHtml(node.id)}" data-availability="${escapeHtml(resultAction?.availability ?? 'openable')}">${escapeHtml(t('results.editorLabel'))}</button>
      </section>`
  }
  if (!content && section) content = inspectorPresentationSectionHtml(section)
  return `<div class="inspector-tab-panel" id="${panelId}" role="tabpanel" aria-labelledby="${tabId}" tabindex="0">${content}</div>`
}

function inspectorDomIdPart(value) {
  return String(value ?? 'none').replace(/[^a-zA-Z0-9_-]/g, '-')
}

function inspectorTabDomId(nodeId, tabId) {
  return `inspector-tab-${inspectorDomIdPart(nodeId)}-${inspectorDomIdPart(tabId)}`
}

function inspectorPanelDomId(nodeId, tabId) {
  return `inspector-panel-${inspectorDomIdPart(nodeId)}-${inspectorDomIdPart(tabId)}`
}

function inspectorPresentationSectionHtml(section) {
  const rows = section.items
    .map((entry) => `<dt>${escapeHtml(t(`inspector.field.${entry.key}`))}</dt><dd>${escapeHtml(inspectorPresentationValueText(entry))}</dd>`)
    .join('')
  return `
    <section class="inspector-section inspector-presentation-section">
      <h2>${escapeHtml(t(section.titleKey))}</h2>
      <dl class="kv-list">${rows}</dl>
      ${inspectorCommandHintHtml()}
    </section>
  `
}

function inspectorPresentationValueText(entry) {
  const translationKeyByValue = {
    'logic-io-retained': 'inspector.value.logicIoRetained',
    'read-only-current-vm-result-analysis': 'inspector.value.readOnlyCurrentVmResultAnalysis',
    'session-evidence-unconfirmed': 'inspector.value.sessionEvidenceUnconfirmed',
    'session-evidence-completed': 'inspector.value.sessionEvidenceCompleted',
    'session-evidence-invalidated': 'inspector.value.sessionEvidenceInvalidated',
    'session-evidence-failed': 'inspector.value.sessionEvidenceFailed',
    'session-evidence-recorded': 'inspector.value.sessionEvidenceRecorded',
  }
  return translationKeyByValue[entry.value] ? t(translationKeyByValue[entry.value]) : entry.value
}

function handleInspectorTabSelection(tabId) {
  const node = canonicalInspectorNode(selectedNode())
  if (!node) return
  const presentation = createInspectorPresentation({
    activeInspectorTab: tabId,
    canonicalNode: node,
    workflowState: {
      ...state.workflowState,
      workflowNodes: state.nodes,
    },
  })
  state.activeInspectorTab = presentation.activeTab
  renderInspector()
}

function focusInspectorTab(tabId) {
  const tab = Array.from(elements.inspectorContent?.querySelectorAll('[role="tab"]') ?? [])
    .find((candidate) => candidate.dataset.inspectorTab === tabId)
  tab?.focus()
}

function handleProcessMicroflowAction(action) {
  if (action?.type !== 'select-inspector-tab') return
  const selected = canonicalInspectorNode(selectedNode())
  if (!selected || action.canonicalNodeId !== selected.id) return
  const card = currentGraphPresentation?.cards.find((candidate) => candidate.canonicalNodeId === selected.id)
  if (selected.type !== 'process' || card?.kind !== 'process-group') return
  handleInspectorTabSelection(action.tab)
}

function renderVirtualDockContext(node = selectedNode()) {
  const refs = [
    elements.virtualDockArtifact,
    elements.virtualDockContextSummary,
    elements.virtualDockInputArtifact,
    elements.virtualDockResult,
    elements.virtualDockSession,
    elements.virtualOperatorStepList,
    elements.technicalPreviewShortcutStatus,
  ]
  if (refs.every((element) => !element)) return

  const view = createUnityOperatorView({
    edges: state.edges,
    nodes: state.nodes,
    pendingGeometryCaptureSessionId: state.pendingGeometryCaptureSessionId,
    preparedVirtualSceneSessionId: state.preparedVirtualSceneSessionId,
    previewRuntimeStatus: currentPreviewRuntimeStatus(),
    selectedNode: node,
    technicalPreviewShortcut: state.technicalPreviewShortcut,
    virtualPreviewInFlight: state.virtualPreviewInFlight,
    workflowState: state.workflowState,
  })

  setElementText(elements.virtualOperatorStepsSummary, t('virtual.operatorEvidence'))
  renderVirtualOperatorSteps(view)
  renderTechnicalPreviewShortcutStatus(view.shortcut)

  if (!view.available) {
    setElementText(elements.virtualDockContextSummary, t('virtual.hud.contextSummaryIdle'))
    setElementText(elements.virtualDockSession, '--')
    setElementText(elements.virtualDockResult, '--')
    setElementText(elements.virtualDockInputArtifact, '--')
    setElementText(elements.virtualDockArtifact, '--')
    return
  }

  const { hud, selectedVm } = view

  setElementText(elements.virtualDockContextSummary, selectedVm.label)
  setElementText(elements.virtualDockSession, `${operatorFact(hud.session.id)} · ${t(`virtual.evidence.${hud.session.evidence}`)}`)
  setElementText(elements.virtualDockResult, operatorFact(hud.result.versionId))
  setElementText(elements.virtualDockInputArtifact, `${operatorFact(hud.inputArtifact.id)} · ${t(`virtual.evidence.${hud.inputArtifact.state}`)}`)
  setElementText(elements.virtualDockArtifact, `${operatorFact(hud.outputArtifact.id)} · ${t(`virtual.evidence.${hud.outputArtifact.state}`)}`)
}

function operatorFact(value) {
  if (value == null || value === '') return t('virtual.hud.notAvailable')
  return String(value)
}

function unityOperatorStepDetail(item) {
  const evidence = item?.evidence ?? {}
  if (item?.id === 'process-solution') return evidence.resultVersionId ?? null
  if (item?.id === 'input-entity') return evidence.artifactId ?? evidence.upstreamNodeId ?? null
  if (item?.id === 'scene-input') return evidence.ownerNodeId ?? evidence.sessionId ?? null
  if (item?.id === 'machining' || item?.id === 'tridexel-archive') return evidence.artifactId ?? evidence.sessionId ?? null
  return null
}

function renderVirtualOperatorSteps(view) {
  if (!elements.virtualOperatorStepList) return
  if (!view.available) {
    elements.virtualOperatorStepList.innerHTML = `<li class="virtual-operator-step virtual-operator-step-empty"><span class="virtual-operator-step-title">${escapeHtml(t('virtual.operator.selectVm'))}</span></li>`
    return
  }
  elements.virtualOperatorStepList.innerHTML = view.steps.map((item, index) => {
    const detail = unityOperatorStepDetail(item)
    return `
      <li class="virtual-operator-step" data-state="${escapeHtml(item.state)}">
        <span class="virtual-operator-step-index">${index + 1}</span>
        <span class="virtual-operator-step-title">${escapeHtml(t(`virtual.step.${item.id}`))}</span>
        <span class="virtual-operator-step-state">${escapeHtml(t(`virtual.evidence.${item.state}`))}</span>
        ${detail ? `<small class="virtual-operator-step-detail" title="${escapeHtml(detail)}">${escapeHtml(detail)}</small>` : ''}
      </li>
    `
  }).join('')
}

function renderTechnicalPreviewShortcutStatus(shortcut) {
  if (!elements.technicalPreviewShortcutStatus) return
  if (!shortcut?.appliesToSelectedVm) {
    setElementText(elements.technicalPreviewShortcutStatus, t('virtual.technicalPreviewIdle'))
    return
  }
  const stage = shortcut.stage ? t(`virtual.technicalPreviewStage.${shortcut.stage}`) : null
  const evidenceKey = shortcut.evidence ? `virtual.technicalPreviewEvidence.${shortcut.evidence}` : null
  const evidence = evidenceKey && t(evidenceKey) !== evidenceKey
    ? t(evidenceKey)
    : (shortcut.evidence ? t(`virtual.evidence.${shortcut.evidence}`) : null)
  const reasonKey = shortcut.reason ? `virtual.technicalPreviewReason.${shortcut.reason}` : null
  const reason = reasonKey && t(reasonKey) !== reasonKey ? t(reasonKey) : shortcut.reason
  setElementText(elements.technicalPreviewShortcutStatus, [stage, evidence, reason].filter(Boolean).join(' · '))
}

function setElementText(element, value) {
  if (element) element.textContent = value
}


function inspectorCommandHintHtml() {
  return `<p class="muted inspector-command-hint">${escapeHtml(t('inspector.commandHint'))}</p>`
}

function logicInspectorHtml(node) {
  const definition = logicNodeDefinition(node.logicKind)
  const rows = Object.entries(node.params ?? {})
    .map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd>`)
    .join('')
  return `
    <section class="inspector-section">
      <h2>${escapeHtml(t(definition.nameKey))}</h2>
      <p class="muted">${escapeHtml(t('status.logicExecutionBlocked'))}</p>
      <dl class="kv-list">${rows}</dl>
      ${inspectorCommandHintHtml()}
    </section>
  `
}

function virtualInspectorHtml(node) {
  const points = node.data?.wallErrorPoints ?? []
  const wallErrorReady = points.some((point) => Number.isFinite(Number(point.error)))
  const runtimeView = virtualNodeRuntimeParameterView(node, state.workflowState)
  const sourcePatchIds = runtimeView?.source_patch_ids ?? []
  const previewSession = latestVisualizationSessionForNode(state.workflowState, node.id)
  const activePreview = state.workflowState?.active_visualization_session_id === previewSession?.visualization_session_id
  const thicknessSemantics = node.data?.thicknessSemantics ?? {}
  const designSurfaceThickness = node.params.process?.design_surface_thickness
    ?? node.params.design_surface_thickness
    ?? thicknessSemantics.design_surface_thickness
  const executionSurfaceThickness = thicknessSemantics.execution_surface_thickness
  const geometryResolution = resolveGeometryArtifactForVirtualNode(state.workflowState, node)
  const outputArtifactId = state.workflowState.active_geometry_artifact_refs?.[node.id] ?? null
  return `
    <section class="inspector-section">
      <h2>${escapeHtml(t('node.virtualName'))}</h2>
      <dl class="kv-list">
        <dt>${escapeHtml(t('virtual.inspector.workflowLabel'))}</dt><dd>${escapeHtml(workflowNodeDisplayLabel(node))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.nodeId'))}</dt><dd>${escapeHtml(node.id)}</dd>
        <dt>${escapeHtml(t('param.modelVersion'))}</dt><dd>${escapeHtml(node.params.model_version)}</dd>
        <dt>${escapeHtml(t('param.material'))}</dt><dd>${escapeHtml(node.params.material.name)}</dd>
        <dt>${escapeHtml(t('virtual.inspector.geometrySource'))}</dt><dd>${escapeHtml(virtualGeometrySourceText(node, geometryResolution))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.geometryArtifact'))}</dt><dd>${escapeHtml(outputArtifactId ?? geometryResolution.artifact?.artifact_id ?? t('virtual.value.notAvailable'))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.designSurfaceThickness'))}</dt><dd>${escapeHtml(formatParameterValue(designSurfaceThickness, t('virtual.value.notConfigured')))} ${escapeHtml(t('unit.mm'))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.executionSurfaceThickness'))}</dt><dd>${escapeHtml(formatParameterValue(executionSurfaceThickness, t('virtual.value.notRunYet')))}${executionSurfaceThickness == null ? '' : ` ${escapeHtml(t('unit.mm'))}`}</dd>
        <dt>${escapeHtml(t('virtual.inspector.currentThicknessField'))}</dt><dd>${escapeHtml(fieldSummaryText(thicknessSemantics.current_thickness_field, 'current_thickness'))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.executionRadialDepthField'))}</dt><dd>${escapeHtml(fieldSummaryText(thicknessSemantics.execution_radial_depth_field, 'execution_radial_depth'))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.runtimeBase'))}</dt><dd>${escapeHtml(runtimeView?.base_version_id ?? t('virtual.value.notRunYet'))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.sourcePatches'))}</dt><dd>${escapeHtml(sourcePatchIds.length ? sourcePatchIds.join(', ') : t('virtual.value.none'))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.previewSession'))}</dt><dd>${escapeHtml(previewSession ? `${previewSession.visualization_session_id} (${activePreview ? t('virtual.value.active') : previewSession.status})` : t('virtual.value.notReady'))}</dd>
        <dt>${escapeHtml(t('virtual.inspector.previewSource'))}</dt><dd>${escapeHtml(previewSession ? visualizationSessionDiagnostics(previewSession) : t('virtual.value.notReady'))}</dd>
        <dt>${escapeHtml(t('files.stiffness'))}</dt><dd>${escapeHtml(node.params.stiffness_file_name || t('files.unselected'))}</dd>
        <dt>${escapeHtml(t('field.points'))}</dt><dd>${escapeHtml(points.length)}</dd>
      </dl>
      ${inspectorCommandHintHtml()}
      ${wallErrorReady ? '' : `<p class="muted">${escapeHtml(t('param.previewCutting'))}</p>`}
    </section>
  `
}

function virtualGeometrySourceText(node, resolution) {
  const source = node.params?.workpiece_source ?? {}
  if (source.mode === 'file') {
    const fileName = source.file_name ?? source.geometry_artifact_id ?? t('virtual.value.notSelected')
    if (resolution?.ok && resolution.artifact) {
      return formatTranslation('virtual.geometry.fileArtifact', {
        artifactId: resolution.artifact.artifact_id,
        fileName,
      })
    }
    return formatTranslation('virtual.geometry.fileUnavailable', {
      fileName,
      reason: resolution?.error_code ?? t('virtual.value.notResolved'),
    })
  }
  if ((source.mode ?? 'parametric') === 'upstream_node') {
    const nodeId = source.upstream_virtual_node_id ?? t('virtual.value.notSelected')
    if (resolution?.ok && resolution.artifact) {
      return formatTranslation('virtual.geometry.upstreamArtifact', {
        artifactId: resolution.artifact.artifact_id,
        nodeId,
      })
    }
    return formatTranslation('virtual.geometry.upstreamUnavailable', {
      nodeId,
      reason: resolution?.error_code ?? t('virtual.value.notResolved'),
    })
  }
  return t('virtual.geometry.parametric')
}

function geometryArtifactOptionsHtml(selectedArtifactId = '') {
  const artifacts = state.workflowState.geometry_artifacts ?? []
  const options = artifacts
    .filter((artifact) => artifact.artifact_type === 'tridexel_image')
    .map((artifact) => {
      const label = [
        artifact.artifact_id,
        artifact.source_node_label || artifact.source_node_id,
        artifact.stale ? t('virtual.artifact.stale') : t('virtual.artifact.fresh'),
      ].filter(Boolean).join(' / ')
      return `<option value="${escapeHtml(artifact.artifact_id)}" ${selectedArtifactId === artifact.artifact_id ? 'selected' : ''}>${escapeHtml(label)}</option>`
    })
    .join('')
  return `<option value="">${escapeHtml(t('files.unselected'))}</option>${options}`
}

function upstreamVirtualNodeOptionsHtml(currentNodeId, selectedNodeId = '') {
  const options = state.nodes
    .filter((candidate) => candidate.type === 'virtual' && candidate.id !== currentNodeId)
    .map((candidate) => {
      const label = `${workflowNodeDisplayLabel(candidate)} (${candidate.id})`
      return `<option value="${escapeHtml(candidate.id)}" ${selectedNodeId === candidate.id ? 'selected' : ''}>${escapeHtml(label)}</option>`
    })
    .join('')
  return `<option value="">${escapeHtml(t('files.unselected'))}</option>${options}`
}

function fieldSummaryText(field, valueKey) {
  const values = numericValuesFromField(field, valueKey)
  if (!values.length) return t('virtual.value.notAvailable')
  const min = Math.min(...values)
  const max = Math.max(...values)
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  return formatTranslation('virtual.inspector.fieldSummary', {
    count: values.length,
    max: formatNumber(max),
    mean: formatNumber(mean),
    min: formatNumber(min),
  })
}

function numericValuesFromField(field, valueKey) {
  if (!field) return []
  if (Array.isArray(field)) {
    return field.flatMap((item) => numericValuesFromField(item, valueKey))
  }
  if (typeof field === 'object') {
    if (Array.isArray(field.values)) return numericValuesFromField(field.values, valueKey)
    if (valueKey && Number.isFinite(Number(field[valueKey]))) return [Number(field[valueKey])]
    return Object.values(field).flatMap((item) => numericValuesFromField(item, valueKey))
  }
  const numericValue = Number(field)
  return Number.isFinite(numericValue) ? [numericValue] : []
}

function inputInspectorHtml(node) {
  if (node.processKind === 'wall-thickness-compensation') {
    const points = wallErrorPointsForInput(node)
    return `
      <section class="inspector-section">
        <h2>${escapeHtml(t('node.wtcInputName'))}</h2>
        <dl class="kv-list">
          <dt>${escapeHtml(t('field.points'))}</dt><dd>${escapeHtml(points.length)}</dd>
          <dt>${escapeHtml(t('param.errorPoints'))}</dt><dd>${escapeHtml(pointsPreviewText(points))}</dd>
          <dt>${escapeHtml(t('field.bbox'))}</dt><dd>${escapeHtml(formatBounds(boundsFromErrorPoints(points)))}</dd>
        </dl>
        ${inspectorCommandHintHtml()}
      </section>
    `
  }

  return `
    <section class="inspector-section">
      <h2>${escapeHtml(t('result.sourceTarget'))}</h2>
      ${fileBlockHtml('source', node.files?.source, node.geometry?.source)}
      ${fileBlockHtml('target', node.files?.target, node.geometry?.target)}
      <dl class="kv-list">
        <dt>${escapeHtml(t('param.visualPts'))}</dt><dd>${escapeHtml(groupProcess(node.groupId)?.params.visual_sample_size ?? '20000')}</dd>
      </dl>
      ${inspectorCommandHintHtml()}
    </section>
  `
}

function processInspectorHtml(node) {
  if (node.processKind === 'wall-thickness-compensation') {
    return `
      <section class="inspector-section">
        <h2>${escapeHtml(node.manifest?.name ?? processRegistryByKind(node.processKind).fallbackName)}</h2>
        <dl class="kv-list">
          <dt>${escapeHtml(t('param.compMethod'))}</dt><dd>${escapeHtml(node.params.method)}</dd>
          <dt>${escapeHtml(t('param.radialDepth'))}</dt><dd>${escapeHtml(node.params.radial_depth)} mm</dd>
          <dt>${escapeHtml(t('param.modelVersion'))}</dt><dd>${escapeHtml(node.params.model_version)}</dd>
          <dt>reference_average_stiffness</dt><dd>${escapeHtml(formatParameterValue(node.params.reference_average_stiffness))}</dd>
          <dt>milling_average_stiffness</dt><dd>${escapeHtml(formatParameterValue(node.params.milling_average_stiffness))}</dd>
        </dl>
        <div class="button-row">
          ${inspectorCommandHintHtml()}
        </div>
      </section>
    `
  }

  return `
    <section class="inspector-section">
      <h2>${escapeHtml(node.manifest?.name ?? processRegistryByKind(node.processKind).fallbackName)}</h2>
      <dl class="kv-list">
        <dt>u</dt><dd>${escapeHtml(node.params.u)}</dd>
        <dt>alpha</dt><dd>${escapeHtml(node.params.alpha)}</dd>
        <dt>${escapeHtml(t('param.lowerTol'))}</dt><dd>${escapeHtml(node.params.lower_tol)}</dd>
        <dt>${escapeHtml(t('param.upperTol'))}</dt><dd>${escapeHtml(node.params.upper_tol)}</dd>
        <dt>max_outer</dt><dd>${escapeHtml(node.params.max_outer)}</dd>
        <dt>max_inner</dt><dd>${escapeHtml(node.params.max_inner)}</dd>
        <dt>${escapeHtml(t('param.sampleRatio'))}</dt><dd>${escapeHtml(sampleRatioLabel(node.params.sample_ratio))}</dd>
        <dt>registration_sample_size</dt><dd>${escapeHtml(registrationSampleSize(node))}</dd>
      </dl>
      <div class="button-row">
        ${inspectorCommandHintHtml()}
      </div>
    </section>
  `
}

function outputInspectorHtml(node) {
  if (!node.lastResponse && !node.data) {
    return `
      <section class="inspector-section">
        <h2>${escapeHtml(t('result.empty'))}</h2>
        ${inspectorCommandHintHtml()}
      </section>
    `
  }

  if (node.processKind === 'wall-thickness-compensation') return wallCompensationOutputInspectorHtml(node)

  const result = node.lastResponse?.result ?? node.data?.result ?? {}
  const pose = result.pose ?? poseFromTransform(result.transform)
  return `
    <section class="inspector-section">
      <h2>${escapeHtml(t('result.pose'))}</h2>
      ${poseSummaryHtml(pose)}
    </section>
    <section class="inspector-section">
      <h2>${escapeHtml(t('result.matrix'))}</h2>
      ${matrixHtml(result.transform)}
    </section>
    <section class="inspector-section">
      <h2>${escapeHtml(t('result.raw'))}</h2>
      <pre class="raw-output">${escapeHtml(JSON.stringify(node.lastResponse ?? node.data, null, 2))}</pre>
    </section>
  `
}

function wallCompensationOutputInspectorHtml(node) {
  const result = node.lastResponse?.result ?? node.data?.result ?? {}
  const plan = result.compensation_plan ?? node.data?.plan ?? {}
  return `
    <section class="inspector-section">
      <h2>${escapeHtml(t('node.wtcOutputName'))}</h2>
      <div class="metric-grid">
        <div class="metric"><span>delta</span><strong>${escapeHtml(formatNumber(result.suggestion_value))} mm</strong></div>
        <div class="metric"><span>average error</span><strong>${escapeHtml(formatNumber(result.average_error))} mm</strong></div>
        <div class="metric"><span>points</span><strong>${escapeHtml(result.point_count ?? '--')}</strong></div>
      </div>
      <dl class="kv-list">
        <dt>${escapeHtml(t('param.compMethod'))}</dt><dd>${escapeHtml(result.method ?? plan.method ?? '--')}</dd>
        <dt>contract</dt><dd>${escapeHtml(plan.contract_version ?? '1.0')}</dd>
      </dl>
      ${inspectorCommandHintHtml()}
    </section>
    <section class="inspector-section">
      <h2>${escapeHtml(t('result.raw'))}</h2>
      <pre class="raw-output">${escapeHtml(JSON.stringify(node.lastResponse ?? node.data, null, 2))}</pre>
    </section>
  `
}

function bindInspectorActions() {
  elements.inspectorContent.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action
      if (action === 'configure') openNodeDialog()
      if (action === 'openApp') openStandaloneApp()
      if (action === 'run') void runWorkflow()
      if (action === 'previewCutting') void previewSelectedVirtualCutting()
    })
  })
}

function openNodeDialog() {
  if (!selectedNode()) return
  renderDialogContent()
  elements.nodeDialog.showModal()
}

function renderDialogContent() {
  const node = selectedNode()
  if (!node) return
  disposeActiveWorkpiecePreview()
  elements.dialogKicker.textContent = node.id
  if (isLogicNode(node)) renderLogicDialog(node)
  else if (node.type === 'virtual') renderVirtualDialog(node)
  else if (node.type === 'processInput') renderInputDialog(node)
  else if (node.type === 'process') renderProcessDialog(node)
  else renderOutputDialog(node)
  renderNodeIdentityFields(node)
}

function nodeDisplayName(node) {
  const configuredName = typeof node?.label === 'string' ? node.label.trim() : ''
  return configuredName || nodeSpec(node).name || node?.id || ''
}

function nodeIdentityFieldsHtml(node) {
  const identity = canvasDisplayIdentityByNodeId()[node.id]
  return `
    <section class="node-identity-fields" aria-label="${escapeHtml(t('field.nodeIdentity'))}">
      <h3>${escapeHtml(t('field.nodeIdentity'))}</h3>
      ${textField('dialogWorkflowOrdinal', t('field.workflowOrdinal'), identity?.ordinal ?? '--', 'readonly')}
      <label>
        <span>${escapeHtml(t('field.nodeName'))}</span>
        <input id="dialogNodeName" maxlength="80" value="${escapeHtml(nodeDisplayName(node))}" />
      </label>
      ${textField('dialogTechnicalId', t('field.technicalId'), node.id, 'readonly')}
      <p>${escapeHtml(t('field.nodeIdentityHelp'))}</p>
    </section>
  `
}

function renderNodeIdentityFields(node) {
  if (!isLogicNode(node) && node.type !== 'process' && node.type !== 'virtual') return
  const target = node.type === 'virtual'
    ? elements.dialogBody.querySelector('[data-virtual-panel="geometry"]')
    : elements.dialogBody.querySelector('.dialog-params')
  target?.insertAdjacentHTML('afterbegin', nodeIdentityFieldsHtml(node))
}

function renderLogicDialog(node) {
  const definition = logicNodeDefinition(node.logicKind)
  elements.dialogTitle.textContent = t('dialog.logicTitle')
  elements.dialogBody.className = 'dialog-body dialog-grid'
  elements.dialogBody.innerHTML = `
    <section class="dialog-params">
      <h3>${escapeHtml(t(definition.nameKey))}</h3>
      ${logicFieldsHtml(node)}
    </section>
    <section class="dialog-params">
      <details class="help-card" open>
        <summary>${escapeHtml(t('node.logicModelOnly'))}</summary>
        <p>${escapeHtml(t('status.logicExecutionBlocked'))}</p>
      </details>
    </section>
  `
  elements.dialogFooter.innerHTML = dialogSaveFooter()
  bindDialogActions()
}

function logicFieldsHtml(node) {
  if (node.logicKind === 'condition') {
    return `
      ${textField('logicMetricPath', t('param.metricPath'), node.params.metricPath)}
      ${selectField('logicOperator', t('param.operator'), node.params.operator, ['>', '>=', '<', '<=', '==', '!='])}
      ${textField('logicThreshold', t('param.threshold'), node.params.threshold)}
      ${textField('logicTrueLabel', t('param.trueLabel'), node.params.trueLabel)}
      ${textField('logicFalseLabel', t('param.falseLabel'), node.params.falseLabel)}
    `
  }
  if (node.logicKind === 'stop') {
    return `
      ${textField('logicMetricPath', t('param.metricPath'), node.params.metricPath)}
      ${textField('logicTolerance', t('param.tolerance'), node.params.tolerance)}
      ${textField('logicMaxIterations', t('param.maxIterations'), node.params.maxIterations)}
      ${textField('logicStopReason', t('param.stopReason'), node.params.stopReason)}
    `
  }
  if (node.logicKind === 'parameter-update') {
    return `
      ${textField('logicSourcePath', t('param.sourcePath'), node.params.sourcePath)}
      ${textField('logicTargetPath', t('param.targetPath'), node.params.targetPath)}
      ${selectField('logicUpdateMode', t('param.updateMode'), node.params.updateMode, ['replace', 'add', 'scale'])}
      ${textAreaField('logicNote', t('param.note'), node.params.note)}
    `
  }
  return `
    ${textAreaField('logicPrompt', t('param.prompt'), node.params.prompt)}
    ${textField('logicApproveLabel', t('param.approveLabel'), node.params.approveLabel)}
    ${textField('logicRejectLabel', t('param.rejectLabel'), node.params.rejectLabel)}
    ${textField('logicReviewerRole', t('param.reviewerRole'), node.params.reviewerRole)}
  `
}

function renderInputDialog(node) {
  if (node.processKind === 'wall-thickness-compensation') {
    renderWallCompensationInputDialog(node)
    return
  }

  const process = groupProcess(node.groupId)
  elements.dialogTitle.textContent = t('dialog.inputTitle')
  elements.dialogBody.className = 'dialog-body dialog-grid'
  elements.dialogBody.innerHTML = `
    <section class="file-picker">
      <label>
        <span>${escapeHtml(t('files.source'))}</span>
        <input id="dialogSourceFile" type="file" accept=".ply,.obj" />
      </label>
      <label>
        <span>${escapeHtml(t('files.target'))}</span>
        <input id="dialogTargetFile" type="file" accept=".ply,.obj" />
      </label>
      <label>
        <span>${escapeHtml(t('param.visualPts'))}</span>
        <input id="dialogVisualSampleSize" value="${escapeHtml(process?.params.visual_sample_size ?? '20000')}" inputmode="numeric" />
      </label>
      <p>${escapeHtml(t('dialog.fileHint'))}</p>
    </section>
    <section class="file-picker">
      <div class="geometry-grid geometry-grid--stacked">
        <div>
          <span>${escapeHtml(t('files.source'))}</span>
          ${fileBlockHtml('source', node.files?.source, node.geometry?.source)}
        </div>
        <div>
          <span>${escapeHtml(t('files.target'))}</span>
          ${fileBlockHtml('target', node.files?.target, node.geometry?.target)}
        </div>
      </div>
    </section>
  `
  elements.dialogFooter.innerHTML = dialogSaveFooter()
  bindDialogActions()
  document.querySelector('#dialogSourceFile').addEventListener('change', (event) => void handleFileSelection(node.id, 'source', event.currentTarget))
  document.querySelector('#dialogTargetFile').addEventListener('change', (event) => void handleFileSelection(node.id, 'target', event.currentTarget))
}

function renderWallCompensationInputDialog(node) {
  elements.dialogTitle.textContent = t('dialog.inputTitle')
  elements.dialogBody.className = 'dialog-body dialog-grid'
  const points = wallErrorPointsForInput(node)
  elements.dialogBody.innerHTML = `
    <section class="file-picker">
      <label>
        <span>${escapeHtml(t('param.errorPoints'))}</span>
        <textarea id="dialogErrorPoints" spellcheck="false">${escapeHtml(JSON.stringify(points, null, 2))}</textarea>
      </label>
      <div class="button-row">
        <button class="secondary" type="button" data-dialog-action="loadWtcSample">Load sample</button>
      </div>
      <p>${escapeHtml(t('param.wtcHelpText'))}</p>
    </section>
    <section class="file-picker">
      <article class="info-card">
        <span>${escapeHtml(t('files.geometry'))}</span>
        <strong>${escapeHtml(points.length)} ${escapeHtml(t('field.points'))}</strong>
        <dl class="kv-list">
          <dt>${escapeHtml(t('field.bbox'))}</dt><dd>${escapeHtml(formatBounds(boundsFromErrorPoints(points)))}</dd>
          <dt>error avg</dt><dd>${escapeHtml(formatNumber(average(points.map((point) => point.error))))}</dd>
          <dt>stiffness avg</dt><dd>${escapeHtml(formatNumber(average(points.map((point) => point.stiffness))))}</dd>
        </dl>
      </article>
    </section>
  `
  elements.dialogFooter.innerHTML = dialogSaveFooter()
  bindDialogActions()
}

function renderProcessDialog(node) {
  if (node.processKind === 'wall-thickness-compensation') {
    renderWallCompensationProcessDialog(node)
    return
  }

  elements.dialogTitle.textContent = t('dialog.processTitle')
  elements.dialogBody.className = 'dialog-body dialog-grid'
  elements.dialogBody.innerHTML = `
    <section class="dialog-params">
      ${textField('dialogU', 'u', node.params.u)}
      ${textField('dialogAlpha', t('param.alpha'), node.params.alpha)}
      ${textField('dialogLowerTol', t('param.lowerTol'), node.params.lower_tol)}
      ${textField('dialogUpperTol', t('param.upperTol'), node.params.upper_tol)}
      ${textField('dialogMaxOuter', 'max_outer', node.params.max_outer)}
      ${textField('dialogMaxInner', 'max_inner', node.params.max_inner)}
    </section>
    <section class="dialog-params">
      <label>
        <span>${escapeHtml(t('param.sampleRatio'))}</span>
        <select id="dialogSampleRatio">
          <option value="full" ${node.params.sample_ratio === 'full' ? 'selected' : ''}>${escapeHtml(t('param.full'))}</option>
          <option value="0.5" ${node.params.sample_ratio === '0.5' ? 'selected' : ''}>${escapeHtml(t('param.half'))}</option>
          <option value="0.25" ${node.params.sample_ratio === '0.25' ? 'selected' : ''}>${escapeHtml(t('param.quarter'))}</option>
        </select>
      </label>
      <dl class="kv-list">
        <dt>registration_sample_size</dt><dd>${escapeHtml(registrationSampleSize(node))}</dd>
      </dl>
      <label class="check-row">
        <input id="dialogPersistRecord" type="checkbox" ${node.params.persistRecord ? 'checked' : ''} />
        <span>${escapeHtml(t('param.persist'))}</span>
      </label>
      <details class="help-card">
        <summary>${escapeHtml(t('param.help'))}</summary>
        <p>${escapeHtml(t('param.helpText'))}</p>
      </details>
    </section>
  `
  elements.dialogFooter.innerHTML = dialogProcessFooter()
  bindDialogActions()
}

function renderWallCompensationProcessDialog(node) {
  elements.dialogTitle.textContent = t('dialog.processTitle')
  elements.dialogBody.className = 'dialog-body dialog-grid'
  elements.dialogBody.innerHTML = `
    <section class="dialog-params">
      <label>
        <span>${escapeHtml(t('param.compMethod'))}</span>
        <select id="dialogCompMethod">
          <option value="stiffness_based" ${node.params.method === 'stiffness_based' ? 'selected' : ''}>stiffness_based</option>
          <option value="first_order" ${node.params.method === 'first_order' ? 'selected' : ''}>first_order</option>
          <option value="mirror" ${node.params.method === 'mirror' ? 'selected' : ''}>mirror</option>
        </select>
      </label>
      ${textField('dialogRadialDepth', t('param.radialDepth'), node.params.radial_depth)}
      ${textField('dialogModelVersion', t('param.modelVersion'), node.params.model_version)}
      ${textField('dialogReferenceAverageStiffness', 'reference_average_stiffness', node.params.reference_average_stiffness)}
      <div class="button-row">
        <button class="secondary" type="button" id="dialogReferenceStiffnessImport">Read reference stiffness file</button>
        <span id="dialogReferenceStiffnessFileName">${escapeHtml(node.params.reference_stiffness_file_name || t('files.unselected'))}</span>
      </div>
      <input id="dialogReferenceStiffnessFile" type="file" accept=".txt,.csv" hidden />
      ${textField('dialogMillingAverageStiffness', 'milling_average_stiffness', node.params.milling_average_stiffness)}
      <div class="button-row">
        <button class="secondary" type="button" id="dialogMillingStiffnessImport">Read milling stiffness file</button>
        <span id="dialogMillingStiffnessFileName">${escapeHtml(node.params.milling_stiffness_file_name || t('files.unselected'))}</span>
      </div>
      <input id="dialogMillingStiffnessFile" type="file" accept=".txt,.csv" hidden />
    </section>
    <section class="dialog-params">
      <details class="help-card" open>
        <summary>${escapeHtml(t('param.help'))}</summary>
        <p>${escapeHtml(t('param.wtcHelpText'))}</p>
      </details>
    </section>
  `
  elements.dialogFooter.innerHTML = dialogProcessFooter()
  bindDialogActions()
  bindWallCompensationDialogInteractions(node)
}

function renderVirtualDialog(node) {
  elements.dialogTitle.textContent = t('dialog.virtualTitle')
  elements.dialogBody.className = 'dialog-body virtual-dialog-body'
  const dimensions = parseWorkpieceDimensionsFromParams(node.params)
  const keyPoints = parseVirtualKeyPoints(node.params.key_points)
  const selectedMaterialId = node.params.material_id || node.params.material.name
  const selectedToolId = node.params.tool_id || node.params.tool.type
  const selectedWorkpiecePresetId = node.params.workpiece_preset_id || 'default-thinwall'
  const workpieceSource = node.params.workpiece_source ?? { mode: 'parametric' }
  const workpieceSourceMode = workpieceSource.mode ?? 'parametric'
  const selectedGeometryArtifactId = workpieceSource.geometry_artifact_id ?? ''
  const selectedUpstreamVirtualNodeId = workpieceSource.upstream_virtual_node_id ?? ''
  const designSurfaceThickness = node.params.process?.design_surface_thickness
    ?? node.params.design_surface_thickness
    ?? ''
  elements.dialogBody.innerHTML = `
    <nav class="virtual-config-tabs" aria-label="virtual machining sections">
      <button class="active" type="button" data-virtual-tab="geometry">${escapeHtml(t('virtual.tabGeometry'))}</button>
      <button type="button" data-virtual-tab="tool">${escapeHtml(t('virtual.tabTool'))}</button>
      <button type="button" data-virtual-tab="process">${escapeHtml(t('virtual.tabProcess'))}</button>
      <button type="button" data-virtual-tab="stiffness">${escapeHtml(t('virtual.tabStiffness'))}</button>
    </nav>

    <section class="virtual-config-editor">
      <section class="virtual-config-panel active" data-virtual-panel="geometry">
        <div class="section-heading">
          <h3>${escapeHtml(t('virtual.tabGeometry'))}</h3>
          <span data-geometry-summary>${escapeHtml(workpieceSummaryText(dimensions ?? fallbackWorkpieceDimensions()))}</span>
        </div>
        <label>
          <span>Workpiece source</span>
          <select id="vmWorkpieceSourceMode">
            <option value="parametric" ${workpieceSourceMode === 'parametric' ? 'selected' : ''}>Parametric geometry</option>
            <option value="file" ${workpieceSourceMode === 'file' ? 'selected' : ''}>TriDexel file artifact</option>
            <option value="upstream_node" ${workpieceSourceMode === 'upstream_node' ? 'selected' : ''}>Upstream VM node</option>
          </select>
        </label>
        <div data-workpiece-source-panel="parametric" ${workpieceSourceMode === 'parametric' ? '' : 'hidden'}>
          <label>
            <span>Workpiece preset</span>
            <select id="vmWorkpiecePreset">
              ${WORKPIECE_PRESETS.map((preset) => `
                <option value="${escapeHtml(preset.id)}" ${selectedWorkpiecePresetId === preset.id ? 'selected' : ''}>${escapeHtml(preset.label)}</option>
              `).join('')}
            </select>
          </label>
          <div class="form-grid-two">
            ${textField('vmLength', `${t('param.length')} L`, node.params.workpiece.length)}
            ${textField('vmHeight', `${t('param.height')} H1`, node.params.workpiece.height)}
            ${textField('vmThickness', `${t('param.thickness')} t`, node.params.workpiece.thickness)}
            ${textField('vmBaseWidth', `${t('param.baseWidth')} W`, node.params.workpiece.base_width)}
            ${textField('vmBaseHeight', `${t('param.baseHeight')} H2`, node.params.workpiece.base_height)}
          </div>
        </div>
        <div data-workpiece-source-panel="file" ${workpieceSourceMode === 'file' ? '' : 'hidden'}>
          <label>
            <span>TriDexel artifact</span>
            <select id="vmGeometryArtifactSelect">
              ${geometryArtifactOptionsHtml(selectedGeometryArtifactId)}
            </select>
          </label>
          <div class="stiffness-import-row">
            <button class="secondary" type="button" data-dialog-action="importTriDexelArtifact">Import TriDexel artifact</button>
            <input id="vmGeometryArtifactFile" type="file" accept="application/json,.json" hidden />
            <span id="vmGeometryArtifactFileName">${escapeHtml(workpieceSource.file_name ?? t('files.unselected'))}</span>
          </div>
        </div>
        <div data-workpiece-source-panel="upstream_node" ${workpieceSourceMode === 'upstream_node' ? '' : 'hidden'}>
          <label>
            <span>Upstream VM node</span>
            <select id="vmUpstreamVirtualNode">
              ${upstreamVirtualNodeOptionsHtml(node.id, selectedUpstreamVirtualNodeId)}
            </select>
          </label>
        </div>
        <label>
          <span>${escapeHtml(t('param.material'))}</span>
          <select id="vmMaterialSelect">
            <option value="">${escapeHtml(t('files.unselected'))}</option>
            ${MATERIAL_LIBRARY.map((material) => `
              <option value="${escapeHtml(material.id)}" ${selectedMaterialId === material.id ? 'selected' : ''}>${escapeHtml(material.label)}</option>
            `).join('')}
          </select>
        </label>
        <details class="help-card">
          <summary>${escapeHtml(t('dialog.viewDetails'))}</summary>
          <div class="form-grid-two">
            ${textField('vmMaterialName', t('param.material'), node.params.material.name, 'readonly')}
            ${textField('vmElasticModulus', t('param.elasticModulus'), node.params.material.elasticModulus, 'readonly')}
            ${textField('vmPoissonRatio', t('param.poissonRatio'), node.params.material.poissonRatio, 'readonly')}
            ${textField('vmDensity', t('param.density'), node.params.material.density, 'readonly')}
          </div>
        </details>
      </section>

      <section class="virtual-config-panel" data-virtual-panel="tool">
        <div class="section-heading">
          <h3>${escapeHtml(t('virtual.tabTool'))}</h3>
          <span data-tool-summary>${escapeHtml(toolSummaryText(node.params.tool))}</span>
        </div>
        <label>
          <span>${escapeHtml(t('param.toolType'))}</span>
          <select id="vmToolSelect">
            <option value="">${escapeHtml(t('files.unselected'))}</option>
            ${TOOL_LIBRARY.map((tool) => `
              <option value="${escapeHtml(tool.id)}" ${selectedToolId === tool.id ? 'selected' : ''}>${escapeHtml(tool.label)}</option>
            `).join('')}
          </select>
        </label>
        <details class="help-card">
          <summary>${escapeHtml(t('dialog.viewDetails'))}</summary>
          <div class="form-grid-two">
            ${textField('vmToolType', t('param.toolType'), node.params.tool.type, 'readonly')}
            ${textField('vmDiameter', t('param.diameter'), node.params.tool.diameter)}
            ${textField('vmTeeth', t('param.teeth'), node.params.tool.teeth)}
            ${textField('vmHelixAngle', t('param.helixAngle'), node.params.tool.helix_angle)}
            ${textField('vmImmersionAngle', t('param.immersionAngle'), node.params.tool.immersion_angle, 'readonly')}
            ${textField('vmCutterLength', t('param.toolLength'), node.params.tool.cutter_length)}
            ${textField('vmOverallLength', t('param.toolOverall'), node.params.tool.overall_length)}
          </div>
        </details>
      </section>

      <section class="virtual-config-panel" data-virtual-panel="process">
        <div class="section-heading">
          <h3>${escapeHtml(t('virtual.tabProcess'))}</h3>
          <span data-process-summary>${escapeHtml(processSummaryText(node.params.process))}</span>
        </div>
        <div class="form-grid-two">
          ${textField('vmSpindleSpeed', t('param.spindleSpeed'), node.params.process.spindle_speed)}
          ${textField('vmFeedRate', t('param.feedRate'), node.params.process.feed_rate)}
          ${textField('vmAxialDepth', t('param.axialDepth'), node.params.process.axial_depth)}
          ${textField('vmRadialDepth', t('param.radialDepth'), node.params.process.radial_depth)}
          ${textField('vmDesignSurfaceThickness', 'Design surface thickness', designSurfaceThickness)}
        </div>
        <label>
          <span>${escapeHtml(t('param.cuttingMode'))}</span>
          <select id="vmCuttingMode">
            <option value="down_milling" ${node.params.process.cutting_mode === 'down_milling' ? 'selected' : ''}>down_milling</option>
            <option value="up_milling" ${node.params.process.cutting_mode === 'up_milling' ? 'selected' : ''}>up_milling</option>
          </select>
        </label>
        <div class="stiffness-import-row">
          <button class="secondary" type="button" data-dialog-action="importToolpath">Import toolpath</button>
          <input id="vmToolpathFile" type="file" accept=".json,.txt" />
          <span id="vmToolpathFileName">${escapeHtml(node.params.toolpath_file_name || t('files.unselected'))}</span>
        </div>
        <details class="help-card">
          <summary>Toolpath JSON</summary>
          <label>
            <span>toolpath</span>
            <textarea id="vmToolpathJson" spellcheck="false">${escapeHtml(node.params.toolpath ? JSON.stringify(node.params.toolpath, null, 2) : '')}</textarea>
          </label>
        </details>
      </section>

      <section class="virtual-config-panel" data-virtual-panel="stiffness">
        <div class="section-heading">
          <h3>${escapeHtml(t('virtual.tabStiffness'))}</h3>
          <span id="vmStiffnessPointCount">${escapeHtml(keyPoints.length)} ${escapeHtml(t('field.points'))}</span>
        </div>
        <div class="stiffness-import-row">
          <button class="secondary" type="button" data-dialog-action="importStiffness">${escapeHtml(t('actions.import'))}</button>
          <input id="vmStiffnessFile" type="file" accept=".csv,.txt" />
          <span id="vmStiffnessFileName">${escapeHtml(node.params.stiffness_file_name || t('files.unselected'))}</span>
        </div>
        <details class="help-card">
          <summary>${escapeHtml(t('dialog.viewDetails'))}</summary>
          <label>
            <span>${escapeHtml(t('param.keyPoints'))}</span>
            <textarea id="vmKeyPoints" spellcheck="false">${escapeHtml(node.params.key_points)}</textarea>
          </label>
        </details>
      </section>
    </section>

    <aside class="virtual-preview-panel">
      <article class="preview-card" data-preview-panel-for="geometry">
        <div class="preview-title">
          <span>${escapeHtml(t('param.workpiecePreview'))}</span>
          <strong data-preview-summary>${escapeHtml(workpieceSummaryText(dimensions ?? fallbackWorkpieceDimensions()))}</strong>
        </div>
        <div id="vmWorkpiecePreview" class="vm-preview-stage" aria-label="${escapeHtml(t('param.workpiecePreview'))}"></div>
      </article>
      <article class="preview-card" data-preview-panel-for="tool" hidden>
        <div class="preview-title">
          <span>${escapeHtml(t('param.toolType'))}</span>
          <strong data-tool-preview-title>${escapeHtml(toolTitleText(selectedToolId))}</strong>
        </div>
        <div class="vm-tool-stage">
          <img id="vmToolPreviewImage" class="vm-tool-image" src="${escapeHtml(toolImageUrl(selectedToolId))}" alt="${escapeHtml(toolTitleText(selectedToolId))}" />
        </div>
        <dl class="kv-list tool-preview-details" data-tool-preview-details>
          ${toolPreviewDetailsHtml(node.params.tool)}
        </dl>
      </article>
      <details class="help-card">
        <summary>${escapeHtml(t('param.help'))}</summary>
        <p>${escapeHtml(t('param.virtualHelpText'))}</p>
      </details>
    </aside>
  `
  elements.dialogFooter.innerHTML = dialogProcessFooter()
  bindDialogActions()
  bindVirtualDialogInteractions(node)
}

function renderOutputDialog(node) {
  elements.dialogTitle.textContent = t('dialog.outputTitle')
  elements.dialogBody.className = 'dialog-body output-dialog-body'
  elements.dialogBody.innerHTML = outputInspectorHtml(node)
  elements.dialogFooter.innerHTML = `
    <button class="secondary" type="button" data-dialog-action="run">${escapeHtml(t('actions.run'))}</button>
    <button type="button" data-dialog-action="close">${escapeHtml(t('actions.close'))}</button>
  `
  bindDialogActions()
  bindDialogBodyActions()
}

function bindDialogActions() {
  ;[elements.dialogBody, elements.dialogFooter].forEach((root) => {
    root.querySelectorAll('[data-dialog-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.dialogAction
        try {
          if (action === 'close') elements.nodeDialog.close()
          if (action === 'openApp') openStandaloneApp()
          if (action === 'run') {
            saveSelectedDialogValues()
            elements.nodeDialog.close()
            void runWorkflow()
          }
          if (action === 'loadWtcSample') {
            const node = selectedNode()
            if (node?.type === 'processInput') {
              node.data = { type: 'wall_error', wallErrorPoints: defaultWallErrorPoints(), source: 'sample' }
              const process = groupProcess(node.groupId)
              if (process) process.params.error_points = JSON.stringify(defaultWallErrorPoints(), null, 2)
            }
            renderDialogContent()
          }
          if (action === 'save') {
            saveSelectedDialogValues()
            elements.nodeDialog.close()
          }
        } catch (error) {
          setStatus(errorMessage(error, 'configuration failed'), 'error')
        }
      })
    })
  })
}

function bindDialogBodyActions() {
  elements.dialogBody.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action
      if (action === 'openApp') openStandaloneApp()
      if (action === 'run') {
        elements.nodeDialog.close()
        void runWorkflow()
      }
    })
  })
}

function bindWallCompensationDialogInteractions(node) {
  bindWallCompensationStiffnessImport({
    buttonSelector: '#dialogReferenceStiffnessImport',
    fileSelector: '#dialogReferenceStiffnessFile',
    inputSelector: '#dialogReferenceAverageStiffness',
    fileNameSelector: '#dialogReferenceStiffnessFileName',
    node,
    nodeAverageKey: 'reference_average_stiffness',
    nodeFileKey: 'reference_stiffness_file_name',
  })
  bindWallCompensationStiffnessImport({
    buttonSelector: '#dialogMillingStiffnessImport',
    fileSelector: '#dialogMillingStiffnessFile',
    inputSelector: '#dialogMillingAverageStiffness',
    fileNameSelector: '#dialogMillingStiffnessFileName',
    node,
    nodeAverageKey: 'milling_average_stiffness',
    nodeFileKey: 'milling_stiffness_file_name',
  })
}

function bindWallCompensationStiffnessImport(config) {
  const button = document.querySelector(config.buttonSelector)
  const fileInput = document.querySelector(config.fileSelector)
  button?.addEventListener('click', () => fileInput?.click())
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0]
    if (!file) return
    try {
      const averageStiffness = averageStiffnessFromText(await readTextFile(file))
      const value = formatStiffnessAverageValue(averageStiffness)
      setInputValue(config.inputSelector, value)
      const fileName = document.querySelector(config.fileNameSelector)
      if (fileName) fileName.textContent = file.name
      config.node.params[config.nodeAverageKey] = value
      config.node.params[config.nodeFileKey] = file.name
      setStatus(`stiffness average loaded: ${value}`, 'ready')
    } catch (error) {
      setStatus(errorMessage(error, 'stiffness average import failed'), 'error')
    } finally {
      fileInput.value = ''
    }
  })
}

function saveSelectedDialogValues() {
  const node = selectedNode()
  if (!node) return
  saveNodeDisplayName(node)
  const before = staleRelevantNodeSnapshot(node)
  if (isLogicNode(node)) saveLogicDialogValues(node)
  if (node.type === 'virtual') saveVirtualDialogValues(node)
  if (node.type === 'processInput') saveInputDialogValues(node)
  if (node.type === 'process') saveProcessDialogValues(node)
  if (stableJson(before) !== stableJson(staleRelevantNodeSnapshot(node))) {
    markWorkflowResultsStale([node.id], 'node config changed')
  }
  setStatus(t('status.saved'), 'ready')
  renderGraph()
}

function saveNodeDisplayName(node) {
  const nameInput = document.querySelector('#dialogNodeName')
  if (!node || !nameInput) return
  node.label = valueFromInput('#dialogNodeName', nodeDisplayName(node))
}

function saveLogicDialogValues(node) {
  if (node.logicKind === 'condition') {
    node.params = {
      ...node.params,
      falseLabel: valueFromInput('#logicFalseLabel', 'false'),
      metricPath: valueFromInput('#logicMetricPath', 'result.summary.max_abs_error'),
      operator: document.querySelector('#logicOperator')?.value ?? '>',
      threshold: valueFromInput('#logicThreshold', '0.05'),
      trueLabel: valueFromInput('#logicTrueLabel', 'true'),
    }
    return
  }
  if (node.logicKind === 'stop') {
    node.params = {
      ...node.params,
      maxIterations: valueFromInput('#logicMaxIterations', '3'),
      metricPath: valueFromInput('#logicMetricPath', 'wall_error.summary.max'),
      stopReason: valueFromInput('#logicStopReason', 'converged'),
      tolerance: valueFromInput('#logicTolerance', '0.02'),
    }
    return
  }
  if (node.logicKind === 'parameter-update') {
    node.params = {
      ...node.params,
      note: valueFromInput('#logicNote', ''),
      sourcePath: valueFromInput('#logicSourcePath', 'compensation_plan.radial_depth_delta'),
      targetPath: valueFromInput('#logicTargetPath', 'process_parameters.radial_depth'),
      updateMode: document.querySelector('#logicUpdateMode')?.value ?? 'add',
    }
    return
  }
  node.params = {
    ...node.params,
    approveLabel: valueFromInput('#logicApproveLabel', 'Approve'),
    prompt: valueFromInput('#logicPrompt', 'Review workflow result before continuing.'),
    rejectLabel: valueFromInput('#logicRejectLabel', 'Reject'),
    reviewerRole: valueFromInput('#logicReviewerRole', ''),
  }
}

function saveInputDialogValues(node) {
  if (node.processKind === 'wall-thickness-compensation') {
    const value = valueFromInput('#dialogErrorPoints', JSON.stringify(defaultWallErrorPoints(), null, 2))
    const points = JSON.parse(value)
    if (!Array.isArray(points)) throw new Error('Error points JSON must be an array.')
    node.data = { type: 'wall_error', wallErrorPoints: points, source: 'manual' }
    const process = groupProcess(node.groupId)
    if (process) process.params.error_points = JSON.stringify(points, null, 2)
    propagateFromNode(node.id)
    return
  }

  const process = groupProcess(node.groupId)
  if (process) process.params.visual_sample_size = valueFromInput('#dialogVisualSampleSize', '20000')
}

function saveProcessDialogValues(node) {
  if (node.processKind === 'wall-thickness-compensation') {
    node.params = {
      ...node.params,
      method: document.querySelector('#dialogCompMethod')?.value ?? 'stiffness_based',
      model_version: valueFromInput('#dialogModelVersion', 'v1.0'),
      radial_depth: valueFromInput('#dialogRadialDepth', '1.0'),
      reference_average_stiffness: valueFromInput('#dialogReferenceAverageStiffness', ''),
      milling_average_stiffness: valueFromInput('#dialogMillingAverageStiffness', ''),
      reference_stiffness_file_name: document.querySelector('#dialogReferenceStiffnessFileName')?.textContent === t('files.unselected')
        ? ''
        : document.querySelector('#dialogReferenceStiffnessFileName')?.textContent ?? node.params.reference_stiffness_file_name ?? '',
      milling_stiffness_file_name: document.querySelector('#dialogMillingStiffnessFileName')?.textContent === t('files.unselected')
        ? ''
        : document.querySelector('#dialogMillingStiffnessFileName')?.textContent ?? node.params.milling_stiffness_file_name ?? '',
    }
    return
  }

  node.params = {
    ...node.params,
    alpha: valueFromInput('#dialogAlpha', '-inf'),
    lower_tol: valueFromInput('#dialogLowerTol', '-0.2'),
    max_inner: valueFromInput('#dialogMaxInner', '6'),
    max_outer: valueFromInput('#dialogMaxOuter', '30'),
    persistRecord: Boolean(document.querySelector('#dialogPersistRecord')?.checked),
    sample_ratio: document.querySelector('#dialogSampleRatio')?.value ?? 'full',
    u: valueFromInput('#dialogU', '0.001'),
    upper_tol: valueFromInput('#dialogUpperTol', '20'),
  }
}

function saveVirtualDialogValues(node) {
  const keyPoints = JSON.parse(valueFromInput('#vmKeyPoints', node.params.key_points))
  if (!Array.isArray(keyPoints)) throw new Error('Stiffness points JSON must be an array.')
  const toolpathText = valueFromInput('#vmToolpathJson', '')
  const toolpath = toolpathText ? parseToolpathText(toolpathText) : null
  const toolpathFileName = document.querySelector('#vmToolpathFileName')?.textContent === t('files.unselected')
    ? ''
    : document.querySelector('#vmToolpathFileName')?.textContent ?? node.params.toolpath_file_name ?? ''
  node.virtualSceneReady = false
  if (state.preparedVirtualSceneSessionId) state.preparedVirtualSceneSessionId = null
  node.params = {
    ...node.params,
    key_points: JSON.stringify(keyPoints, null, 2),
    material_id: document.querySelector('#vmMaterialSelect')?.value ?? node.params.material_id,
    material: {
      name: valueFromInput('#vmMaterialName', '7075-T6'),
      elasticModulus: valueFromInput('#vmElasticModulus', '71.7'),
      poissonRatio: valueFromInput('#vmPoissonRatio', '0.33'),
      density: valueFromInput('#vmDensity', '2.81'),
    },
    model_version: valueFromInput('#vmModelVersion', 'v1.0'),
    process: {
      spindle_speed: valueFromInput('#vmSpindleSpeed', '7200'),
      feed_rate: valueFromInput('#vmFeedRate', '48'),
      axial_depth: valueFromInput('#vmAxialDepth', '10'),
      radial_depth: valueFromInput('#vmRadialDepth', '1.0'),
      cutting_mode: document.querySelector('#vmCuttingMode')?.value ?? 'down_milling',
      design_surface_thickness: valueFromInput(
        '#vmDesignSurfaceThickness',
        node.params.process?.design_surface_thickness ?? node.params.design_surface_thickness ?? '',
      ),
    },
    tool: {
      type: valueFromInput('#vmToolType', 'flat_end_mill'),
      diameter: valueFromInput('#vmDiameter', '4.0'),
      teeth: valueFromInput('#vmTeeth', '2'),
      helix_angle: valueFromInput('#vmHelixAngle', '30'),
      immersion_angle: valueFromInput('#vmImmersionAngle', '90'),
      cutter_length: valueFromInput('#vmCutterLength', '10'),
      overall_length: valueFromInput('#vmOverallLength', '32'),
    },
    workpiece: {
      length: valueFromInput('#vmLength', '120'),
      height: valueFromInput('#vmHeight', '56'),
      thickness: valueFromInput('#vmThickness', '3'),
      base_width: valueFromInput('#vmBaseWidth', '64'),
      base_height: valueFromInput('#vmBaseHeight', '16'),
    },
    workpiece_preset_id: document.querySelector('#vmWorkpiecePreset')?.value ?? node.params.workpiece_preset_id ?? 'default-thinwall',
    stiffness_file_name: document.querySelector('#vmStiffnessFileName')?.textContent === t('files.unselected')
      ? ''
      : document.querySelector('#vmStiffnessFileName')?.textContent ?? node.params.stiffness_file_name,
    toolpath,
    toolpath_file_name: toolpath ? toolpathFileName : '',
    tool_id: document.querySelector('#vmToolSelect')?.value ?? node.params.tool_id,
    workpiece_source: workpieceSourceFromDialog(node),
  }
  captureVirtualProcessBase(node, { overwrite: true })
}

async function loadManifestForSelection() {
  const process = selectedProcessNode()
  if (!process) {
    setStatus(t('status.ready'), 'ready')
    return
  }
  saveApiBaseFromField()
  setStatus(t('status.loading'), 'loading')
  try {
    const response = await fetch(`${normalizeApiBase(process.apiBase)}/workflow/manifest`)
    process.manifest = await parseJsonResponse(response)
    setStatus(t('status.ready'), 'ready')
  } catch (error) {
    process.manifest = null
    setStatus(errorMessage(error, 'manifest failed'), 'error')
  } finally {
    renderCatalog()
    renderGraph()
  }
}

async function runWorkflow(mode = RUN_MODES.RUN_ALL) {
  saveApiBaseFromField()
  let runnable
  try {
    runnable = runnableNodesForMode(mode)
  } catch (error) {
    recordRuntimeEvent({
      event_type: 'run_stopped',
      summary: errorMessage(error, t('status.runBlocked')),
      payload: {
        run_mode: mode,
        selected_node_id: state.selectedNodeId,
        skip_reason: errorMessage(error, t('status.runBlocked')),
        state_change_summary: `Run mode ${mode} blocked before execution`,
      },
    })
    setStatus(errorMessage(error, t('status.runBlocked')), 'error')
    publishWorkflowRuntimeState()
    return
  }
  if (!runnable.length) {
    setStatus(t('status.noRunnable'), 'error')
    return
  }

  const expandedFromNodeIds = mode === RUN_MODES.RUN_FROM_SELECTED
    ? expandedUpstreamNodeIdsForSelected(state.workflowState, state.selectedNodeId, state.nodes, state.edges)
    : []
  resetRuntimeStateForRun(mode)
  recordRuntimeEvent(createRunStartedEvent({
    expandedFromNodeIds,
    mode,
    nodeCount: runnable.length,
    selectedNodeId: mode === RUN_MODES.RUN_FROM_SELECTED ? state.selectedNodeId : null,
  }))
  setStatus(t('status.running'), 'running')
  elements.runWorkflow.disabled = true
  let halted = false
  try {
    for (const node of runnable) {
      const execution = await executeNode(node, state.workflowState, {
        edges: state.edges,
        fallback: runExistingNode,
        humanReview: requestHumanReview,
        nodes: state.nodes,
        runners: {
          arppl: runArpplNode,
          virtualMachiningWallErrorPrediction: runVirtualMachiningNodeWithRuntimeState,
          wallThicknessCompensation: runWallCompensationNodeWithRuntimeState,
        },
      })
      state.workflowState = execution.state
      if (node.type === 'virtual') registerVirtualVisualizationSession(node, execution.result)
      if (execution.result?.state_patch?.parameter_patches?.length) {
        markDirectDownstreamResultsStale(node.id, 'parameter patch list changed')
      }
      publishWorkflowRuntimeState()
      if (execution.result?.control?.halt_after_node) {
        halted = true
        if (state.workflowState.status === 'running') {
          state.workflowState = updateWorkflowState(
            state.workflowState,
            { status: 'paused' },
            `Workflow paused after ${node.id}`,
          )
          publishWorkflowRuntimeState()
        }
        setStatus(execution.result.control.reason ?? t('status.ready'), 'ready')
        break
      }
      propagateFromNode(node.id)
      const output = node.groupId ? groupOutput(node.groupId) : null
      if (output) propagateFromNode(output.id)
    }
    if (!halted && state.workflowState.status === 'running') {
      state.workflowState = updateWorkflowState(state.workflowState, { status: 'completed' }, 'Workflow status changed to completed')
      recordRuntimeEvent({
        event_type: 'run_completed',
        summary: 'Workflow run completed',
      })
      setStatus(t('status.done'), 'done')
    }
    renderGraph()
  } catch (error) {
    if (error.workflowState) {
      state.workflowState = error.workflowState
      publishWorkflowRuntimeState()
    }
    state.workflowState = updateWorkflowState(state.workflowState, { status: 'failed' }, errorMessage(error, 'workflow failed'))
    recordRuntimeEvent({
      event_type: 'run_stopped',
      summary: errorMessage(error, 'workflow failed'),
      payload: { error: errorMessage(error, 'workflow failed') },
    })
    setStatus(errorMessage(error, 'workflow failed'), 'error')
    renderGraph()
  } finally {
    publishWorkflowRuntimeState()
    elements.runWorkflow.disabled = false
  }
}

async function runExistingNode(node) {
  if (node.type === 'virtual') {
    await runVirtualMachiningNodeWithRuntimeState(node)
    return
  }
  if (node.type === 'process') await runProcessNode(node)
}

async function runVirtualMachiningNodeWithRuntimeState(node, workflowState = state.workflowState) {
  const runtimeNode = virtualNodeWithRuntimeProcessParameters(node, workflowState)
  await runVirtualMachiningNode(runtimeNode)
  node.data = clone(runtimeNode.data ?? null)
  node.lastResponse = clone(runtimeNode.lastResponse ?? null)
  node.virtualSceneReady = runtimeNode.virtualSceneReady
  state.preparedVirtualSceneSessionId = null
  state.lastResponse = node.lastResponse
}

function registerVirtualVisualizationSession(node, executionResult) {
  const result = executionResult?.result ?? node.data ?? {}
  const rawResult = executionResult?.raw_response?.result ?? node.lastResponse?.result ?? {}
  const basePayload = result.materialRemovalPreview
    ?? result.material_removal_preview
    ?? rawResult.material_removal_preview
    ?? rawResult.materialRemovalPreview
    ?? null
  if (!basePayload) return null

  const resultVersion = executionResult?.result_version ?? {}
  const nodeResultVersionId = executionResult?.result_version_id
    ?? resultVersion.node_result_version_id
    ?? null
  const payload = {
    ...clone(basePayload),
    node_display_label: workflowNodeDisplayLabel(node),
    node_result_version_id: nodeResultVersionId,
    parameter_base_version_id: resultVersion.parameter_base_version_id ?? null,
    source_node_id: node.id,
    visualization_source: {
      node_display_label: workflowNodeDisplayLabel(node),
      node_id: node.id,
      node_result_version_id: nodeResultVersionId,
    },
  }
  const session = createVisualizationSession({
    created_by: 'workflow_auto_run',
    node_display_label: workflowNodeDisplayLabel(node),
    node_result_version_id: nodeResultVersionId,
    parameter_base_version_id: resultVersion.parameter_base_version_id ?? null,
    scene_payload: result.scenePayload ?? result.scene_payload ?? rawResult.scene_payload ?? null,
    status: 'ready',
    unity_payload: payload,
    virtual_node_id: node.id,
  })

  state.workflowState = addVisualizationSession(state.workflowState, session)
  const predictionGeometryArtifact = createGeometryArtifactFromPredictionResult(session, result, {
    run_id: state.workflowState.run_id,
  })
  if (predictionGeometryArtifact.derived_fields?.current_thickness_field?.summary?.count > 0) {
    state.workflowState = addGeometryArtifact({
      ...state.workflowState,
      active_geometry_artifact_refs: {
        ...(state.workflowState.active_geometry_artifact_refs ?? {}),
        [node.id]: predictionGeometryArtifact.artifact_id,
      },
    }, predictionGeometryArtifact)
    recordRuntimeEvent(createGeometryArtifactEvent('current_thickness_field_artifact_created', {
      artifact_id: predictionGeometryArtifact.artifact_id,
      run_id: state.workflowState.run_id,
      source_node_id: node.id,
      source_result_version_id: predictionGeometryArtifact.source_result_version_id,
    }))
  }
  recordRuntimeEvent({
    event_type: 'visualization_session_created',
    node_id: node.id,
    node_type: node.type,
    payload: {
      node_display_label: session.node_display_label,
      node_result_version_id: session.node_result_version_id,
      parameter_base_version_id: session.parameter_base_version_id,
      payload_summary: session.payload_summary,
      state_change_summary: visualizationSessionDiagnostics(session),
      visualization_session_id: session.visualization_session_id,
    },
    summary: `Visualization session ready: ${session.visualization_session_id}`,
  })
  node.previewSessionId = session.visualization_session_id
  return session
}

async function runWallCompensationNodeWithRuntimeState(node) {
  applyLatestWallErrorToWallCompensationNode(node)
  await runWallCompensationNode(node)
}

function applyLatestWallErrorToWallCompensationNode(node) {
  if (node.processKind !== 'wall-thickness-compensation') return
  const upstream = resolveUpstreamNodeResultOfType(state.workflowState, 'wall_error', {
    consumerNodeId: node.id,
    edges: state.edges,
  })
  const input = groupInput(node.groupId)
  if (!upstream && upstreamNodeIds(node.id, state.edges).size) {
    node.params.error_points = '[]'
    if (input) input.data = null
    return
  }
  const wallError = upstream?.result
  const points = wallError?.wallErrorPoints ?? wallError?.points ?? wallError?.result?.points ?? []
  if (!points.length) return
  node.params.error_points = JSON.stringify(points, null, 2)
  if (input) {
    input.data = {
      source: upstream?.nodeId ? `node_results.${upstream.nodeId}` : (wallError.source ?? 'runtime-state'),
      type: 'wall_error',
      wallErrorPoints: clone(points),
    }
  }
}

function requestHumanReview({ node, prompt }) {
  if (typeof window === 'undefined' || typeof window.confirm !== 'function') return null
  const approveLabel = node.params?.approveLabel ?? 'Approve'
  const rejectLabel = node.params?.rejectLabel ?? 'Reject'
  return window.confirm(`${prompt}\n\n${approveLabel}: OK\n${rejectLabel}: Cancel`) ? 'approved' : 'rejected'
}

function resetRuntimeStateForRun(mode = RUN_MODES.RUN_ALL) {
  state.workflowState = prepareWorkflowStateForRunMode({
    currentState: state.workflowState,
    initialStateFactory: () => createInitialWorkflowState({
      initial_process_parameter_base: createProcessParameterState(state.nodes),
      node_context: Object.fromEntries(state.nodes.map((node) => [node.id, {
        logicKind: node.logicKind ?? null,
        params: clone(node.params ?? {}),
        processKind: node.processKind ?? null,
        type: node.type,
      }])),
      process_parameters: createProcessParameterState(state.nodes),
      run_mode: mode,
      status: 'running',
      workflow_id: 'workflow-platform-canvas',
      workpiece_state: currentWorkpieceStateSnapshot(),
    }),
    mode,
  })
  if (mode === RUN_MODES.RUN_FROM_SELECTED) {
    state.workflowState = {
      ...state.workflowState,
      initial_process_parameter_base: createProcessParameterState(state.nodes),
      node_context: {
        ...(state.workflowState.node_context ?? {}),
        ...Object.fromEntries(state.nodes.map((node) => [node.id, {
          logicKind: node.logicKind ?? null,
          params: clone(node.params ?? {}),
          processKind: node.processKind ?? null,
          type: node.type,
        }])),
      },
      process_parameters: {
        ...(state.workflowState.process_parameters ?? {}),
        ...createProcessParameterState(state.nodes),
      },
      run_mode: mode,
      workpiece_state: {
        ...currentWorkpieceStateSnapshot(),
        ...(state.workflowState.workpiece_state ?? {}),
      },
    }
  }
  publishWorkflowRuntimeState()
}

function recordRuntimeEvent(event) {
  try {
    state.workflowState = appendExecutionEvent(state.workflowState, createExecutionEvent({
      ...event,
      run_id: state.workflowState.run_id,
    }))
    publishWorkflowRuntimeState()
  } catch (error) {
    console.warn('Workflow runtime event recording failed', error)
  }
}

function currentWorkpieceStateSnapshot() {
  const virtualNodes = state.nodes.filter((node) => node.type === 'virtual' && node.data)
  const latest = virtualNodes[virtualNodes.length - 1]
  return latest ? { source_node_id: latest.id, result_type: latest.data?.type ?? null } : {}
}

function previewRuntimeNodeDisplayLabel(nodeId, fallback) {
  const node = findNode(nodeId)
  if (node) return workflowNodeDisplayLabel(node)
  return fallback ?? shortPreviewNodeLabel(nodeId)
}

function currentPreviewRuntimeStatus() {
  const widgetStatus = state.virtualMachining?.runtimeStatus?.() ?? {}
  const base = state.previewRuntimeStatus ?? {}
  const runtimeUnstable = widgetStatus.runtime_unstable === true || base.status === 'runtime_unstable'
  const reloading = base.status === 'reloading'
  const busy = state.virtualPreviewInFlight || widgetStatus.loading === true || base.status === 'busy'
  const persistedStatus = base.status === 'ready_for_next_preview' ? 'preview_requestable' : base.status
  const status = reloading ? 'reloading' : (runtimeUnstable ? 'runtime_unstable' : (busy ? 'busy' : (persistedStatus ?? 'preview_requestable')))
  const frontendCommandAllowed = !runtimeUnstable
    && !busy
    && !reloading
    && widgetStatus.safe_to_preview !== false
    && base.safe_to_preview !== false
  return {
    ...base,
    node_short_label: previewRuntimeNodeDisplayLabel(
      base.node_id ?? base.virtual_node_id,
      base.node_display_label ?? base.node_short_label,
    ),
    frontend_command_allowed: frontendCommandAllowed,
    status,
    safe_to_preview: frontendCommandAllowed,
    unity_idle: 'unconfirmed',
    widget_runtime: widgetStatus,
    updated_at: base.updated_at ?? null,
  }
}

function updatePreviewRuntimeStatus(patch) {
  const widgetStatus = state.virtualMachining?.runtimeStatus?.() ?? {}
  state.previewRuntimeStatus = {
    ...(state.previewRuntimeStatus ?? {}),
    ...patch,
    widget_runtime: widgetStatus,
    updated_at: new Date().toISOString(),
  }
  state.workflowState = {
    ...state.workflowState,
    preview_runtime_status: currentPreviewRuntimeStatus(),
  }
}
function renderPreviewRuntimeStatus(status = currentPreviewRuntimeStatus()) {
  const label = previewRuntimeStatusLabel(status, t)
  if (elements.virtualMachiningStatus) elements.virtualMachiningStatus.textContent = label
  renderVirtualDockControls(status)
  renderVirtualDockContext()
}

function renderSelectedVirtualPreviewRuntimeStatus(status = currentPreviewRuntimeStatus()) {
  if (!elements.graphStatus) return
  const selected = selectedNode()
  if (!selected || selected.type !== 'virtual') {
    if (elements.graphStatus.dataset.runtimePreviewStatus === 'true') {
      elements.graphStatus.textContent = t('status.ready')
      delete elements.graphStatus.dataset.runtimePreviewStatus
      document.body.dataset.status = 'ready'
    }
    renderVirtualDockControls(status)
    return
  }
  elements.graphStatus.textContent = previewRuntimeStatusLabel(status, t)
  elements.graphStatus.dataset.runtimePreviewStatus = 'true'
  document.body.dataset.status = previewRuntimeStatusTone(status)
  renderVirtualDockControls(status)
}

function renderVirtualDockControls(status = currentPreviewRuntimeStatus()) {
  const selected = selectedNode()
  const isVirtual = selected?.type === 'virtual'
  const session = isVirtual ? latestVisualizationSessionForNode(state.workflowState, selected.id) : null
  const capturedArtifact = isVirtual ? latestTriDexelArtifactForNode(selected.id) : null
  const points = session?.unity_payload?.points ?? selected?.data?.wallErrorPoints ?? []
  const wallErrorReady = Boolean(session) && points.some((point) => Number.isFinite(Number(point.error)))
  const busy = state.virtualPreviewInFlight || status.status === 'busy' || status.status === 'reloading'
  const runtimeUnstable = status.status === 'runtime_unstable'
  const previewPermitted = frontendPreviewCommandAllowed(status)
  const previewBlocked = busy || runtimeUnstable || !previewPermitted
  const technicalShortcutPlan = createTechnicalPreviewPlan({
    bridgeMode: state.virtualMachining?.previewBridgeInfo?.().mode ?? 'legacy',
    guard: {
      allowed: isVirtual && previewPermitted && !busy && !runtimeUnstable,
      reason: runtimeUnstable
        ? 'runtime-unstable'
        : (busy ? 'preview-in-flight' : (!previewPermitted ? 'preview-permission-unconfirmed' : 'preview-guard-rejected')),
    },
    latestPrediction: { available: wallErrorReady },
  })

  setButtonDisabled(elements.runTechnicalPreviewShortcut, !technicalShortcutPlan.allowed)
  setButtonDisabled(elements.reloadVirtualRuntime, !state.virtualMachining || (busy && !runtimeUnstable))
  setButtonDisabled(elements.resetVirtualScene, !state.virtualMachining || busy || runtimeUnstable)
  setButtonDisabled(elements.exportTriDexelImage, !capturedArtifact || busy)
}

function setButtonDisabled(button, disabled) {
  if (button) button.disabled = Boolean(disabled)
}

function publishWorkflowRuntimeState() {
  const previewRuntimeStatus = currentPreviewRuntimeStatus()
  const exported = {
    ...exportWorkflowState(state.workflowState),
    preview_runtime_status: previewRuntimeStatus,
    virtual_node_runtime_parameters: virtualNodeRuntimeParameterViews(),
  }
  if (typeof window !== 'undefined') window.workflowRuntimeState = exported
  renderPreviewRuntimeStatus(previewRuntimeStatus)
  renderSelectedVirtualPreviewRuntimeStatus(previewRuntimeStatus)
  renderEventLog(exported.event_log ?? [])
  renderDataflowStateView(exported)
  renderUnityDiagnosticsView(previewRuntimeStatus)
  saveLatestSnapshotToLocalStorage()
}

function refreshLocalizedRuntimeViews() {
  const previewRuntimeStatus = currentPreviewRuntimeStatus()
  const exported = {
    ...exportWorkflowState(state.workflowState),
    preview_runtime_status: previewRuntimeStatus,
    virtual_node_runtime_parameters: virtualNodeRuntimeParameterViews(),
  }
  renderPreviewRuntimeStatus(previewRuntimeStatus)
  renderSelectedVirtualPreviewRuntimeStatus(previewRuntimeStatus)
  renderEventLog(exported.event_log ?? [])
  renderDataflowStateView(exported)
  renderUnityDiagnosticsView(previewRuntimeStatus)
}

function virtualNodeRuntimeParameterViews() {
  return Object.fromEntries(
    state.nodes
      .filter((node) => node.type === 'virtual')
      .map((node) => [node.id, virtualNodeRuntimeParameterView(node, state.workflowState)]),
  )
}

function currentRunSnapshot() {
  return createRunSnapshot({
    appVersion: 'workflow-platform-frontend',
    edges: state.edges,
    nodes: state.nodes,
    runMode: state.workflowState?.run_mode ?? RUN_MODES.RUN_ALL,
    runtimeVersion: 'workflow-runtime-v0',
    selectedNodeId: state.selectedNodeId,
    workflowState: state.workflowState,
  })
}

function exportCurrentRunSnapshot() {
  const snapshot = currentRunSnapshot()
  const json = JSON.stringify(snapshot, null, 2)
  const filename = `${snapshot.workflow_state?.run_id ?? 'workflow-run'}-snapshot.json`
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
  setStatus(t('status.snapshotExported'), 'done')
}

async function exportTriDexelImageForSelectedNode() {
  const node = selectedNode()
  if (!node || node.type !== 'virtual') {
    setStatus('Select a Virtual Machining node before exporting TriDexel.', 'error')
    return
  }

  const latestArtifact = latestTriDexelArtifactForNode(node.id)
  if (latestArtifact?.data_base64) {
    downloadTriDexelArtifact(latestArtifact)
    setStatus(`TriDexel artifact exported: ${latestArtifact.artifact_id}`, 'done')
    return
  }
  setStatus('No captured TriDexel artifact is available. Run the preview process and wait for its machining-completed callback before exporting.', 'error')
}

function latestTriDexelArtifactForNode(nodeId) {
  return findGeometryArtifactsForNode(state.workflowState, nodeId)
    .filter((artifact) => artifact.artifact_type === 'tridexel_image' && artifact.data_base64)
    .at(-1) ?? null
}

function downloadTriDexelArtifact(artifact) {
  const payload = {
    artifact_id: artifact.artifact_id,
    artifact_type: artifact.artifact_type,
    created_at: artifact.created_at,
    derived_fields: artifact.derived_fields,
    format: artifact.format,
    geometry_metadata: artifact.geometry_metadata,
    run_id: artifact.run_id,
    schema_version: 'workflow-tridexel-image-export.v0',
    source_node_id: artifact.source_node_id,
    source_node_label: artifact.source_node_label,
    source_result_version_id: artifact.source_result_version_id,
    source_visualization_session_id: artifact.source_visualization_session_id,
    summary: artifact.summary,
    triDexelImageBase64: artifact.data_base64,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${artifact.artifact_id ?? 'tridexel'}-tridexel.json`
  link.click()
  URL.revokeObjectURL(url)
}

async function importTriDexelArtifactFromFile(fileInput, options = {}) {
  const file = fileInput?.files?.[0]
  if (!file) return
  try {
    const artifact = importTriDexelArtifactPayload(JSON.parse(await file.text()), {
      fileName: file.name,
      targetNode: options.targetNode ?? selectedNode(),
    })
    setStatus(`TriDexel artifact imported: ${artifact.artifact_id}`, 'done')
  } catch (error) {
    setStatus(errorMessage(error, 'TriDexel artifact import failed'), 'error')
  } finally {
    if (fileInput) fileInput.value = ''
  }
}

function importTriDexelArtifactPayload(payload, options = {}) {
  const artifact = createGeometryArtifactFromTriDexelImport(payload, {
    file_name: options.fileName,
  })
  if (!artifact.data_base64) throw new Error('TriDexel artifact import requires triDexelImageBase64.')

  state.workflowState = addGeometryArtifact(state.workflowState, artifact)

  const targetNode = options.targetNode?.type === 'virtual' ? options.targetNode : null
  if (targetNode) {
    targetNode.params = normalizeVirtualMachiningParams({
      ...targetNode.params,
      workpiece_source: {
        file_name: options.fileName ?? artifact.data_ref?.imported_file_name ?? null,
        geometry_artifact_id: artifact.artifact_id,
        mode: 'file',
        upstream_virtual_node_id: null,
      },
    })
    state.workflowState = {
      ...state.workflowState,
      active_geometry_artifact_refs: {
        ...(state.workflowState.active_geometry_artifact_refs ?? {}),
        [targetNode.id]: artifact.artifact_id,
      },
    }
  }

  recordRuntimeEvent(createGeometryArtifactEvent('geometry_artifact_imported', {
    artifact_id: artifact.artifact_id,
    consumer_node_id: targetNode?.id ?? null,
    run_id: state.workflowState.run_id,
    source_node_id: artifact.source_node_id,
    source_result_version_id: artifact.source_result_version_id,
    source_visualization_session_id: artifact.source_visualization_session_id,
  }))
  publishWorkflowRuntimeState()
  renderGraph()
  if (elements.nodeDialog.open) renderDialogContent()
  return artifact
}

async function importRunSnapshotFromFile() {
  const file = elements.snapshotImportFile?.files?.[0]
  if (!file) return
  try {
    const restored = restoreRunSnapshot(await file.text())
    restoreRuntimeSnapshot(restored)
    setStatus(t('status.snapshotImported'), 'done')
  } catch (error) {
    setStatus(`${t('status.snapshotImportFailed')}: ${errorMessage(error, 'invalid snapshot')}`, 'error')
  } finally {
    if (elements.snapshotImportFile) elements.snapshotImportFile.value = ''
  }
}

function restoreRuntimeSnapshot(restored) {
  const interruptedPreview = state.virtualPreviewInFlight || Boolean(state.pendingGeometryCaptureSessionId)
  if (interruptedPreview) {
    const reason = 'Snapshot import interrupted an active Unity preview.'
    invalidateCurrentVisualizationPreview(new Error(reason))
    state.virtualMachining?.quarantineRuntime?.(reason)
  }
  state.nodes = restored.nodes
  state.edges = restored.edges
  state.idCounter = rebaseWorkflowNodeIdCounter(state.nodes, state.idCounter)
  state.selectedNodeId = restored.selectedNodeId
  state.workflowState = {
    ...restored.workflowState,
    run_mode: restored.runMode ?? restored.workflowState?.run_mode ?? RUN_MODES.RESUME_FROM_SNAPSHOT,
  }
  state.connectingFrom = null
  state.editorView = { kind: 'canvas' }
  state.pendingGeometryCaptureSessionId = null
  state.pendingTriDexelExportDownload = false
  state.preparedVirtualSceneSessionId = null
  state.previewRuntimeStatus = state.workflowState.preview_runtime_status ?? {
    current_session_id: null,
    last_runtime_warning: null,
    node_short_label: null,
    requires_rerun_node_id: null,
    safe_to_preview: true,
    status: 'preview_requestable',
  }
  state.technicalPreviewShortcut = null
  state.virtualPreviewInFlight = false
  state.nodes
    .filter((node) => node.type === 'virtual')
    .forEach((node) => {
      node.params = normalizeVirtualMachiningParams(node.params)
      captureVirtualProcessBase(node)
      node.virtualSceneReady = false
  })
  publishWorkflowRuntimeState()
  renderActiveEditor()
}

function renderEventLog(events = []) {
  if (!elements.eventLogList || !elements.eventLogCount) return
  const archivedRuns = state.workflowState?.run_history?.length ?? 0
  elements.eventLogCount.textContent = archivedRuns
    ? formatTranslation('runtime.eventCountArchived', { archived: archivedRuns, count: events.length })
    : formatTranslation('runtime.eventCount', { count: events.length })
  elements.eventLogList.innerHTML = events.length
    ? events.slice(-80).map((event) => {
      const meta = eventLogMeta(event)
      return `
      <li>
        <strong>${escapeHtml(event.event_type ?? t('runtime.eventUnknown'))}</strong>
        <span>${escapeHtml(event.node_id ?? '-')}</span>
        <time>${escapeHtml(event.timestamp ?? '')}</time>
        <p>${escapeHtml(event.summary ?? '')}</p>
        ${meta ? `<small>${escapeHtml(meta)}</small>` : ''}
      </li>
    `}).join('')
    : `<li class="empty-event">${escapeHtml(t('runtime.eventEmpty'))}</li>`
}

function renderDataflowStateView(runtimeState = exportWorkflowState(state.workflowState)) {
  if (!elements.dataflowStateContent || !elements.dataflowStateSummary) return
  const baseVersions = runtimeState.parameter_base_versions ?? []
  const patches = runtimeState.parameter_patches ?? []
  const resultVersions = runtimeState.node_result_versions ?? []
  const geometryArtifacts = runtimeState.geometry_artifacts ?? []
  const staleResults = resultVersions.filter((result) => result?.stale).length
  const activeGeometryRefs = Object.keys(runtimeState.active_geometry_artifact_refs ?? {})
  elements.dataflowStateSummary.textContent = formatTranslation('dataflow.summary', {
    bases: baseVersions.length,
    patches: patches.length,
    results: resultVersions.length,
  })
  elements.dataflowStateContent.innerHTML = [
    stateSummaryCard(t('dataflow.parameterBases'), baseVersions.length, latestRecordLabel(baseVersions, 'base_version_id')),
    stateSummaryCard(t('dataflow.parameterPatches'), patches.length, latestRecordLabel(patches, 'patch_id')),
    stateSummaryCard(t('dataflow.resultVersions'), resultVersions.length, formatTranslation('dataflow.stale', { count: staleResults })),
    stateSummaryCard(t('dataflow.geometryArtifacts'), geometryArtifacts.length, formatTranslation('dataflow.activeRefs', { count: activeGeometryRefs.length })),
  ].join('')
}

function renderUnityDiagnosticsView(status = currentPreviewRuntimeStatus()) {
  if (!elements.unityDiagnosticsContent || !elements.unityDiagnosticsSummary) return
  const presentation = createDiagnosticsPresentation({
    previewRuntimeStatus: status,
    technicalPreviewShortcut: state.technicalPreviewShortcut,
    workflowState: state.workflowState,
  })
  const visibleItems = filterDiagnosticItems(presentation.items, state.diagnosticFilters)
  const { errorCount, warningCount } = presentation.summary
  elements.unityDiagnosticsSummary.textContent = errorCount || warningCount
    ? `${errorCount} ${t('diagnostics.severity.error')} · ${warningCount} ${t('diagnostics.severity.warning')}`
    : t('diagnostics.noErrorsOrWarnings')
  const pendingCapture = state.pendingGeometryCaptureSessionId
    ?? (state.pendingTriDexelExportDownload ? t('diagnostics.exportRequested') : null)
  const runtimeWarning = String(status.last_runtime_warning ?? '').trim()
  const summaryCards = [
    stateSummaryCard(
      t('diagnostics.runtimeStatus'),
      previewRuntimeStatusLabel(status, t),
    ),
    stateSummaryCard(
      t('diagnostics.commandAvailability'),
      t(frontendPreviewCommandAllowed(status) ? 'field.yes' : 'field.no'),
    ),
    stateSummaryCard(
      t('diagnostics.unityIdle'),
      unityIdleStatusLabel(status.unity_idle),
    ),
    ...(pendingCapture ? [stateSummaryCard(t('diagnostics.pendingCapture'), pendingCapture)] : []),
    ...(runtimeWarning ? [stateSummaryCard(t('diagnostics.runtimeWarning'), runtimeWarning)] : []),
  ]
  elements.unityDiagnosticsContent.innerHTML = `
    <div class="diagnostics-toolbar" aria-label="${escapeHtml(t('bottom.unityDiagnostics'))}">
      <label>
        <span>${escapeHtml(t('diagnostics.filterSource'))}</span>
        <select data-diagnostic-filter="source">
          ${diagnosticFilterOptionHtml(DIAGNOSTIC_SOURCES, 'diagnostics.source', state.diagnosticFilters.source)}
        </select>
      </label>
      <label>
        <span>${escapeHtml(t('diagnostics.filterSeverity'))}</span>
        <select data-diagnostic-filter="severity">
          ${diagnosticFilterOptionHtml(DIAGNOSTIC_SEVERITIES, 'diagnostics.severity', state.diagnosticFilters.severity)}
        </select>
      </label>
    </div>
    <div class="state-summary-grid diagnostics-summary-grid">
      ${summaryCards.join('')}
    </div>
    <ol class="diagnostic-item-list">
      ${visibleItems.length
        ? visibleItems.map(diagnosticItemHtml).join('')
        : `<li class="diagnostic-empty">${escapeHtml(t('diagnostics.empty'))}</li>`}
    </ol>
  `
  bindDiagnosticControls(status)
}

function unityIdleStatusLabel(value) {
  if (value === 'unconfirmed') return t('diagnostics.unityIdleUnconfirmed')
  return value ?? t('diagnostics.unknown')
}

function diagnosticFilterOptionHtml(values, translationPrefix, selectedValue) {
  return values.map((value) => {
    const selected = value === selectedValue ? ' selected' : ''
    return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(t(`${translationPrefix}.${value}`))}</option>`
  }).join('')
}

function diagnosticItemHtml(item) {
  const actions = []
  if (item.target.canvas) actions.push(diagnosticJumpButtonHtml('canvas', item.nodeId))
  if (item.target.inspector) actions.push(diagnosticJumpButtonHtml('inspector', item.nodeId))
  if (item.target.unity) actions.push(diagnosticJumpButtonHtml('unity', item.nodeId))
  return `
    <li class="diagnostic-item" data-severity="${escapeHtml(item.severity)}" data-source="${escapeHtml(item.source)}">
      <div class="diagnostic-item-main">
        <span class="diagnostic-item-source">${escapeHtml(t(`diagnostics.source.${item.source}`))}</span>
        <strong>${escapeHtml(t(`diagnostics.item.${item.titleCode}`))}</strong>
        <small>${escapeHtml(item.detail ?? '--')}</small>
      </div>
      <div class="diagnostic-item-actions">${actions.join('')}</div>
    </li>
  `
}

function diagnosticJumpButtonHtml(target, nodeId) {
  return `<button class="secondary diagnostic-jump" type="button" data-diagnostic-jump="${escapeHtml(target)}" data-node-id="${escapeHtml(nodeId ?? '')}">${escapeHtml(t(`diagnostics.jump.${target}`))}</button>`
}

function bindDiagnosticControls(status) {
  elements.unityDiagnosticsContent.querySelectorAll('[data-diagnostic-filter]').forEach((control) => {
    control.addEventListener('change', () => {
      const filterName = control.dataset.diagnosticFilter
      if (!['source', 'severity'].includes(filterName)) return
      state.diagnosticFilters = {
        ...state.diagnosticFilters,
        [filterName]: control.value,
      }
      renderUnityDiagnosticsView(status)
    })
  })
  elements.unityDiagnosticsContent.querySelectorAll('[data-diagnostic-jump]').forEach((button) => {
    button.addEventListener('click', () => {
      jumpToDiagnosticTarget(button.dataset.diagnosticJump, button.dataset.nodeId || null)
    })
  })
}

function jumpToDiagnosticTarget(target, nodeId) {
  if (nodeId && findNode(nodeId)) {
    state.editorView = { kind: 'canvas' }
    selectNode(nodeId, { rerender: false })
  }
  if (target === 'inspector') {
    toggleBottomPanel(false)
    selectBottomPanel('inspector')
  }
  renderActiveEditor()
  if (target === 'unity') elements.virtualMachiningCanvas?.focus?.()
}

function stateSummaryCard(label, value, detail = '') {
  const valueText = String(value ?? '--')
  const detailText = detail ? String(detail) : ''
  const title = [label, valueText, detailText].filter(Boolean).join(' | ')
  return '<article class="state-card" title="' + escapeHtml(title) + '">'
    + '<span>' + escapeHtml(label) + '</span>'
    + '<strong>' + escapeHtml(valueText) + '</strong>'
    + (detailText ? '<small>' + escapeHtml(detailText) + '</small>' : '')
    + '</article>'
}

function latestRecordLabel(records, idField) {
  const latest = records[records.length - 1]
  return latest?.[idField] ?? t('dataflow.none')
}
function eventLogMeta(event) {
  const payload = event.payload ?? {}
  const parts = []
  const detail = (key, value) => `${t(`runtime.meta.${key}`)}=${value}`
  if (event.event_sequence) parts.push(`#${event.event_sequence}`)
  if (event.result_version_id) parts.push(detail('result', event.result_version_id))
  if (payload.visualization_session_id) parts.push(detail('preview', payload.visualization_session_id))
  if (payload.artifact_id) parts.push(detail('artifact', payload.artifact_id))
  if (payload.geometry_artifact_id) parts.push(detail('geometry', payload.geometry_artifact_id))
  if (payload.node_display_label) parts.push(detail('label', payload.node_display_label))
  if (payload.stale !== undefined) parts.push(detail('stale', t(payload.stale ? 'field.yes' : 'field.no')))
  if (payload.stale_reason) parts.push(detail('reason', payload.stale_reason))
  if (event.skip_reason) parts.push(detail('skip', event.skip_reason))
  if (event.base_version_after) parts.push(detail('base', event.base_version_after))
  if (event.patch_ids?.length) parts.push(detail('patch', event.patch_ids.join(',')))
  if (payload.input_fingerprint_summary?.block_id) parts.push(detail('block', payload.input_fingerprint_summary.block_id))
  return parts.join(' | ')
}

function markWorkflowResultsStale(nodeIds, reason) {
  state.workflowState = markNodeAndDirectDownstreamResultsStale(
    state.workflowState,
    nodeIds,
    state.edges,
    reason,
  )
  publishWorkflowRuntimeState()
}

function markDirectDownstreamResultsStale(nodeId, reason) {
  const downstreamIds = state.edges
    .filter((edge) => edge.from === nodeId)
    .map((edge) => edge.to)
  if (!downstreamIds.length) return
  state.workflowState = markNodeAndDirectDownstreamResultsStale(
    state.workflowState,
    downstreamIds,
    [],
    reason,
  )
}

function staleRelevantNodeSnapshot(node) {
  return {
    data: clone(node.data ?? null),
    files: Object.keys(node.files ?? {}).sort().reduce((next, key) => {
      const file = node.files[key]
      next[key] = file ? { name: file.name, size: file.size, type: file.type } : null
      return next
    }, {}),
    logicKind: node.logicKind ?? null,
    params: clone(node.params ?? {}),
    processKind: node.processKind ?? null,
    type: node.type ?? null,
  }
}

function stableJson(value) {
  return JSON.stringify(sortJsonValue(value))
}

function sortJsonValue(value) {
  if (Array.isArray(value)) return value.map(sortJsonValue)
  if (!value || typeof value !== 'object') return value
  return Object.keys(value).sort().reduce((next, key) => {
    const item = value[key]
    if (item !== undefined) next[key] = sortJsonValue(item)
    return next
  }, {})
}

function saveLatestSnapshotToLocalStorage() {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem('workflow-latest-run-snapshot', JSON.stringify(currentRunSnapshot()))
  } catch (error) {
    console.warn('Snapshot localStorage save failed', error)
  }
}

async function runProcessNode(node) {
  if (node.processKind === 'wall-thickness-compensation') {
    await runWallCompensationNode(node)
    return
  }
  await runArpplNode(node)
}

async function runWallCompensationNode(node) {
  const points = wallErrorPointsForProcess(node)
  if (!points.length) throw new Error('Wall error points are required.')
  const payload = {
    method: node.params.method,
    model_version: node.params.model_version,
    points,
    radial_depth: numberValue(node.params.radial_depth, 1),
  }
  if (node.params.method === 'stiffness_based') {
    const referenceAverageStiffness = numberOrNull(node.params.reference_average_stiffness)
    const millingAverageStiffness = numberOrNull(node.params.milling_average_stiffness)
    if (referenceAverageStiffness == null || millingAverageStiffness == null) {
      throw new Error('reference_average_stiffness and milling_average_stiffness are required for stiffness_based compensation.')
    }
    payload.reference_average_stiffness = referenceAverageStiffness
    payload.milling_average_stiffness = millingAverageStiffness
  }
  let body
  try {
    const response = await fetch(`${normalizeApiBase(node.apiBase)}/workflow/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        node_id: node.manifest?.id ?? 'wall-thickness-compensation',
        trace_id: `platform-${Date.now()}`,
        payload,
      }),
    })
    body = await parseJsonResponse(response)
  } catch (error) {
    body = localCompensationWorkflow(node, points, error)
  }
  body = normalizeCompensationWorkflowResponse(body)
  node.lastResponse = body
  node.data = {
    plan: body.result?.compensation_plan,
    result: body.result,
    type: 'compensation_plan',
  }
  state.lastResponse = body
}

function localCompensationWorkflow(node, points, sourceError) {
  const radialDepth = numberValue(node.params.radial_depth, 1)
  const errors = points.map((point) => Number(point.error)).filter(Number.isFinite)
  const averageError = average(errors) ?? 0
  let suggestion
  if (node.params.method === 'mirror') {
    suggestion = averageError
  } else {
    const denominator = Math.abs(radialDepth - averageError) < 1e-12 ? radialDepth : radialDepth - averageError
    const multiplier = radialDepth / denominator
    if (node.params.method === 'first_order') {
      suggestion = multiplier * averageError
    } else {
      const referenceAverageStiffness = numberOrNull(node.params.reference_average_stiffness)
      const millingAverageStiffness = numberOrNull(node.params.milling_average_stiffness)
      if (referenceAverageStiffness == null || millingAverageStiffness == null) {
        throw new Error('reference_average_stiffness and milling_average_stiffness are required for stiffness_based compensation.')
      }
      const correctionDenominator = 1 - referenceAverageStiffness / millingAverageStiffness + multiplier
      suggestion = Math.abs(correctionDenominator) < 1e-12 ? averageError : (multiplier / correctionDenominator) * averageError
    }
  }
  return {
    mode: 'local-fallback',
    node_id: node.manifest?.id ?? 'wall-thickness-compensation',
    result: {
      average_error: averageError,
      compensation_plan: {
        contract_version: '1.0',
        delta_radial_depth: suggestion,
        method: node.params.method,
        source_error_summary: {
          average_error: averageError,
          point_count: points.length,
        },
        source_process_id: 'wall-thickness-compensation',
        type: 'machining_compensation_plan',
      },
      message: `local fallback suggestion: ${errorMessage(sourceError, 'backend unavailable')}`,
      method: node.params.method,
      point_count: points.length,
      suggestion_value: suggestion,
    },
    status: 'succeeded',
    trace_id: `platform-${Date.now()}`,
  }
}

async function runArpplNode(node) {
  const input = groupInput(node.groupId)
  const body = input?.files?.source && input?.files?.target
    ? await runArpplFileWorkflow(node, input)
    : await runArpplJsonWorkflow(node)
  node.lastResponse = compactWorkflowBody(body)
  node.data = {
    result: node.lastResponse.result,
    type: 'pose',
  }
  state.lastResponse = node.lastResponse
}

async function runArpplFileWorkflow(node, input) {
  const traceId = `platform-${Date.now()}`
  const apiBase = normalizeApiBase(node.apiBase)
  const form = buildArpplFileForm(node, input, traceId)

  if (node.params.persistRecord) {
    const response = await fetch(`${apiBase}/register-files`, { method: 'POST', body: form })
    const result = await parseJsonResponse(response)
    return {
      mode: 'saved-record',
      node_id: node.manifest?.id ?? 'arppl-process-a',
      result,
      status: 'succeeded',
      trace_id: traceId,
    }
  }

  let response = await fetch(`${apiBase}/workflow/run-files`, { method: 'POST', body: form })
  if (response.status === 404 || response.status === 405) {
    response = await fetch(`${apiBase}/register-files`, { method: 'POST', body: form })
    const result = await parseJsonResponse(response)
    return {
      mode: 'fallback-record',
      node_id: node.manifest?.id ?? 'arppl-process-a',
      result,
      status: 'succeeded',
      trace_id: traceId,
    }
  }
  return parseJsonResponse(response)
}

async function runArpplJsonWorkflow(node) {
  const response = await fetch(`${normalizeApiBase(node.apiBase)}/workflow/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      node_id: node.manifest?.id ?? 'arppl-process-a',
      trace_id: `platform-${Date.now()}`,
      payload: {
        alpha: node.params.alpha.trim() || '-inf',
        max_inner: integerValue(node.params.max_inner, 1),
        max_outer: integerValue(node.params.max_outer, 1),
        return_points: false,
        source_points: [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
        target_normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1]],
        target_points: [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
        u: numberValue(node.params.u, 0.001),
        value_n: numberOrNull(node.params.lower_tol),
        value_p: numberOrNull(node.params.upper_tol),
      },
    }),
  })
  return parseJsonResponse(response)
}

async function runVirtualMachiningNode(node) {
  const initialRequest = buildVirtualPredictionRequest(node.params)
  const authoredThicknessSemantics = node.params.thickness_semantics ?? node.params.thicknessSemantics ?? {}
  const geometryResolution = resolveGeometryArtifactForVirtualNode(state.workflowState, node)
  if (!geometryResolution.ok) throw new Error(geometryResolution.message)
  const artifactWorkpiece = workpieceDimensionsFromGeometryArtifact(geometryResolution.artifact)
  if (artifactWorkpiece) initialRequest.workpiece = artifactWorkpiece
  const geometryThicknessField = geometryResolution.artifact
    ? deriveCurrentThicknessFieldFromTriDexelArtifact(geometryResolution.artifact)
    : null
  if (geometryThicknessField && !geometryThicknessField.ok) {
    recordRuntimeEvent(createGeometryArtifactEvent('current_thickness_field_parse_failed', {
      artifact_id: geometryResolution.artifact.artifact_id,
      consumer_node_id: node.id,
      error: geometryThicknessField.message,
      run_id: state.workflowState.run_id,
      source_node_id: geometryResolution.artifact.source_node_id,
      source_result_version_id: geometryResolution.artifact.source_result_version_id,
      source_visualization_session_id: geometryResolution.artifact.source_visualization_session_id,
    }))
    throw new Error(geometryThicknessField.message)
  }
  if (geometryThicknessField?.ok) {
    recordRuntimeEvent(createGeometryArtifactEvent('current_thickness_field_derived', {
      artifact_id: geometryResolution.artifact.artifact_id,
      consumer_node_id: node.id,
      field_summary: geometryThicknessField.field.summary,
      run_id: state.workflowState.run_id,
      source_node_id: geometryResolution.artifact.source_node_id,
      source_result_version_id: geometryResolution.artifact.source_result_version_id,
      source_visualization_session_id: geometryResolution.artifact.source_visualization_session_id,
    }))
  }
  const thicknessSemanticsConfig = {
    ...authoredThicknessSemantics,
    compensation_value: node.params.compensation_value
      ?? node.params.compensationValue
      ?? authoredThicknessSemantics.compensation_value
      ?? authoredThicknessSemantics.compensationValue,
    current_thickness_field: geometryThicknessField?.field
      ?? node.params.current_thickness_field
      ?? node.params.currentThicknessField
      ?? authoredThicknessSemantics.current_thickness_field
      ?? authoredThicknessSemantics.currentThicknessField,
    design_surface_thickness: node.params.design_surface_thickness
      ?? node.params.designSurfaceThickness
      ?? authoredThicknessSemantics.design_surface_thickness
      ?? authoredThicknessSemantics.designSurfaceThickness,
    execution_surface_thickness: node.params.execution_surface_thickness
      ?? node.params.executionSurfaceThickness
      ?? authoredThicknessSemantics.execution_surface_thickness
      ?? authoredThicknessSemantics.executionSurfaceThickness,
  }
  const thicknessSemantics = buildThicknessSemanticsForPrediction({
    design_process: node.processParameterBase ?? node.params.process,
    key_points: initialRequest.key_points,
    process: initialRequest.process,
    thickness_semantics: thicknessSemanticsConfig,
    workpiece: initialRequest.workpiece,
  })
  const thicknessValidation = validateThicknessSemanticsForPrediction(thicknessSemantics, {
    tool: initialRequest.tool,
  })
  if (!thicknessValidation.ok) throw new Error(thicknessValidation.message)
  const request = requestWithCompatibleRadialDepth(initialRequest, thicknessSemantics)
  const scenePayload = {
    source: 'workflow_platform',
    type: 'virtual_machining_scene',
    geometry_artifact_id: geometryResolution.artifact?.artifact_id ?? null,
    thickness_semantics: thicknessSemantics,
    ...request,
    key_points: parseVirtualKeyPoints(node.params.key_points),
  }
  const unityMessages = ['prediction result available; execute the preview process to request Unity machining']
  node.virtualSceneReady = false
  state.preparedVirtualSceneSessionId = null

  let body
  const mode = 'virtual-machining-platform'
  try {
    const response = await fetch(`${normalizeApiBase(node.apiBase)}/prediction/wall-error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
    body = await parseJsonResponse(response)
  } catch (error) {
    const reason = errorMessage(error, 'prediction failed')
    throw new Error(`Virtual machining wall-error prediction failed. ${reason}`)
  }

  const rawPoints = body.points ?? []
  const points = postprocessWallErrorPointsForDesignSurface(rawPoints, thicknessSemantics)
  const designSurfaceSummary = summarizeDesignSurfaceError(points)
  const materialRemovalPreview = buildMaterialRemovalPreviewPayload(request, points, {
    geometry_metadata: geometryResolution.artifact?.geometry_metadata ?? null,
    source_node_id: node.id,
    toolpath: node.params.toolpath,
  })
  node.data = {
    materialRemovalPreview,
    rawWallErrorPoints: rawPoints,
    scenePayload,
    source: node.id,
    summary: body.summary,
    designSurfaceSummary,
    geometryArtifactId: geometryResolution.artifact?.artifact_id ?? null,
    thicknessSemantics,
    type: 'wall_error',
    wallErrorPoints: points,
  }
  node.lastResponse = {
    mode,
    node_id: node.id,
    result: {
      message: body.message,
      material_removal_preview: materialRemovalPreview,
      model_version: body.model_version ?? request.model_version,
      raw_points: rawPoints,
      points,
      scene_payload: scenePayload,
      geometry_artifact_id: geometryResolution.artifact?.artifact_id ?? null,
      design_surface_error_summary: designSurfaceSummary,
      summary: body.summary,
      thickness_semantics: thicknessSemantics,
      unity_messages: unityMessages,
    },
    status: 'succeeded',
    trace_id: `platform-${Date.now()}`,
  }
  state.lastResponse = node.lastResponse
}

function runnableNodesForSelection() {
  const selected = selectedNode()
  const component = selected ? connectedComponent(selected.id) : new Set(state.nodes.map((node) => node.id))
  return topologicalNodeOrder()
    .filter((node) => component.has(node.id))
    .filter((node) => node.type === 'virtual' || node.type === 'process' || isLogicNode(node))
}

function runnableNodesForMode(mode = RUN_MODES.RUN_ALL) {
  return executableNodesForRunMode({
    edges: state.edges,
    mode,
    nodes: state.nodes,
    selectedNodeId: state.selectedNodeId,
    workflowState: state.workflowState,
  })
}

function topologicalNodeOrder() {
  const ids = state.nodes.map((node) => node.id)
  const indegree = new Map(ids.map((id) => [id, 0]))
  state.edges.forEach((edge) => indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1))
  const queue = ids.filter((id) => indegree.get(id) === 0)
  const order = []
  while (queue.length) {
    const id = queue.shift()
    order.push(findNode(id))
    state.edges.filter((edge) => edge.from === id).forEach((edge) => {
      indegree.set(edge.to, (indegree.get(edge.to) ?? 0) - 1)
      if (indegree.get(edge.to) === 0) queue.push(edge.to)
    })
  }
  const orderedIds = new Set(order.filter(Boolean).map((node) => node.id))
  return [...order.filter(Boolean), ...state.nodes.filter((node) => !orderedIds.has(node.id))]
}

function connectedComponent(seedId) {
  const visited = new Set([seedId])
  const queue = [seedId]
  while (queue.length) {
    const id = queue.shift()
    state.edges.forEach((edge) => {
      if (edge.from === id && !visited.has(edge.to)) {
        visited.add(edge.to)
        queue.push(edge.to)
      }
      if (edge.to === id && !visited.has(edge.from)) {
        visited.add(edge.from)
        queue.push(edge.from)
      }
    })
  }
  return visited
}

async function handleFileSelection(nodeId, kind, input) {
  const node = findNode(nodeId)
  if (!node) return
  const process = groupProcess(node.groupId)
  if (process) process.params.visual_sample_size = valueFromInput('#dialogVisualSampleSize', process.params.visual_sample_size)
  const file = input.files?.[0] ?? null
  node.files[kind] = file
  node.geometry[kind] = null
  renderGraph()
  if (!file) {
    if (elements.nodeDialog.open) renderDialogContent()
    return
  }

  setStatus(t('status.geometry'), 'loading')
  try {
    node.geometry[kind] = await inspectPointCloudFile(file)
  } catch (error) {
    node.geometry[kind] = {
      error: errorMessage(error, 'geometry failed'),
      format: t('field.unknown'),
      name: file.name,
    }
  } finally {
    renderGraph()
    if (elements.nodeDialog.open && selectedNode()?.id === node.id) renderDialogContent()
    setStatus(t('status.ready'), 'ready')
  }
}

async function inspectPointCloudFile(file) {
  const text = await file.text()
  const lowerName = file.name.toLowerCase()
  if (lowerName.endsWith('.ply') || text.startsWith('ply')) return inspectPly(file, text)
  if (lowerName.endsWith('.obj') || /^v\s+/m.test(text)) return inspectObj(file, text)
  return {
    error: t('field.unknown'),
    format: t('field.unknown'),
    name: file.name,
    points: null,
  }
}

function inspectPly(file, text) {
  const headerEnd = text.indexOf('end_header')
  if (headerEnd < 0) return { error: 'Missing PLY header', format: 'PLY', name: file.name, points: null }

  const headerText = text.slice(0, headerEnd)
  const headerLines = headerText.split(/\r?\n/)
  const vertexMatch = headerText.match(/element\s+vertex\s+(\d+)/i)
  const vertexCount = vertexMatch ? Number.parseInt(vertexMatch[1], 10) : 0
  const ascii = /format\s+ascii/i.test(headerText)
  const properties = []
  let inVertex = false

  headerLines.forEach((line) => {
    const trimmed = line.trim()
    if (/^element\s+vertex\s+/i.test(trimmed)) {
      inVertex = true
      return
    }
    if (/^element\s+/i.test(trimmed)) inVertex = false
    if (inVertex && /^property\s+/i.test(trimmed)) {
      const parts = trimmed.split(/\s+/)
      properties.push(parts[parts.length - 1])
    }
  })

  const summary = {
    bbox: null,
    format: ascii ? 'PLY ASCII' : 'PLY Binary',
    hasNormals: ['nx', 'ny', 'nz'].every((name) => properties.includes(name)),
    name: file.name,
    points: vertexCount || null,
  }
  if (!ascii) return summary

  const lineEnd = text.indexOf('\n', headerEnd)
  const dataLines = text.slice(lineEnd + 1).split(/\r?\n/)
  const xIndex = properties.indexOf('x')
  const yIndex = properties.indexOf('y')
  const zIndex = properties.indexOf('z')
  if (xIndex < 0 || yIndex < 0 || zIndex < 0) return summary

  let parsed = 0
  for (let index = 0; index < dataLines.length && (!vertexCount || parsed < vertexCount); index += 1) {
    const parts = dataLines[index].trim().split(/\s+/)
    if (parts.length <= Math.max(xIndex, yIndex, zIndex)) continue
    const point = [Number(parts[xIndex]), Number(parts[yIndex]), Number(parts[zIndex])]
    if (point.every(Number.isFinite)) {
      summary.bbox = extendBounds(summary.bbox, point)
      parsed += 1
    }
  }
  summary.points = vertexCount || parsed
  summary.parsedPoints = parsed
  return summary
}

function inspectObj(file, text) {
  const summary = { bbox: null, format: 'OBJ', hasNormals: false, name: file.name, points: 0 }
  text.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('v ')) {
      const parts = trimmed.split(/\s+/)
      const point = [Number(parts[1]), Number(parts[2]), Number(parts[3])]
      if (point.every(Number.isFinite)) {
        summary.points += 1
        summary.bbox = extendBounds(summary.bbox, point)
      }
    } else if (trimmed.startsWith('vn ')) {
      summary.hasNormals = true
    }
  })
  return summary
}

async function readTextFile(file) {
  const buffer = await file.arrayBuffer()
  for (const encoding of ['utf-8', 'gbk']) {
    try {
      return new TextDecoder(encoding, { fatal: true }).decode(buffer)
    } catch (error) {
      // Try the next common stiffness file encoding.
    }
  }
  return new TextDecoder().decode(buffer)
}

function parseStiffnessKeyPoints(text) {
  const rawLines = text.split(/\r?\n/)
  const matrices = []
  let currentMatrix = []

  rawLines.forEach((rawLine, rawIndex) => {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) {
      if (currentMatrix.length) {
        matrices.push(currentMatrix)
        currentMatrix = []
      }
      return
    }
    currentMatrix.push(parseMatrixRow(line, rawIndex + 1))
  })

  if (currentMatrix.length) matrices.push(currentMatrix)
  if (!matrices.length) throw new Error('刚度文件为空。')

  const rowCount = matrices[0].length
  const colCount = matrices[0][0]?.length ?? 0
  if (!rowCount || !colCount) throw new Error('\u521a\u5ea6\u77e9\u9635\u81f3\u5c11\u9700\u8981 1 \u884c 1 \u5217\u3002')

  matrices.forEach((matrix, matrixIndex) => {
    if (matrix.length !== rowCount) throw new Error(`\u7b2c ${matrixIndex + 1} \u4e2a\u521a\u5ea6\u77e9\u9635\u884c\u6570\u4e0d\u4e00\u81f4\u3002`)
    matrix.forEach((row, rowIndex) => {
      if (row.length !== colCount) throw new Error(`\u7b2c ${matrixIndex + 1} \u4e2a\u521a\u5ea6\u77e9\u9635\u7b2c ${rowIndex + 1} \u884c\u5217\u6570\u4e0d\u4e00\u81f4\u3002`)
    })
  })

  const points = []
  matrices.forEach((matrix, matrixIndex) => {
    matrix.forEach((row, rowIndex) => {
      row.forEach((stiffness, colIndex) => {
        points.push({
          colIndex,
          id: `K${colIndex + 1}_J${rowIndex + 1}_I${matrixIndex + 1}`,
          matrixIndex,
          rowIndex,
          stiffness,
          x: 0,
          y: 0,
          z: 0,
        })
      })
    })
  })
  return points
}

function parseMatrixRow(line, lineNumber) {
  const values = line.trim().split(/[,\s;]+/).map(Number)
  if (!values.length || values.some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new Error(`\u521a\u5ea6\u77e9\u9635\u7b2c ${lineNumber} \u884c\u9700\u8981\u5168\u90e8\u4e3a\u6b63\u6570\u3002`)
  }
  return values
}

function addProcessGroup(process, x, y, options = {}) {
  const groupId = nextNodeId(process.kind)
  const inputId = `${groupId}-input`
  const processId = `${groupId}-process`
  const outputId = `${groupId}-output`
  const inputData = process.kind === 'wall-thickness-compensation'
    ? { source: 'sample', type: 'wall_error', wallErrorPoints: defaultWallErrorPoints() }
    : null

  state.nodes.push(
    {
      data: inputData,
      files: { source: null, target: null },
      geometry: { source: null, target: null },
      groupId,
      id: inputId,
      processKind: process.kind,
      type: 'processInput',
      x,
      y,
    },
    {
      apiBase: process.defaultApiBase,
      data: null,
      groupId,
      id: processId,
      label: process.fallbackName,
      lastResponse: null,
      manifest: null,
      params: clone(process.defaultParameters),
      processId: process.id,
      processKind: process.kind,
      standaloneUrl: process.standaloneUrl,
      type: 'process',
      x: x + PROCESS_GAP,
      y,
    },
    {
      data: null,
      groupId,
      id: outputId,
      lastResponse: null,
      processKind: process.kind,
      type: 'processOutput',
      x: x + PROCESS_GAP * 2,
      y,
    },
  )
  state.edges.push({ from: inputId, to: processId }, { from: processId, to: outputId })
  if (options.select !== false) state.selectedNodeId = processId
  if (options.render !== false) renderGraph()
  return { groupId, inputId, outputId, processId }
}

function addVirtualMachiningNode(x, y, options = {}) {
  const id = nextNodeId('virtual-machining')
  const node = {
    apiBase: defaultVirtualMachiningApiBase(),
    data: null,
    id,
    label: t('node.virtualName'),
    lastResponse: null,
    params: defaultVirtualMachiningParameters(),
    type: 'virtual',
    virtualSceneReady: false,
    x,
    y,
  }
  captureVirtualProcessBase(node)
  state.nodes.push(node)
  if (options.select !== false) state.selectedNodeId = id
  if (options.render !== false) renderGraph()
  return node
}

function addLogicNode(logicKind, x, y, options = {}) {
  const definition = logicNodeDefinition(logicKind)
  const id = nextNodeId(definition.kind)
  const node = {
    data: null,
    id,
    label: t(definition.nameKey),
    lastResponse: null,
    logicKind: definition.kind,
    params: clone(definition.defaultParameters),
    type: 'logic',
    x,
    y,
  }
  state.nodes.push(node)
  if (options.select !== false) state.selectedNodeId = id
  if (options.render !== false) renderGraph()
  return node
}

function loadClosedLoopDemo() {
  state.nodes = []
  state.edges = []
  state.connectingFrom = null
  state.editorView = { kind: 'canvas' }

  const connect = (from, to) => {
    state.edges = addWorkflowEdge(state.edges, { from, to })
  }
  const configureVirtual = (node, index) => {
    node.params = {
      ...node.params,
      process: {
        ...node.params.process,
        ...(CLOSED_LOOP_DEMO.virtual_parameter_sets[index] ?? {}),
      },
      stiffness_file_name: DEFAULT_STIFFNESS_FILE_NAME,
      stiffness_file_path_hint: CLOSED_LOOP_DEMO.stiffness_file_path,
    }
    captureVirtualProcessBase(node, { overwrite: true })
  }
  const configureUpdate = (node) => {
    node.params = {
      ...node.params,
      sourcePath: 'compensation_plan.radial_depth_delta',
      targetPath: 'process_parameters.radial_depth',
      updateMode: 'add',
    }
  }

  const virtualA = addVirtualMachiningNode(80, 120, { render: false, select: false })
  const conditionA = addLogicNode('condition', 360, 120, { render: false, select: false })
  const wtcA = addProcessGroup(processRegistryByKind('wall-thickness-compensation'), 620, 120, { render: false, select: false })
  const parameterUpdateA = addLogicNode('parameter-update', 1460, 120, { render: false, select: false })
  const virtualB = addVirtualMachiningNode(1740, 120, { render: false, select: false })
  const conditionB = addLogicNode('condition', 2020, 120, { render: false, select: false })
  const wtcB = addProcessGroup(processRegistryByKind('wall-thickness-compensation'), 2280, 120, { render: false, select: false })
  const parameterUpdateB = addLogicNode('parameter-update', 3120, 120, { render: false, select: false })
  const virtualC = addVirtualMachiningNode(3400, 120, { render: false, select: false })
  const stop = addLogicNode('stop', 3680, 120, { render: false, select: false })

  const parameterUpdateBranch = addLogicNode('parameter-update', 3120, 430, { render: false, select: false })
  const virtualD = addVirtualMachiningNode(3400, 430, { render: false, select: false })

  ;[virtualA, virtualB, virtualC, virtualD].forEach(configureVirtual)

  conditionA.params = {
    ...conditionA.params,
    metricPath: 'max_wall_error',
    operator: '>',
    threshold: '0.05',
  }
  conditionB.params = {
    ...conditionB.params,
    metricPath: 'max_wall_error',
    operator: '>',
    threshold: '0.03',
  }
  ;[parameterUpdateA, parameterUpdateB, parameterUpdateBranch].forEach(configureUpdate)
  const wtcBProcess = findNode(wtcB.processId)
  if (wtcBProcess) wtcBProcess.params.method = 'first_order'
  stop.params = {
    ...stop.params,
    maxIterations: '1',
    metricPath: 'max_wall_error',
    stopReason: 'closed-loop convergence check',
    tolerance: '0.02',
  }

  connect(virtualA.id, conditionA.id)
  connect(conditionA.id, wtcA.inputId)
  connect(wtcA.outputId, parameterUpdateA.id)
  connect(parameterUpdateA.id, virtualB.id)
  connect(virtualB.id, conditionB.id)
  connect(conditionB.id, wtcB.inputId)
  connect(wtcB.outputId, parameterUpdateB.id)
  connect(parameterUpdateB.id, virtualC.id)
  connect(virtualC.id, stop.id)

  connect(wtcB.outputId, parameterUpdateBranch.id)
  connect(parameterUpdateBranch.id, virtualD.id)

  state.selectedNodeId = virtualA.id
  arrangeCanvasNodes()
  state.workflowState = createInitialWorkflowState({
    initial_process_parameter_base: createProcessParameterState(state.nodes),
    process_parameters: createProcessParameterState(state.nodes),
    workflow_id: CLOSED_LOOP_DEMO.name,
  })
  publishWorkflowRuntimeState()
  renderActiveEditor()
  setStatus(t('status.demoLoaded'), 'done')
}

function loadTriDexelExportDemo() {
  state.nodes = []
  state.edges = []
  state.connectingFrom = null
  state.editorView = { kind: 'canvas' }
  state.pendingTriDexelExportDownload = false

  const virtualNode = addVirtualMachiningNode(120, 120, { render: false, select: false })
  virtualNode.label = 'TriDexel Export VM'
  virtualNode.params = createTriDexelExportDemoVirtualParams()
  captureVirtualProcessBase(virtualNode, { overwrite: true })

  state.selectedNodeId = virtualNode.id
  state.workflowState = createInitialWorkflowState({
    initial_process_parameter_base: createProcessParameterState(state.nodes),
    process_parameters: createProcessParameterState(state.nodes),
    workflow_id: TRIDEXEL_EXPORT_DEMO.name,
  })
  publishWorkflowRuntimeState()
  renderActiveEditor()
  setStatus('TriDexel export demo loaded', 'done')
}

function buildVirtualPredictionRequest(params) {
  const keyPoints = parseVirtualKeyPoints(params.key_points)
  if (!keyPoints.length) throw new Error('At least one stiffness point is required.')
  return {
    key_points: keyPoints.map((point) => ({ id: String(point.id), stiffness: positiveNumber(point.stiffness, 'stiffness') })),
    material: {
      name: params.material.name,
      elasticModulus: params.material.elasticModulus,
      poissonRatio: params.material.poissonRatio,
      density: params.material.density,
    },
    model_version: params.model_version || 'v1.0',
    process: {
      axial_depth: positiveNumber(params.process.axial_depth, 'axial_depth'),
      cutting_mode: params.process.cutting_mode === 'up_milling' ? 'up_milling' : 'down_milling',
      feed_rate: positiveNumber(params.process.feed_rate, 'feed_rate'),
      radial_depth: positiveNumber(params.process.radial_depth, 'radial_depth'),
      spindle_speed: positiveNumber(params.process.spindle_speed, 'spindle_speed'),
    },
    tool: {
      cutter_length: positiveNumber(params.tool.cutter_length, 'cutter_length'),
      diameter: positiveNumber(params.tool.diameter, 'diameter'),
      helix_angle: numberValue(params.tool.helix_angle, 30),
      immersion_angle: numberValue(params.tool.immersion_angle, 90),
      overall_length: positiveNumber(params.tool.overall_length, 'overall_length'),
      teeth: integerValue(params.tool.teeth, 2),
      type: params.tool.type || 'flat_end_mill',
    },
    workpiece: {
      base_height: positiveNumber(params.workpiece.base_height, 'base_height'),
      base_width: positiveNumber(params.workpiece.base_width, 'base_width'),
      height: positiveNumber(params.workpiece.height, 'height'),
      length: positiveNumber(params.workpiece.length, 'length'),
      thickness: positiveNumber(params.workpiece.thickness, 'thickness'),
    },
  }
}

function buildMaterialRemovalPreviewPayload(request, points, context = {}) {
  return buildUnityMachiningJobPayload({
    node_result_version_id: context.node_result_version_id ?? context.nodeResultVersionId ?? null,
    points,
    preview_level: context.preview_level ?? 'operation',
    geometry_metadata: context.geometry_metadata ?? context.geometryMetadata ?? null,
    request,
    source_node_id: context.source_node_id ?? context.sourceNodeId ?? null,
    toolpath: context.toolpath ?? null,
  })
}

function outputPayloadForNode(node) {
  if (!node) return null
  if (node.type === 'virtual') {
    if (!node.data?.wallErrorPoints) return null
    return {
      points: node.data.wallErrorPoints,
      summary: node.data.summary,
      type: 'wall_error',
    }
  }
  if (node.type === 'processInput') {
    if (node.processKind === 'wall-thickness-compensation') {
      return { points: wallErrorPointsForInput(node), type: 'wall_error' }
    }
    return { files: node.files, geometry: node.geometry, type: 'point_cloud_pair' }
  }
  if (node.type === 'process') return node.data
  if (node.type === 'processOutput') return node.data
  return null
}

function nodeOutputType(node) {
  if (!node) return null
  if (isLogicNode(node)) return 'logic_control'
  if (node.type === 'virtual') return 'wall_error'
  if (node.type === 'processInput' || node.type === 'process' || node.type === 'processOutput') {
    const registry = processRegistryByKind(node.processKind)
    return node.type === 'processInput' ? registry.inputType : registry.outputType
  }
  return null
}

function nodeInputTypes(node) {
  if (!node) return []
  if (isLogicNode(node)) return ['point_cloud_pair', 'pose', 'wall_error', 'compensation_plan', 'process_params', 'logic_control']
  if (node.type === 'virtual') return ['process_params', 'compensation_plan', 'pose']
  if (node.type === 'processInput') {
    if (node.processKind === 'wall-thickness-compensation') return ['wall_error']
    return []
  }
  if (node.type === 'process') return [processRegistryByKind(node.processKind).inputType]
  if (node.type === 'processOutput') return [processRegistryByKind(node.processKind).outputType]
  return []
}

function hasInputPort(node) {
  return isLogicNode(node) || nodeInputTypes(node).length > 0 || node.type === 'process' || node.type === 'processOutput'
}

function hasOutputPort(node) {
  return isLogicNode(node) || node.type === 'virtual' || node.type === 'processInput' || node.type === 'process' || node.type === 'processOutput'
}

function wallErrorPointsForInput(node) {
  if (node?.data?.wallErrorPoints) return node.data.wallErrorPoints
  const process = groupProcess(node?.groupId)
  return parseErrorPoints(process?.params.error_points, { quiet: true })
}

function wallErrorPointsForProcess(node) {
  const input = groupInput(node.groupId)
  if (input?.data?.wallErrorPoints?.length) return input.data.wallErrorPoints
  return parseErrorPoints(node.params.error_points, { quiet: true })
}

function parseErrorPoints(value, options = {}) {
  try {
    const parsed = JSON.parse(value || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    if (!options.quiet) throw new Error('Error points JSON is invalid.')
    return []
  }
}

function parseVirtualKeyPoints(value) {
  const parsed = JSON.parse(value || '[]')
  if (!Array.isArray(parsed)) throw new Error('Stiffness points JSON must be an array.')
  return parsed
}

function fileBlockHtml(kind, file, geometry) {
  return `
    <article class="info-card">
      <span>${escapeHtml(kind === 'source' ? t('files.source') : t('files.target'))}</span>
      <strong title="${escapeHtml(file?.name ?? t('files.unselected'))}">${escapeHtml(file?.name ?? t('files.unselected'))}</strong>
      ${geometrySummaryHtml(geometry)}
    </article>
  `
}

function geometrySummaryHtml(geometry) {
  if (!geometry) return `<p class="muted">${escapeHtml(t('files.unselected'))}</p>`
  if (geometry.error) return `<p class="error-text">${escapeHtml(geometry.error)}</p>`
  return `
    <dl class="kv-list">
      <dt>${escapeHtml(t('field.format'))}</dt><dd>${escapeHtml(geometry.format ?? t('field.unknown'))}</dd>
      <dt>${escapeHtml(t('field.points'))}</dt><dd>${escapeHtml(formatCount(geometry.points))}</dd>
      <dt>${escapeHtml(t('field.normals'))}</dt><dd>${escapeHtml(geometry.hasNormals ? t('field.yes') : t('field.no'))}</dd>
      <dt>${escapeHtml(t('field.bbox'))}</dt><dd>${escapeHtml(formatBounds(geometry.bbox))}</dd>
    </dl>
  `
}

function buildArpplFileForm(node, input, traceId) {
  const form = new FormData()
  form.append('source', input.files.source)
  form.append('target', input.files.target)
  form.append('node_id', node.manifest?.id ?? 'arppl-process-a')
  form.append('trace_id', traceId)
  form.append('u', node.params.u)
  form.append('alpha', node.params.alpha)
  form.append('value_n', node.params.lower_tol)
  form.append('value_p', node.params.upper_tol)
  form.append('max_outer', node.params.max_outer)
  form.append('max_inner', node.params.max_inner)
  form.append('stop', '0.00001')
  form.append('use_anderson', 'true')
  form.append('registration_sample_size', registrationSampleSize(node))
  form.append('visual_sample_size', node.params.visual_sample_size)
  return form
}

async function parseJsonResponse(response) {
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(detailMessage(body) || `HTTP ${response.status}`)
  return body
}

function detailMessage(body) {
  if (!body) return ''
  if (typeof body.detail === 'string') return body.detail
  if (Array.isArray(body.detail)) return body.detail.map((item) => item.msg ?? JSON.stringify(item)).join('; ')
  if (body.error) return String(body.error)
  return ''
}

async function previewSelectedVirtualCutting() {
  return runTechnicalPreviewShortcut()
}

async function runTechnicalPreviewShortcut() {
  const initialContext = selectedVirtualPreviewContext()
  const guardBlocked = blockIfVirtualPreviewUnavailable()
  const selected = selectedNode()
  const nodeId = initialContext?.node?.id ?? (selected?.type === 'virtual' ? selected.id : null)
  const sessionId = initialContext?.session?.visualization_session_id ?? null
  let bridgeMode = 'legacy'
  if (initialContext && !guardBlocked) {
    try {
      await state.virtualMachining?.load?.()
      bridgeMode = state.virtualMachining?.previewBridgeInfo?.().mode ?? 'legacy'
    } catch (error) {
      updateTechnicalPreviewShortcut({
        evidence: 'failed',
        nodeId,
        reason: null,
        sessionId,
        stage: 'prepare-scene',
        terminalState: 'failed',
      })
      setStatus(errorMessage(error, 'Unity runtime could not load.'), 'error')
      return false
    }
  }
  const plan = createTechnicalPreviewPlan({
    bridgeMode,
    guard: {
      allowed: !guardBlocked,
      reason: guardBlocked ? technicalPreviewGuardReason() : null,
    },
    interruption: technicalPreviewInterruption(sessionId),
    latestPrediction: { available: Boolean(initialContext) },
  })

  const updateStage = (stage, evidence) => updateTechnicalPreviewShortcut({
    evidence,
    nodeId,
    reason: null,
    sessionId,
    stage,
    terminalState: null,
  })
  const result = await runTechnicalPreviewOrchestration({
    artifactCaptured: () => Boolean(technicalPreviewArtifact(sessionId)),
    interruption: () => technicalPreviewInterruption(sessionId),
    onStage: updateStage,
    plan,
    prepareScene: ({ onStage }) => prepareSelectedVirtualMachiningScene({ onStage }),
    startMachining: ({ onStage, prepared }) => startSelectedVirtualCutting({ onStage, prepared }),
    targetStillMatches: () => technicalPreviewTargetMatches(nodeId, sessionId),
  })
  updateTechnicalPreviewShortcut({
    ...result,
    nodeId,
    sessionId,
  })
  return result.terminalState === 'artifact-captured-unconfirmed-idle'
}

function selectedVirtualPreviewContext() {
  const node = selectedNode()
  if (!node || node.type !== 'virtual') return null
  let session = latestVisualizationSessionForNode(state.workflowState, node.id)
  const retry = session
    ? createVisualizationSessionRetry(state.workflowState, session.visualization_session_id, {
      node_display_label: workflowNodeDisplayLabel(node),
    })
    : null
  if (retry?.created) {
    state.workflowState = retry.state
    session = retry.session
    node.previewSessionId = session.visualization_session_id
  }
  const points = session?.unity_payload?.points ?? node.data?.wallErrorPoints ?? []
  if (!session || !points.some((point) => Number.isFinite(Number(point.error)))) {
    setStatus(t('param.previewCutting'), 'error')
    return null
  }
  return { node, session, points }
}

function blockIfVirtualPreviewUnavailable() {
  const previewStatus = currentPreviewRuntimeStatus()
  const widgetRuntimeStatus = state.virtualMachining?.runtimeStatus?.() ?? {}
  if (widgetRuntimeStatus.runtime_unstable) {
    updatePreviewRuntimeStatus({
      block_reason: widgetRuntimeStatus.block_reason ?? 'repeated_runtime_warning',
      last_runtime_warning: widgetRuntimeStatus.last_runtime_warning ?? null,
      safe_to_preview: false,
      status: 'runtime_unstable',
    })
    setStatus(previewRuntimeStatusLabel(currentPreviewRuntimeStatus(), t), 'error')
    publishWorkflowRuntimeState()
    return true
  }
  if (state.virtualPreviewInFlight) {
    setStatus('Unity preview is already running; wait for the current preview to finish.', 'error')
    return true
  }
  if (!frontendPreviewCommandAllowed(previewStatus)) {
    setStatus(previewRuntimeStatusLabel(previewStatus, t), 'error')
    publishWorkflowRuntimeState()
    return true
  }
  return false
}

function technicalPreviewGuardReason() {
  const previewStatus = currentPreviewRuntimeStatus()
  const widgetRuntimeStatus = state.virtualMachining?.runtimeStatus?.() ?? {}
  if (widgetRuntimeStatus.runtime_unstable) {
    return 'repeated-runtime-warning'
  }
  if (state.virtualPreviewInFlight) return 'preview-in-flight'
  if (!frontendPreviewCommandAllowed(previewStatus)) return 'preview-permission-unconfirmed'
  return 'preview-guard-rejected'
}

function frontendPreviewCommandAllowed(status = {}) {
  return status.frontend_command_allowed ?? status.safe_to_preview === true
}

function technicalPreviewTargetMatches(nodeId, sessionId) {
  const context = selectedVirtualPreviewContext()
  return context?.node?.id === nodeId && context?.session?.visualization_session_id === sessionId
}

function technicalPreviewInterruption(sessionId = null) {
  const session = sessionId ? findVisualizationSession(state.workflowState, sessionId) : null
  if (session?.status === 'timeout' || session?.status === 'timed_out') return 'timeout'
  if (session?.status === 'invalidated') return 'invalidated'
  if (session?.runtime_warning) return 'warning'
  const status = currentPreviewRuntimeStatus()
  if (status.status === 'timeout' || status.status === 'timed_out') return 'timeout'
  if (status.status === 'invalidated') return 'invalidated'
  if (status.status === 'warning' || status.status === 'runtime_unstable' || status.last_runtime_warning) {
    return 'warning'
  }
  return null
}

function throwIfVirtualPreviewInterrupted(sessionId) {
  const interruption = technicalPreviewInterruption(sessionId)
  if (!interruption) return
  const error = new Error(`Unity preview interrupted: ${interruption}`)
  error.virtualPreviewInterruption = interruption
  throw error
}

function technicalPreviewArtifact(sessionId) {
  if (!sessionId) return null
  return (state.workflowState.geometry_artifacts ?? []).find((artifact) => (
    artifact?.artifact_type === 'tridexel_image'
      && artifact?.source_visualization_session_id === sessionId
      && artifact?.data_base64
  )) ?? null
}

function updateTechnicalPreviewShortcut(next) {
  state.technicalPreviewShortcut = {
    evidence: null,
    nodeId: null,
    reason: null,
    sessionId: null,
    stage: null,
    terminalState: null,
    ...next,
  }
  renderVirtualDockControls()
  renderVirtualDockContext()
}

async function prepareSelectedVirtualMachiningScene({ onStage } = {}) {
  if (blockIfVirtualPreviewUnavailable()) return null
  const context = selectedVirtualPreviewContext()
  if (!context) return null
  const { node, session } = context
  state.virtualPreviewInFlight = true
  updatePreviewRuntimeStatus({
    current_session_id: session.visualization_session_id,
    last_runtime_warning: null,
    node_id: node.id,
    node_short_label: shortPreviewNodeLabel(node.id, session.node_display_label),
    safe_to_preview: false,
    status: 'busy',
    visualization_session_id: session.visualization_session_id,
  })
  const abortController = typeof AbortController === 'function' ? new AbortController() : null
  activeUnityScenePreparationAbortController = abortController
  try {
    const prepared = await prepareVirtualMachiningSceneForSession(node, session, { abortController, onStage })
    updatePreviewRuntimeStatus({
      current_session_id: session.visualization_session_id,
      last_runtime_warning: null,
      node_id: node.id,
      node_short_label: shortPreviewNodeLabel(node.id, session.node_display_label),
      safe_to_preview: true,
      status: prepared.bridge.mode === 'operation-v1' ? 'scene_input_confirmed' : 'scene_input_unconfirmed',
      visualization_session_id: session.visualization_session_id,
    })
    setStatus(
      prepared.bridge.mode === 'operation-v1'
        ? `Unity scene input confirmed: ${visualizationSessionDiagnostics(session)}`
        : `Unity scene input command sent; internal completion unconfirmed: ${visualizationSessionDiagnostics(session)}`,
      'done',
    )
    publishWorkflowRuntimeState()
    renderGraph()
    return prepared
  } catch (error) {
    const interruption = error?.virtualPreviewInterruption ?? null
    if (interruption) {
      onStage?.('prepare-scene', interruption)
      return null
    }
    onStage?.('prepare-scene', isRecoverableUnityPreviewError(error) ? 'warning' : 'failed')
    handleVirtualPreviewFailure(error, node, session, 'Unity scene preparation failed', 'visualization_scene_prepare_failed')
    return null
  } finally {
    if (activeUnityScenePreparationAbortController === abortController) {
      activeUnityScenePreparationAbortController = null
    }
    if (abortController && !abortController.signal.aborted) abortController.abort()
    state.virtualPreviewInFlight = false
    publishWorkflowRuntimeState()
    renderGraph()
  }
}

async function prepareVirtualMachiningSceneForSession(node, session, { abortController = null, onStage } = {}) {
  const geometryResolution = resolveGeometryArtifactForVirtualNode(state.workflowState, node)
  if (!geometryResolution.ok) throw new Error(geometryResolution.message)
  const expected_workpiece_thickness = session.unity_payload?.workpiece?.thickness ?? session.scene_payload?.workpiece?.thickness ?? null
  recordRuntimeEvent({
    event_type: 'preview_scene_expected',
    node_id: node.id,
    node_type: node.type,
    payload: {
      consumer_node_id: node.id,
      expected_execution_surface_thickness: session.scene_payload?.thickness_semantics?.execution_surface_thickness ?? null,
      expected_design_surface_thickness: session.scene_payload?.thickness_semantics?.design_surface_thickness ?? null,
      expected_workpiece_thickness,
      geometry_artifact_id: geometryResolution.artifact?.artifact_id ?? null,
      node_display_label: session.node_display_label,
      node_result_version_id: session.node_result_version_id,
      source_node_id: geometryResolution.artifact?.source_node_id ?? null,
      source_result_version_id: geometryResolution.artifact?.source_result_version_id ?? null,
      visualization_session_id: session.visualization_session_id,
    },
    summary: `Unity preview scene expected: ${session.visualization_session_id}`,
  })
  recordRuntimeEvent({
    event_type: 'visualization_scene_input_requested',
    node_id: node.id,
    node_type: node.type,
    payload: {
      node_display_label: session.node_display_label,
      node_result_version_id: session.node_result_version_id,
      state_change_summary: visualizationSessionDiagnostics(session),
      visualization_session_id: session.visualization_session_id,
    },
    summary: `Unity scene input requested: ${session.visualization_session_id}`,
  })
  setStatus(`Sending Unity scene input: ${visualizationSessionDiagnostics(session)}`, 'running')
  const scenePayload = session.scene_payload ?? {
    source: 'workflow_platform',
    type: 'virtual_machining_scene',
    ...buildVirtualPredictionRequest(node.params),
    key_points: parseVirtualKeyPoints(node.params.key_points),
  }
  await state.virtualMachining.load()
  const bridge = state.virtualMachining.previewBridgeInfo?.() ?? {
    mode: 'legacy',
    runtimeInstanceId: null,
  }
  let operation = null

  if (geometryResolution.artifact) {
    const previewValidation = validateGeometryArtifactForUnityPreview(geometryResolution.artifact)
    if (!previewValidation.ok) throw new Error(previewValidation.message)
  }

  if (bridge.mode === 'operation-v1') {
    if (!bridge.runtimeInstanceId) throw new Error('Unity operation bridge has no current runtime instance identity.')
    operation = createPreviewOperation({
      runtimeInstanceId: bridge.runtimeInstanceId,
      visualizationSessionId: session.visualization_session_id,
    })
    const sceneInputPayload = buildUnitySceneInputPayload({
      geometryArtifact: geometryResolution.artifact,
      nodeResultVersionId: session.node_result_version_id,
      operation,
      scenePayload,
    })
    const sceneInputReady = waitForUnitySceneInputReady(operation, { signal: abortController?.signal ?? null })
    let sent = false
    try {
      sent = await state.virtualMachining.prepareSceneInput(sceneInputPayload)
    } catch (error) {
      if (abortController && !abortController.signal.aborted) abortController.abort(error)
      throw error
    }
    if (!sent) throw new Error('Unity did not accept the scene input request.')
    onStage?.('prepare-scene', 'command-sent-unconfirmed')
    onStage?.('await-scene-input-ready', 'awaiting-scene-input-ready')
    const readyDetail = await sceneInputReady
    if (!readyDetail) throw new Error('UnitySceneInputReady callback timed out.')
    if (readyDetail.invalidated) {
      const error = new Error(readyDetail.runtime_warning ?? 'Unity runtime faulted while preparing scene input.')
      error.virtualPreviewInterruption = 'invalidated'
      throw error
    }
    if (readyDetail.failed) throw new Error(readyDetail.message ?? 'Unity scene input failed.')
    onStage?.('await-scene-input-ready', 'scene-input-confirmed')
    markUnitySceneInputConfirmed(node, session)
  } else {
    await state.virtualMachining.resetScene()
    throwIfVirtualPreviewInterrupted(session.visualization_session_id)
    if (typeof window !== 'undefined') window.workflowVirtualMachiningScenePayload = scenePayload
    if (geometryResolution.artifact) {
      const imported = await state.virtualMachining.importTriDexelImage(geometryResolution.artifact.data_base64)
      if (!imported) throw new Error(`Unity did not accept geometry artifact ${geometryResolution.artifact.artifact_id}.`)
      recordRuntimeEvent(createGeometryArtifactEvent('geometry_artifact_imported', {
        artifact_id: geometryResolution.artifact.artifact_id,
        consumer_node_id: node.id,
        run_id: state.workflowState.run_id,
        source_node_id: geometryResolution.artifact.source_node_id,
        source_result_version_id: geometryResolution.artifact.source_result_version_id,
        source_visualization_session_id: geometryResolution.artifact.source_visualization_session_id,
      }))
    } else {
      await state.virtualMachining.loadScene(scenePayload)
    }
    throwIfVirtualPreviewInterrupted(session.visualization_session_id)
    onStage?.('prepare-scene', 'legacy-command-sent-unconfirmed')
  }
  recordRuntimeEvent({
    event_type: bridge.mode === 'operation-v1'
      ? 'visualization_scene_input_confirmed'
      : 'visualization_scene_input_command_sent',
    node_id: node.id,
    node_type: node.type,
    payload: {
      node_display_label: session.node_display_label,
      node_result_version_id: session.node_result_version_id,
      bridge_mode: bridge.mode,
      operation_id: operation?.operation_id ?? null,
      state_change_summary: visualizationSessionDiagnostics(session),
      visualization_session_id: session.visualization_session_id,
    },
    summary: bridge.mode === 'operation-v1'
      ? `Unity scene input confirmed: ${session.visualization_session_id}`
      : `Unity scene input command sent; internal completion unconfirmed: ${session.visualization_session_id}`,
  })
  return { bridge, node, operation, session }
}

function markUnitySceneInputConfirmed(node, session) {
  state.nodes
    .filter((candidate) => candidate.type === 'virtual')
    .forEach((candidate) => {
      candidate.virtualSceneReady = candidate.id === node.id
    })
  state.preparedVirtualSceneSessionId = session.visualization_session_id
}

async function startSelectedVirtualCutting({ onStage, prepared = null } = {}) {
  if (blockIfVirtualPreviewUnavailable()) return false
  if (!prepared?.node || !prepared?.session) {
    setStatus('Execute the preview process from its beginning.', 'error')
    return false
  }
  const { bridge, node, operation, session } = prepared
  if (!technicalPreviewTargetMatches(node.id, session.visualization_session_id)) {
    setStatus('Selected VM or preview session changed; operation stopped.', 'error')
    return false
  }
  if (bridge?.mode === 'operation-v1' && !operation) {
    setStatus('Unity operation context is missing for the selected preview.', 'error')
    return false
  }
  const completionAbortController = typeof AbortController === 'function' ? new AbortController() : null
  state.virtualPreviewInFlight = true
  updatePreviewRuntimeStatus({
    current_session_id: session.visualization_session_id,
    last_runtime_warning: null,
    node_id: node.id,
    node_short_label: shortPreviewNodeLabel(node.id, session.node_display_label),
    safe_to_preview: false,
    status: 'busy',
    visualization_session_id: session.visualization_session_id,
  })
  try {
    state.workflowState = activateVisualizationSession(state.workflowState, session.visualization_session_id)
    state.pendingGeometryCaptureSessionId = operation ? null : session.visualization_session_id
    recordRuntimeEvent({
      event_type: 'visualization_preview_started',
      node_id: node.id,
      node_type: node.type,
      payload: {
        node_display_label: session.node_display_label,
        node_result_version_id: session.node_result_version_id,
        bridge_mode: bridge?.mode ?? 'legacy',
        operation_id: operation?.operation_id ?? null,
        payload_summary: session.payload_summary,
        state_change_summary: visualizationSessionDiagnostics(session),
        visualization_session_id: session.visualization_session_id,
      },
      summary: `Unity preview started: ${session.visualization_session_id}`,
    })
    setStatus(`Previewing ${visualizationSessionDiagnostics(session)}`, 'running')
    const machiningPayload = operation
      ? appendPreviewOperationToMachiningJobPayload(session.unity_payload, operation)
      : session.unity_payload
    const completionPromise = waitForUnityMachiningCompletion(session.visualization_session_id, {
      operation,
      signal: completionAbortController?.signal ?? null,
    })
    try {
      await state.virtualMachining.startMachiningJob(machiningPayload)
    } catch (error) {
      if (completionAbortController && !completionAbortController.signal.aborted) completionAbortController.abort(error)
      throw error
    }
    onStage?.('start-machining', 'command-sent-unconfirmed')
    onStage?.('wait-for-completed', 'awaiting-completed-callback')
    const completionDetail = await completionPromise
    if (!completionDetail) {
      const timeoutMessage = 'Unity machining completed callback timed out.'
      state.virtualMachining?.quarantineRuntime?.(timeoutMessage)
      state.workflowState = failVisualizationSession(state.workflowState, session.visualization_session_id, {
        error: timeoutMessage,
      })
      recordRuntimeEvent({
        event_type: 'visualization_preview_timeout',
        node_id: node.id,
        node_type: node.type,
        payload: {
          node_display_label: session.node_display_label,
          node_result_version_id: session.node_result_version_id,
          visualization_session_id: session.visualization_session_id,
        },
        summary: timeoutMessage,
      })
      updatePreviewRuntimeStatus({
        block_reason: 'unity_completion_timeout',
        current_session_id: session.visualization_session_id,
        last_runtime_warning: timeoutMessage,
        node_id: node.id,
        node_short_label: shortPreviewNodeLabel(node.id, session.node_display_label),
        requires_rerun_node_id: node.id,
        safe_to_preview: false,
        status: 'runtime_unstable',
        visualization_session_id: session.visualization_session_id,
      })
      onStage?.('wait-for-completed', 'timeout')
      setStatus(timeoutMessage, 'error')
      publishWorkflowRuntimeState()
      renderGraph()
      return false
    }
    if (completionDetail?.invalidated) throw new Error(completionDetail.runtime_warning ?? 'Unity preview session invalidated')
    if (completionDetail?.failed) throw new Error(completionDetail.message ?? 'Unity preview operation failed.')
    if (operation) {
      const artifact = captureUnityGeometryArtifact(completionDetail, {
        operation,
        sessionId: session.visualization_session_id,
      })
      if (!artifact) throw new Error('Unity machining completed without a TriDexel artifact.')
    }
    onStage?.('wait-for-completed', 'callback-received')
    state.workflowState = completeVisualizationSession(state.workflowState, session.visualization_session_id)
    recordRuntimeEvent({
      event_type: 'visualization_preview_completed',
      node_id: node.id,
      node_type: node.type,
      payload: {
        node_display_label: session.node_display_label,
        node_result_version_id: session.node_result_version_id,
        bridge_mode: bridge?.mode ?? 'legacy',
        operation_id: operation?.operation_id ?? null,
        payload_summary: session.payload_summary,
        state_change_summary: visualizationSessionDiagnostics(session),
        visualization_session_id: session.visualization_session_id,
      },
      summary: `Unity preview completed: ${session.visualization_session_id}`,
    })
    const messages = node.lastResponse?.result?.unity_messages
    if (Array.isArray(messages)) messages.push('cutting preview sent')
    updatePreviewRuntimeStatus({
      current_session_id: session.visualization_session_id,
      last_runtime_warning: null,
      node_id: node.id,
      node_short_label: shortPreviewNodeLabel(node.id, session.node_display_label),
      requires_rerun_node_id: null,
      safe_to_preview: true,
      status: 'preview_requestable',
      visualization_session_id: session.visualization_session_id,
    })
    setStatus(t('status.done'), 'done')
    publishWorkflowRuntimeState()
    renderGraph()
    return true
  } catch (error) {
    onStage?.('wait-for-completed', isRecoverableUnityPreviewError(error) ? 'warning' : 'failed')
    handleVirtualPreviewFailure(error, node, session, 'Unity cutting preview failed', 'visualization_preview_failed')
    return false
  } finally {
    if (completionAbortController && !completionAbortController.signal.aborted) completionAbortController.abort()
    if (state.pendingGeometryCaptureSessionId === session.visualization_session_id) {
      state.pendingGeometryCaptureSessionId = null
    }
    state.virtualPreviewInFlight = false
    publishWorkflowRuntimeState()
    renderGraph()
  }
}

function handleVirtualPreviewFailure(error, node, session, fallbackMessage, eventType) {
  if (isRecoverableUnityPreviewError(error)) {
    invalidateCurrentVisualizationPreview(error)
  }
  const currentSession = findVisualizationSession(state.workflowState, session.visualization_session_id)
  if (currentSession?.status !== 'invalidated') {
    state.workflowState = failVisualizationSession(state.workflowState, session.visualization_session_id, {
      error: errorMessage(error, fallbackMessage),
    })
  }
  recordRuntimeEvent({
    event_type: eventType,
    node_id: node.id,
    node_type: node.type,
    payload: {
      error: errorMessage(error, fallbackMessage),
      node_display_label: session.node_display_label,
      node_result_version_id: session.node_result_version_id,
      visualization_session_id: session.visualization_session_id,
    },
    summary: errorMessage(error, fallbackMessage),
  })
  if (isRecoverableUnityPreviewError(error)) {
    updatePreviewRuntimeStatus({
      block_reason: 'runtime_faulted_requires_explicit_recovery',
      current_session_id: session.visualization_session_id,
      last_runtime_warning: errorMessage(error, fallbackMessage),
      node_id: node.id,
      node_short_label: shortPreviewNodeLabel(node.id, session.node_display_label),
      requires_rerun_node_id: node.id,
      safe_to_preview: false,
      status: 'runtime_unstable',
      visualization_session_id: session.visualization_session_id,
    })
    setStatus(previewRuntimeStatusLabel(currentPreviewRuntimeStatus(), t), 'error')
  } else {
    updatePreviewRuntimeStatus({
      current_session_id: session.visualization_session_id,
      last_runtime_warning: errorMessage(error, fallbackMessage),
      node_id: node.id,
      node_short_label: shortPreviewNodeLabel(node.id, session.node_display_label),
      safe_to_preview: true,
      status: 'failed',
      visualization_session_id: session.visualization_session_id,
    })
    setStatus(errorMessage(error, fallbackMessage), 'error')
  }
  publishWorkflowRuntimeState()
  renderGraph()
}

function waitForUnityMachiningCompletion(sessionId, { operation = null, signal = null, timeoutMs = 120000 } = {}) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return Promise.resolve(null)
  return new Promise((resolve) => {
    let settled = false
    let timeoutId = null
    const cleanup = (detail = null) => {
      if (settled) return
      settled = true
      window.removeEventListener('UnityMachiningCompleted', handleCompleted)
      window.removeEventListener('UnityPreviewOperationFailed', handleFailed)
      window.removeEventListener('WorkflowUnityRuntimeInvalidated', handleInvalidated)
      signal?.removeEventListener?.('abort', handleAbort)
      if (timeoutId != null) window.clearTimeout(timeoutId)
      resolve(detail)
    }
    const handleCompleted = (event) => {
      const detail = event?.detail ?? null
      if (operation) {
        if (!isMatchingPreviewOperationEvent(detail, operation, 'machining_completed')) return
        cleanup(detail)
        return
      }
      const completedSessionId = unityEventVisualizationSessionId(detail)
      if (completedSessionId && completedSessionId !== sessionId) return
      cleanup(detail)
    }
    const handleFailed = (event) => {
      if (!operation) return
      const detail = event?.detail ?? null
      if (!isMatchingPreviewOperationEvent(detail, operation)) return
      cleanup({
        failed: true,
        message: detail?.message ?? detail?.error_message ?? detail?.error_code ?? 'Unity preview operation failed.',
      })
    }
    const handleInvalidated = (event) => {
      const detail = event?.detail ?? {}
      const invalidatedSessionId = unityEventVisualizationSessionId(detail)
      if (invalidatedSessionId !== sessionId) return
      cleanup({
        invalidated: true,
        runtime_warning: detail.runtime_warning ?? 'Unity preview session invalidated',
      })
    }
    const handleAbort = () => {
      cleanup({
        invalidated: true,
        runtime_warning: errorMessage(signal?.reason, 'Unity preview operation was cancelled.'),
      })
    }
    if (signal?.aborted) {
      handleAbort()
      return
    }
    window.addEventListener('UnityMachiningCompleted', handleCompleted)
    window.addEventListener('UnityPreviewOperationFailed', handleFailed)
    window.addEventListener('WorkflowUnityRuntimeInvalidated', handleInvalidated)
    signal?.addEventListener?.('abort', handleAbort, { once: true })
    timeoutId = window.setTimeout(() => {
      if (state.pendingGeometryCaptureSessionId === sessionId) state.pendingGeometryCaptureSessionId = null
      cleanup(null)
    }, timeoutMs)
  })
}

function waitForUnitySceneInputReady(operation, { signal = null, timeoutMs = 30000 } = {}) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return Promise.resolve(null)
  return new Promise((resolve) => {
    let settled = false
    let timeoutId = null
    const cleanup = (detail = null) => {
      if (settled) return
      settled = true
      window.removeEventListener('UnitySceneInputReady', handleReady)
      window.removeEventListener('UnityPreviewOperationFailed', handleFailed)
      signal?.removeEventListener?.('abort', handleAbort)
      if (timeoutId != null) window.clearTimeout(timeoutId)
      resolve(detail)
    }
    const handleReady = (event) => {
      const detail = event?.detail ?? null
      const readiness = resolveSceneInputReadiness({
        bridgeMode: 'operation-v1',
        detail,
        operation,
      })
      if (readiness.status !== 'confirmed') return
      cleanup(detail)
    }
    const handleFailed = (event) => {
      const detail = event?.detail ?? null
      if (!isMatchingPreviewOperationEvent(detail, operation)) return
      cleanup({
        failed: true,
        message: detail?.message ?? detail?.error_message ?? detail?.error_code ?? 'Unity scene input failed.',
      })
    }
    const handleAbort = () => {
      cleanup({
        invalidated: true,
        runtime_warning: errorMessage(signal?.reason, 'Unity scene input was cancelled.'),
      })
    }
    if (signal?.aborted) {
      handleAbort()
      return
    }
    window.addEventListener('UnitySceneInputReady', handleReady)
    window.addEventListener('UnityPreviewOperationFailed', handleFailed)
    signal?.addEventListener?.('abort', handleAbort, { once: true })
    timeoutId = window.setTimeout(() => cleanup(null), timeoutMs)
  })
}

async function reloadVirtualMachiningRuntime() {
  try {
    updatePreviewRuntimeStatus({
      block_reason: null,
      last_runtime_warning: null,
      requires_rerun_node_id: null,
      safe_to_preview: false,
      status: 'reloading',
    })
    publishWorkflowRuntimeState()
    await state.virtualMachining.reloadRuntime()
    state.nodes
      .filter((node) => node.type === 'virtual')
      .forEach((node) => {
        node.virtualSceneReady = false
      })
    state.preparedVirtualSceneSessionId = null
    updatePreviewRuntimeStatus({
      block_reason: null,
      last_runtime_warning: null,
      requires_rerun_node_id: null,
      safe_to_preview: true,
      status: 'preview_requestable',
    })
    setStatus('Unity runtime reloaded; Unity idle is not independently confirmed.', 'ready')
    publishWorkflowRuntimeState()
    renderGraph()
  } catch (error) {
    updatePreviewRuntimeStatus({
      last_runtime_warning: errorMessage(error, 'Unity runtime reload failed'),
      safe_to_preview: false,
      status: 'runtime_unstable',
    })
    setStatus(errorMessage(error, 'Unity runtime reload failed'), 'error')
    publishWorkflowRuntimeState()
  }
}
async function resetVirtualMachiningScene() {
  try {
    await state.virtualMachining.resetScene()
    state.virtualMachining.clearRuntimeWarnings?.()
    updatePreviewRuntimeStatus({
      block_reason: null,
      last_runtime_warning: null,
      requires_rerun_node_id: null,
      safe_to_preview: true,
      status: 'preview_requestable',
    })
    state.nodes
      .filter((node) => node.type === 'virtual')
      .forEach((node) => {
        node.virtualSceneReady = false
      })
    state.preparedVirtualSceneSessionId = null
    setStatus('Unity reset command sent; Unity internal completion is not confirmed.', 'ready')
  } catch (error) {
    setStatus(errorMessage(error, 'Unity reset failed'), 'error')
  }
}

function openStandaloneApp() {
  const process = selectedProcessNode()
  const node = selectedNode()
  const url = process?.standaloneUrl ?? node?.standaloneUrl
  if (url) window.open(url, '_blank', 'noopener,noreferrer')
}

function saveApiBaseFromField() {
  const node = selectedNode()
  const target = node?.type === 'process' || node?.type === 'virtual' ? node : selectedProcessNode()
  if (target?.apiBase) target.apiBase = elements.apiBase.value.trim() || target.apiBase
}

function syncApiBaseField() {
  const node = selectedNode()
  const target = node?.type === 'process' || node?.type === 'virtual' ? node : selectedProcessNode()
  elements.apiBase.value = target?.apiBase ?? ''
  elements.apiBase.disabled = !target
}

function selectedProcessNode() {
  const node = selectedNode()
  if (!node) return null
  if (node.type === 'process') return node
  if (node.groupId) return groupProcess(node.groupId)
  return null
}

function selectedProcessKind() {
  return selectedProcessNode()?.processKind ?? null
}

function isLogicNode(node) {
  return node?.type === 'logic'
}

function logicNodeDefinition(kind) {
  return LOGIC_NODE_DEFINITIONS[kind] ?? LOGIC_NODE_DEFINITIONS.condition
}

function selectedNode() {
  return findNode(state.selectedNodeId)
}

function findNode(id) {
  return state.nodes.find((node) => node.id === id) ?? null
}

function groupInput(groupId) {
  return state.nodes.find((node) => node.groupId === groupId && node.type === 'processInput') ?? null
}

function groupProcess(groupId) {
  return state.nodes.find((node) => node.groupId === groupId && node.type === 'process') ?? null
}

function groupOutput(groupId) {
  return state.nodes.find((node) => node.groupId === groupId && node.type === 'processOutput') ?? null
}

function processRegistryByKind(kind) {
  return processRegistry.find((process) => process.kind === kind) ?? processRegistry[0]
}

function nodeLabel(nodeId) {
  const node = findNode(nodeId)
  return node ? workflowNodeDisplayLabel(node) : nodeId
}

function canvasDisplayIdentityByNodeId() {
  return createGraphDisplayIdentity({
    edges: state.edges,
    nodes: state.nodes,
  })
}

function workflowNodeDisplayLabel(node) {
  if (!node) return ''
  const identity = canvasDisplayIdentityByNodeId()[node.id]
  if (identity) return `${identity.ordinal} ${identity.title}`
  return nodeSpec(node).name
}

function activeVisualizationSession() {
  const activeId = state.workflowState?.active_visualization_session_id
  if (!activeId) return null
  return (state.workflowState.visualization_sessions ?? [])
    .find((session) => session.visualization_session_id === activeId) ?? null
}

function pathExists(fromId, toId, visited = new Set()) {
  if (fromId === toId) return true
  if (visited.has(fromId)) return false
  visited.add(fromId)
  return state.edges
    .filter((edge) => edge.from === fromId)
    .some((edge) => pathExists(edge.to, toId, visited))
}

function canvasPointFromEvent(event) {
  const rect = elements.graphCanvas.getBoundingClientRect()
  return canvasContentPointFromViewport({
    cardHeight: NODE_HEIGHT,
    cardWidth: NODE_WIDTH,
    clientX: event.clientX,
    clientY: event.clientY,
    content: graphContentBounds(),
    margin: NODE_MARGIN,
    rect,
    scrollLeft: elements.graphCanvas.scrollLeft,
    scrollTop: elements.graphCanvas.scrollTop,
    zoom: currentCanvasZoom(),
  })
}

function nextNodeId(prefix) {
  const allocation = allocateWorkflowNodeId(state.nodes, prefix, state.idCounter)
  state.idCounter = allocation.nextCounter
  return allocation.id
}

function dialogSaveFooter() {
  return `
    <button class="secondary" type="button" data-dialog-action="close">${escapeHtml(t('actions.close'))}</button>
    <button type="button" data-dialog-action="save">${escapeHtml(t('actions.save'))}</button>
  `
}

function dialogProcessFooter() {
  return `
    <button class="secondary" type="button" data-dialog-action="openApp">${escapeHtml(t('actions.openApp'))}</button>
    <button class="secondary" type="button" data-dialog-action="run">${escapeHtml(t('actions.run'))}</button>
    <button type="button" data-dialog-action="save">${escapeHtml(t('actions.save'))}</button>
  `
}

function textField(id, label, value, mode = '') {
  const readonly = mode === 'readonly' ? ' readonly' : ''
  return `
    <label>
      <span>${escapeHtml(label)}</span>
      <input id="${escapeHtml(id)}" value="${escapeHtml(value ?? '')}"${readonly} />
    </label>
  `
}

function textAreaField(id, label, value) {
  return `
    <label>
      <span>${escapeHtml(label)}</span>
      <textarea id="${escapeHtml(id)}" spellcheck="false">${escapeHtml(value ?? '')}</textarea>
    </label>
  `
}

function selectField(id, label, value, options) {
  return `
    <label>
      <span>${escapeHtml(label)}</span>
      <select id="${escapeHtml(id)}">
        ${options.map((option) => `<option value="${escapeHtml(option)}" ${value === option ? 'selected' : ''}>${escapeHtml(option)}</option>`).join('')}
      </select>
    </label>
  `
}

function workpiecePreviewHtml(dimensions) {
  const values = dimensions ?? { baseHeight: 16, baseWidth: 64, height: 56, length: 120, thickness: 3, wallHeight: 40 }
  return `
    <article class="workpiece-preview" data-workpiece-preview style="--rx:-24deg; --rz:-38deg">
      <div class="preview-title">
        <span>${escapeHtml(t('param.workpiecePreview'))}</span>
        <strong data-preview-summary>${escapeHtml(workpieceSummaryText(values))}</strong>
      </div>
      <div class="workpiece-stage">
        <div class="workpiece-model">
          <div class="workpiece-base"></div>
          <div class="workpiece-wall"></div>
          <span class="dim dim-length">L</span>
          <span class="dim dim-width">W</span>
          <span class="dim dim-height">H1</span>
          <span class="dim dim-base">H2</span>
          <span class="dim dim-thickness">t</span>
        </div>
      </div>
    </article>
  `
}

function toolPreviewHtml(toolId) {
  const tool = TOOL_LIBRARY.find((item) => item.id === toolId)
  return `
    <article class="tool-preview" data-tool-preview>
      <div class="tool-illustration">
        <span class="tool-shank"></span>
        <span class="tool-cutter"></span>
        <span class="tool-flute tool-flute-a"></span>
        <span class="tool-flute tool-flute-b"></span>
      </div>
      <dl class="kv-list">
        <dt>${escapeHtml(t('param.toolType'))}</dt><dd>${escapeHtml(tool?.label ?? t('files.unselected'))}</dd>
        <dt>D / Z</dt><dd>${escapeHtml(tool ? `${tool.diameter} mm / ${tool.teeth}` : '--')}</dd>
      </dl>
    </article>
  `
}

function bindVirtualDialogInteractions(node) {
  const materialSelect = document.querySelector('#vmMaterialSelect')
  const toolSelect = document.querySelector('#vmToolSelect')
  const workpiecePresetSelect = document.querySelector('#vmWorkpiecePreset')
  const workpieceSourceMode = document.querySelector('#vmWorkpieceSourceMode')
  const geometryArtifactSelect = document.querySelector('#vmGeometryArtifactSelect')
  const geometryArtifactFile = document.querySelector('#vmGeometryArtifactFile')
  const stiffnessFile = document.querySelector('#vmStiffnessFile')
  const toolpathFile = document.querySelector('#vmToolpathFile')
  const importGeometryArtifactButton = document.querySelector('[data-dialog-action="importTriDexelArtifact"]')
  const importButton = document.querySelector('[data-dialog-action="importStiffness"]')
  const importToolpathButton = document.querySelector('[data-dialog-action="importToolpath"]')
  const dimensionInputs = ['#vmLength', '#vmHeight', '#vmThickness', '#vmBaseWidth', '#vmBaseHeight']
    .map((selector) => document.querySelector(selector))
    .filter(Boolean)
  const processInputs = ['#vmSpindleSpeed', '#vmFeedRate', '#vmAxialDepth', '#vmRadialDepth', '#vmDesignSurfaceThickness']
    .map((selector) => document.querySelector(selector))
    .filter(Boolean)
  const toolInputs = ['#vmDiameter', '#vmTeeth', '#vmHelixAngle', '#vmCutterLength', '#vmOverallLength']
    .map((selector) => document.querySelector(selector))
    .filter(Boolean)

  bindVirtualTabs()
  renderVirtualDialogPreviews()
  requestAnimationFrame(renderVirtualDialogPreviews)
  updateWorkpieceSourcePanels()
  updateVirtualPreviewPanel()

  materialSelect?.addEventListener('change', () => {
    const material = MATERIAL_LIBRARY.find((item) => item.id === materialSelect.value)
    setInputValue('#vmMaterialName', material?.name ?? '')
    setInputValue('#vmElasticModulus', material?.elasticModulus ?? '')
    setInputValue('#vmPoissonRatio', material?.poissonRatio ?? '')
    setInputValue('#vmDensity', material?.density ?? '')
  })

  toolSelect?.addEventListener('change', () => {
    const tool = TOOL_LIBRARY.find((item) => item.id === toolSelect.value)
    setInputValue('#vmToolType', tool?.type ?? '')
    setInputValue('#vmDiameter', tool?.diameter ?? '')
    setInputValue('#vmTeeth', tool?.teeth ?? '')
    setInputValue('#vmHelixAngle', tool?.helix_angle ?? '')
    setInputValue('#vmImmersionAngle', tool?.immersion_angle ?? '')
    setInputValue('#vmCutterLength', tool?.cutter_length ?? '')
    setInputValue('#vmOverallLength', tool?.overall_length ?? '')
    const title = document.querySelector('[data-tool-preview-title]')
    if (title) title.textContent = toolTitleText(toolSelect.value)
    const summary = document.querySelector('[data-tool-summary]')
    if (summary) summary.textContent = toolSummaryText(currentToolParamsFromDialog())
    renderVirtualDialogPreviews()
  })

  workpiecePresetSelect?.addEventListener('change', () => {
    const workpiece = defaultWorkpieceParams(workpiecePresetSelect.value)
    setInputValue('#vmLength', workpiece.length)
    setInputValue('#vmHeight', workpiece.height)
    setInputValue('#vmThickness', workpiece.thickness)
    setInputValue('#vmBaseWidth', workpiece.base_width)
    setInputValue('#vmBaseHeight', workpiece.base_height)
    const dimensions = parseWorkpieceDimensionsFromDialog()
    const summary = document.querySelector('[data-preview-summary]')
    if (summary) summary.textContent = dimensions ? workpieceSummaryText(dimensions) : t('field.unknown')
    const geometrySummary = document.querySelector('[data-geometry-summary]')
    if (geometrySummary) geometrySummary.textContent = dimensions ? workpieceSummaryText(dimensions) : t('field.unknown')
    renderVirtualDialogPreviews()
  })

  workpieceSourceMode?.addEventListener('change', () => {
    updateWorkpieceSourcePanels()
    renderVirtualDialogPreviews()
  })
  geometryArtifactSelect?.addEventListener('change', () => {
    const artifact = (state.workflowState.geometry_artifacts ?? [])
      .find((item) => item.artifact_id === geometryArtifactSelect.value)
    const fileName = document.querySelector('#vmGeometryArtifactFileName')
    if (fileName) fileName.textContent = artifact?.data_ref?.imported_file_name ?? artifact?.artifact_id ?? t('files.unselected')
  })

  importGeometryArtifactButton?.addEventListener('click', () => geometryArtifactFile?.click())
  geometryArtifactFile?.addEventListener('change', async () => {
    const file = geometryArtifactFile.files?.[0]
    if (!file) return
    await importTriDexelArtifactFromFile(geometryArtifactFile, { targetNode: node })
  })

  importButton?.addEventListener('click', () => stiffnessFile?.click())
  stiffnessFile?.addEventListener('change', async () => {
    const file = stiffnessFile.files?.[0]
    if (!file) return
    try {
      const text = await readTextFile(file)
      const points = parseStiffnessKeyPoints(text)
      setInputValue('#vmKeyPoints', JSON.stringify(points, null, 2))
      const fileName = document.querySelector('#vmStiffnessFileName')
      const pointCount = document.querySelector('#vmStiffnessPointCount')
      if (fileName) fileName.textContent = file.name
      if (pointCount) pointCount.textContent = `${points.length} ${t('field.points')}`
      node.params.stiffness_file_name = file.name
    } catch (error) {
      setStatus(errorMessage(error, 'stiffness import failed'), 'error')
    } finally {
      stiffnessFile.value = ''
    }
  })

  importToolpathButton?.addEventListener('click', () => toolpathFile?.click())
  toolpathFile?.addEventListener('change', async () => {
    const file = toolpathFile.files?.[0]
    if (!file) return
    try {
      const text = await readTextFile(file)
      const toolpath = parseToolpathText(text)
      setInputValue('#vmToolpathJson', JSON.stringify(toolpath, null, 2))
      const fileName = document.querySelector('#vmToolpathFileName')
      if (fileName) fileName.textContent = file.name
      node.params.toolpath = toolpath
      node.params.toolpath_file_name = file.name
    } catch (error) {
      setStatus(errorMessage(error, 'toolpath import failed'), 'error')
    } finally {
      toolpathFile.value = ''
    }
  })

  dimensionInputs.forEach((input) => {
    input.addEventListener('input', () => {
      const dimensions = parseWorkpieceDimensionsFromDialog()
      const summary = document.querySelector('[data-preview-summary]')
      if (summary) summary.textContent = dimensions ? workpieceSummaryText(dimensions) : t('field.unknown')
      const geometrySummary = document.querySelector('[data-geometry-summary]')
      if (geometrySummary) geometrySummary.textContent = dimensions ? workpieceSummaryText(dimensions) : t('field.unknown')
      renderVirtualDialogPreviews()
    })
  })

  processInputs.forEach((input) => {
    input.addEventListener('input', () => {
      const summary = document.querySelector('[data-process-summary]')
      if (summary) summary.textContent = processSummaryText(currentProcessParamsFromDialog())
    })
  })

  document.querySelector('#vmCuttingMode')?.addEventListener('change', () => {
    const summary = document.querySelector('[data-process-summary]')
    if (summary) summary.textContent = processSummaryText(currentProcessParamsFromDialog())
  })

  toolInputs.forEach((input) => {
    input.addEventListener('input', () => {
      const summary = document.querySelector('[data-tool-summary]')
      if (summary) summary.textContent = toolSummaryText(currentToolParamsFromDialog())
      renderVirtualDialogPreviews()
    })
  })
}

function bindVirtualTabs() {
  const buttons = [...elements.dialogBody.querySelectorAll('[data-virtual-tab]')]
  const panels = [...elements.dialogBody.querySelectorAll('[data-virtual-panel]')]
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.virtualTab
      buttons.forEach((item) => item.classList.toggle('active', item === button))
      panels.forEach((panel) => panel.classList.toggle('active', panel.dataset.virtualPanel === target))
      updateVirtualPreviewPanel(target)
    })
  })
}

function updateVirtualPreviewPanel(activePanel = null) {
  const target = activePanel ?? document.querySelector('[data-virtual-tab].active')?.dataset.virtualTab ?? 'geometry'
  document.querySelectorAll('[data-preview-panel-for]').forEach((panel) => {
    const panelNames = String(panel.dataset.previewPanelFor ?? '')
      .split(/\s+/)
      .filter(Boolean)
    panel.hidden = !panelNames.includes(target)
  })
}

function bindCanvasOrbit(canvas, rotation, render) {
  if (!canvas) return
  let dragging = false
  let startX = 0
  let startY = 0
  let startRx = rotation.rx
  let startRz = rotation.rz

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true
    startX = event.clientX
    startY = event.clientY
    startRx = rotation.rx
    startRz = rotation.rz
    canvas.setPointerCapture?.(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return
    rotation.rx = clamp(startRx - (event.clientY - startY) * 0.01, -1.15, 0.2)
    rotation.rz = startRz + (event.clientX - startX) * 0.01
    render()
  })
  const stop = (event) => {
    dragging = false
    canvas.releasePointerCapture?.(event.pointerId)
  }
  canvas.addEventListener('pointerup', stop)
  canvas.addEventListener('pointercancel', stop)
}

function setInputValue(selector, value) {
  const input = document.querySelector(selector)
  if (input) input.value = value
}

function updateWorkpieceSourcePanels() {
  const mode = document.querySelector('#vmWorkpieceSourceMode')?.value ?? 'parametric'
  document.querySelectorAll('[data-workpiece-source-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.workpieceSourcePanel !== mode
  })
}

function parseWorkpieceDimensionsFromDialog() {
  const values = {
    baseHeight: numberValue(valueFromInput('#vmBaseHeight', ''), NaN),
    baseWidth: numberValue(valueFromInput('#vmBaseWidth', ''), NaN),
    height: numberValue(valueFromInput('#vmHeight', ''), NaN),
    length: numberValue(valueFromInput('#vmLength', ''), NaN),
    thickness: numberValue(valueFromInput('#vmThickness', ''), NaN),
  }
  if (!Object.values(values).every((value) => Number.isFinite(value) && value > 0)) return null
  if (values.baseHeight >= values.height) return null
  return { ...values, wallHeight: values.height - values.baseHeight }
}

function parseWorkpieceDimensionsFromParams(params) {
  const values = {
    baseHeight: numberValue(params.workpiece.base_height, NaN),
    baseWidth: numberValue(params.workpiece.base_width, NaN),
    height: numberValue(params.workpiece.height, NaN),
    length: numberValue(params.workpiece.length, NaN),
    thickness: numberValue(params.workpiece.thickness, NaN),
  }
  if (!Object.values(values).every((value) => Number.isFinite(value) && value > 0)) return null
  if (values.baseHeight >= values.height) return null
  return { ...values, wallHeight: values.height - values.baseHeight }
}

function workpieceSummaryText(dimensions) {
  return `L ${formatNumber(dimensions.length)} / W ${formatNumber(dimensions.baseWidth)} / H1 ${formatNumber(dimensions.height)} / t ${formatNumber(dimensions.thickness)}`
}

function fallbackWorkpieceDimensions() {
  return { baseHeight: 16, baseWidth: 64, height: 56, length: 120, thickness: 3, wallHeight: 40 }
}

function currentToolParamsFromDialog() {
  return {
    cutter_length: valueFromInput('#vmCutterLength', '10'),
    diameter: valueFromInput('#vmDiameter', '4.0'),
    helix_angle: valueFromInput('#vmHelixAngle', '30'),
    immersion_angle: valueFromInput('#vmImmersionAngle', '90'),
    overall_length: valueFromInput('#vmOverallLength', '32'),
    teeth: valueFromInput('#vmTeeth', '2'),
    type: valueFromInput('#vmToolType', 'flat_end_mill'),
  }
}

function currentProcessParamsFromDialog() {
  return {
    axial_depth: valueFromInput('#vmAxialDepth', '10'),
    cutting_mode: document.querySelector('#vmCuttingMode')?.value ?? 'down_milling',
    design_surface_thickness: valueFromInput('#vmDesignSurfaceThickness', ''),
    feed_rate: valueFromInput('#vmFeedRate', '48'),
    radial_depth: valueFromInput('#vmRadialDepth', '1.0'),
    spindle_speed: valueFromInput('#vmSpindleSpeed', '7200'),
  }
}

function workpieceSourceFromDialog(node) {
  const mode = document.querySelector('#vmWorkpieceSourceMode')?.value
    ?? node.params?.workpiece_source?.mode
    ?? 'parametric'
  if (mode === 'file') {
    const artifactId = document.querySelector('#vmGeometryArtifactSelect')?.value
      ?? node.params?.workpiece_source?.geometry_artifact_id
      ?? null
    const artifact = (state.workflowState.geometry_artifacts ?? [])
      .find((item) => item.artifact_id === artifactId)
    return {
      file_name: node.params?.workpiece_source?.file_name ?? artifact?.data_ref?.imported_file_name ?? null,
      geometry_artifact_id: artifactId || null,
      mode,
      upstream_virtual_node_id: null,
    }
  }
  if (mode === 'upstream_node') {
    return {
      file_name: null,
      geometry_artifact_id: null,
      mode,
      upstream_virtual_node_id: document.querySelector('#vmUpstreamVirtualNode')?.value || null,
    }
  }
  return {
    file_name: null,
    geometry_artifact_id: null,
    mode: 'parametric',
    upstream_virtual_node_id: null,
  }
}

function toolSummaryText(tool) {
  return `D ${formatNumber(tool.diameter)} / Z ${tool.teeth || '--'} / L1 ${formatNumber(tool.cutter_length)}`
}

function processSummaryText(process) {
  return `n ${process.spindle_speed || '--'} / F ${process.feed_rate || '--'} / ae ${process.radial_depth || '--'}`
}

function toolTitleText(toolId) {
  return TOOL_LIBRARY.find((tool) => tool.id === toolId)?.label ?? t('files.unselected')
}

function renderVirtualDialogPreviews() {
  renderWorkpieceThreePreview(document.querySelector('#vmWorkpiecePreview'), parseWorkpieceDimensionsFromDialog() ?? fallbackWorkpieceDimensions())
  renderToolImagePreview(document.querySelector('#vmToolPreviewImage'), currentToolParamsFromDialog())
}

function renderToolImagePreview(image, tool) {
  if (!image) return
  const toolId = document.querySelector('#vmToolSelect')?.value || tool.type
  const title = toolTitleText(toolId)
  image.src = toolImageUrl(toolId)
  image.alt = title
  const details = document.querySelector('[data-tool-preview-details]')
  if (details) details.innerHTML = toolPreviewDetailsHtml(tool)
}

function toolImageUrl(toolId) {
  const tool = TOOL_LIBRARY.find((item) => item.id === toolId)
  if (tool?.imageUrl) return tool.imageUrl
  return './tool-library/flat-end-mill.png'
}

function toolPreviewDetailsHtml(tool) {
  return `
    <dt>${escapeHtml(t('param.diameter'))}</dt><dd>${escapeHtml(formatNumber(tool.diameter))} mm</dd>
    <dt>${escapeHtml(t('param.teeth'))}</dt><dd>${escapeHtml(tool.teeth || '--')}</dd>
    <dt>L1 / L2</dt><dd>${escapeHtml(formatNumber(tool.cutter_length))} / ${escapeHtml(formatNumber(tool.overall_length))} mm</dd>
  `
}

function renderWorkpieceThreePreview(mount, dimensions) {
  if (!mount) return
  if (!activeWorkpiecePreview || activeWorkpiecePreview.mount !== mount) {
    disposeActiveWorkpiecePreview()
    activeWorkpiecePreview = createWorkpieceThreePreview(mount)
  }
  updateWorkpieceThreePreview(activeWorkpiecePreview, dimensions)
}

function createWorkpieceThreePreview(mount) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#f5f8fa')
  scene.up.set(0, 0, 1)

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  Object.assign(renderer.domElement.style, {
    cursor: 'grab',
    display: 'block',
    height: '100%',
    inset: '0',
    outline: 'none',
    position: 'absolute',
    touchAction: 'none',
    width: '100%',
  })
  mount.appendChild(renderer.domElement)

  const camera = new THREE.PerspectiveCamera(38, 4 / 3, 0.1, 5000)
  camera.up.set(0, 0, 1)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.enableRotate = true
  controls.enableZoom = true
  controls.dampingFactor = 0.08
  controls.rotateSpeed = 0.72

  renderer.domElement.addEventListener('pointerdown', () => {
    renderer.domElement.style.cursor = 'grabbing'
  })
  renderer.domElement.addEventListener('pointerup', () => {
    renderer.domElement.style.cursor = 'grab'
  })
  renderer.domElement.addEventListener('pointercancel', () => {
    renderer.domElement.style.cursor = 'grab'
  })

  scene.add(new THREE.HemisphereLight('#ffffff', '#9aa9b5', 1.7))
  const keyLight = new THREE.DirectionalLight('#ffffff', 2.1)
  scene.add(keyLight)

  const modelGroup = new THREE.Group()
  const guideGroup = new THREE.Group()
  scene.add(modelGroup)
  scene.add(guideGroup)

  const resize = () => {
    const width = Math.max(1, mount.clientWidth)
    const height = Math.max(1, mount.clientHeight)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(mount)
  resize()

  let frame = 0
  const animate = () => {
    controls.update()
    renderer.render(scene, camera)
    frame = window.requestAnimationFrame(animate)
  }
  animate()

  return { camera, controls, frame, guideGroup, keyLight, modelGroup, mount, observer, renderer, scene }
}

function updateWorkpieceThreePreview(preview, dimensions) {
  clearThreeGroup(preview.modelGroup)
  clearThreeGroup(preview.guideGroup)

  const span = Math.max(dimensions.length, dimensions.baseWidth, dimensions.height)
  preview.camera.far = span * 20
  preview.camera.position.set(dimensions.length * 0.76, span * 0.9, dimensions.height * 0.8 + span * 0.2)
  preview.camera.updateProjectionMatrix()
  preview.controls.target.set(dimensions.length / 2, 0, dimensions.height / 2)
  preview.controls.update()
  preview.keyLight.position.set(-span * 0.25, span * 0.7, span)

  const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#8fa4b3', metalness: 0.06, roughness: 0.54 })
  const wallMaterial = new THREE.MeshStandardMaterial({ color: '#b7c4cc', metalness: 0.04, roughness: 0.5 })
  const edgeMaterial = new THREE.LineBasicMaterial({ color: '#536b7a', transparent: true, opacity: 0.72 })

  addWorkpieceBox(
    preview.modelGroup,
    [dimensions.length, dimensions.baseWidth, dimensions.baseHeight],
    [dimensions.length / 2, 0, dimensions.baseHeight / 2],
    bodyMaterial,
    edgeMaterial,
  )
  addWorkpieceBox(
    preview.modelGroup,
    [dimensions.length, dimensions.thickness, dimensions.wallHeight],
    [dimensions.length / 2, 0, dimensions.baseHeight + dimensions.wallHeight / 2],
    wallMaterial,
    edgeMaterial,
  )
  addWorkpieceDimensionGuides(preview.guideGroup, dimensions, span)
}

function addWorkpieceBox(group, size, position, material, edgeMaterial) {
  const geometry = new THREE.BoxGeometry(size[0], size[1], size[2])
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(position[0], position[1], position[2])
  mesh.castShadow = true
  mesh.receiveShadow = true
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edgeMaterial)
  mesh.add(edges)
  group.add(mesh)
}

function addWorkpieceDimensionGuides(group, dimensions, span) {
  const gap = Math.max(5, span * 0.085)
  const lineMaterial = new THREE.LineBasicMaterial({ color: '#174457', transparent: true, opacity: 0.82, depthTest: false })
  const leaderMaterial = new THREE.LineBasicMaterial({ color: '#174457', transparent: true, opacity: 0.46, depthTest: false })
  const headMaterial = new THREE.MeshBasicMaterial({ color: '#174457', transparent: true, opacity: 0.9, depthTest: false })

  const lengthStart = new THREE.Vector3(0, -dimensions.baseWidth / 2 - gap, dimensions.baseHeight * 0.45)
  const lengthEnd = new THREE.Vector3(dimensions.length, -dimensions.baseWidth / 2 - gap, dimensions.baseHeight * 0.45)
  const widthStart = new THREE.Vector3(-gap * 0.65, -dimensions.baseWidth / 2, dimensions.baseHeight * 0.65)
  const widthEnd = new THREE.Vector3(-gap * 0.65, dimensions.baseWidth / 2, dimensions.baseHeight * 0.65)
  const heightStart = new THREE.Vector3(dimensions.length + gap, dimensions.baseWidth / 2 + gap * 0.35, 0)
  const heightEnd = new THREE.Vector3(dimensions.length + gap, dimensions.baseWidth / 2 + gap * 0.35, dimensions.height)
  const baseHeightStart = new THREE.Vector3(dimensions.length + gap * 0.5, -dimensions.baseWidth / 2 - gap * 0.35, 0)
  const baseHeightEnd = new THREE.Vector3(dimensions.length + gap * 0.5, -dimensions.baseWidth / 2 - gap * 0.35, dimensions.baseHeight)

  addLeaderLine3d(group, new THREE.Vector3(0, -dimensions.baseWidth / 2, dimensions.baseHeight * 0.45), lengthStart, leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(dimensions.length, -dimensions.baseWidth / 2, dimensions.baseHeight * 0.45), lengthEnd, leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(0, -dimensions.baseWidth / 2, dimensions.baseHeight * 0.65), widthStart, leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(0, dimensions.baseWidth / 2, dimensions.baseHeight * 0.65), widthEnd, leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(dimensions.length, dimensions.baseWidth / 2, 0), heightStart, leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(dimensions.length, dimensions.baseWidth / 2, dimensions.height), heightEnd, leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(dimensions.length, -dimensions.baseWidth / 2, 0), baseHeightStart, leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(dimensions.length, -dimensions.baseWidth / 2, dimensions.baseHeight), baseHeightEnd, leaderMaterial)

  addOutwardDimensionLine3d(group, lengthStart, lengthEnd, span, lineMaterial, headMaterial)
  addOutwardDimensionLine3d(group, widthStart, widthEnd, span, lineMaterial, headMaterial)
  addOutwardDimensionLine3d(group, heightStart, heightEnd, span, lineMaterial, headMaterial)
  addOutwardDimensionLine3d(group, baseHeightStart, baseHeightEnd, span, lineMaterial, headMaterial)

  const thicknessZ = dimensions.baseHeight + dimensions.wallHeight * 0.66
  const thicknessX = dimensions.length * 0.6
  const halfThickness = dimensions.thickness / 2
  addLeaderLine3d(group, new THREE.Vector3(thicknessX, halfThickness, thicknessZ), new THREE.Vector3(thicknessX, halfThickness + gap * 0.18, thicknessZ), leaderMaterial)
  addLeaderLine3d(group, new THREE.Vector3(thicknessX, -halfThickness, thicknessZ), new THREE.Vector3(thicknessX, -halfThickness - gap * 0.18, thicknessZ), leaderMaterial)
  addOneWayArrow3d(group, new THREE.Vector3(thicknessX, halfThickness + gap * 0.72, thicknessZ), new THREE.Vector3(thicknessX, halfThickness, thicknessZ), span, lineMaterial, headMaterial)
  addOneWayArrow3d(group, new THREE.Vector3(thicknessX, -halfThickness - gap * 0.72, thicknessZ), new THREE.Vector3(thicknessX, -halfThickness, thicknessZ), span, lineMaterial, headMaterial)

  ;[
    ['L', lengthStart.clone().lerp(lengthEnd, 0.5).add(new THREE.Vector3(0, -gap * 0.34, 0))],
    ['W', widthStart.clone().lerp(widthEnd, 0.5).add(new THREE.Vector3(-gap * 0.34, 0, 0))],
    ['H1', heightStart.clone().lerp(heightEnd, 0.5).add(new THREE.Vector3(gap * 0.34, 0, 0))],
    ['H2', baseHeightStart.clone().lerp(baseHeightEnd, 0.5).add(new THREE.Vector3(gap * 0.34, 0, 0))],
    ['t', new THREE.Vector3(thicknessX, 0, thicknessZ + gap * 0.36)],
  ].forEach(([text, position]) => {
    const label = createDimensionLabel(text, span)
    label.position.copy(position)
    group.add(label)
  })
}

function addLine3d(group, start, end, material) {
  const geometry = new THREE.BufferGeometry().setFromPoints([start, end])
  const line = new THREE.Line(geometry, material)
  line.renderOrder = 18
  group.add(line)
}

function addLeaderLine3d(group, anchor, dimensionPoint, material) {
  addLine3d(group, anchor, dimensionPoint, material)
}

function addArrowHead3d(group, tip, direction, span, material) {
  if (direction.lengthSq() < 1e-10) return
  const unit = direction.clone().normalize()
  const headLength = Math.max(1.8, span * 0.032)
  const headWidth = Math.max(0.85, span * 0.015)
  const cone = new THREE.Mesh(new THREE.ConeGeometry(headWidth, headLength, 24), material)
  cone.position.copy(tip).addScaledVector(unit, -headLength * 0.5)
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit)
  cone.renderOrder = 19
  group.add(cone)
}

function addOutwardDimensionLine3d(group, start, end, span, lineMaterial, headMaterial) {
  addLine3d(group, start, end, lineMaterial)
  const center = start.clone().lerp(end, 0.5)
  addArrowHead3d(group, start, start.clone().sub(center), span, headMaterial)
  addArrowHead3d(group, end, end.clone().sub(center), span, headMaterial)
}

function addOneWayArrow3d(group, start, end, span, lineMaterial, headMaterial) {
  addLine3d(group, start, end, lineMaterial)
  addArrowHead3d(group, end, end.clone().sub(start), span, headMaterial)
}

function createDimensionLabel(text, span) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = 'rgba(255,255,255,0.86)'
    context.strokeStyle = 'rgba(16,38,56,0.22)'
    context.lineWidth = 4
    roundedRect(context, 50, 22, 156, 84, 24)
    context.fill()
    context.stroke()
    context.fillStyle = '#102638'
    context.font = '800 56px "Microsoft YaHei", Arial, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, canvas.width / 2, canvas.height / 2 + 1)
  }
  const texture = new THREE.CanvasTexture(canvas)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }))
  const labelHeight = Math.max(5.2, span * 0.085)
  sprite.scale.set(labelHeight * 2.1, labelHeight, 1)
  sprite.renderOrder = 20
  return sprite
}

function clearThreeGroup(group) {
  while (group.children.length) {
    const child = group.children[0]
    group.remove(child)
    disposeThreeObject(child)
  }
}

function disposeThreeObject(object) {
  if (!object) return
  object.traverse?.((child) => {
    child.geometry?.dispose?.()
    const materials = Array.isArray(child.material) ? child.material : child.material ? [child.material] : []
    materials.forEach((material) => {
      material.map?.dispose?.()
      material.dispose?.()
    })
  })
}

function disposeActiveWorkpiecePreview() {
  if (!activeWorkpiecePreview) return
  window.cancelAnimationFrame(activeWorkpiecePreview.frame)
  activeWorkpiecePreview.observer.disconnect()
  activeWorkpiecePreview.controls.dispose()
  disposeThreeObject(activeWorkpiecePreview.scene)
  activeWorkpiecePreview.renderer.dispose()
  activeWorkpiecePreview.renderer.domElement.remove()
  activeWorkpiecePreview = null
}

function drawWorkpiecePreviewCanvas(canvas, dimensions, rotation) {
  const context = prepareCanvas(canvas)
  if (!context) return
  const { ctx, height, width } = context
  drawCanvasBackground(ctx, width, height)
  const boxes = [
    {
      color: '#8fa4b3',
      max: [dimensions.length / 2, dimensions.baseWidth / 2, dimensions.baseHeight / 2],
      min: [-dimensions.length / 2, -dimensions.baseWidth / 2, -dimensions.baseHeight / 2],
    },
    {
      color: '#b7c4cc',
      max: [dimensions.length / 2, dimensions.thickness / 2, dimensions.baseHeight / 2 + dimensions.wallHeight],
      min: [-dimensions.length / 2, -dimensions.thickness / 2, dimensions.baseHeight / 2],
    },
  ]
  const span = Math.max(dimensions.length, dimensions.baseWidth, dimensions.height)
  const scale = Math.min(width * 0.58, height * 0.62) / span
  const faces = boxes.flatMap((box) => boxFaces(box, rotation, scale, width, height))
  faces.sort((a, b) => a.depth - b.depth)
  faces.forEach((face) => drawFace(ctx, face))
  drawPreviewLabel(ctx, 'L', width * 0.48, height * 0.86)
  drawPreviewLabel(ctx, 'W', width * 0.17, height * 0.63)
  drawPreviewLabel(ctx, 'H1', width * 0.81, height * 0.34)
  drawPreviewLabel(ctx, 'H2', width * 0.78, height * 0.68)
  drawPreviewLabel(ctx, 't', width * 0.55, height * 0.34)
}

function drawToolPreviewCanvas(canvas, tool, rotation) {
  const context = prepareCanvas(canvas)
  if (!context) return
  const { ctx, height, width } = context
  drawCanvasBackground(ctx, width, height)
  const diameter = Math.max(2, numberValue(tool.diameter, 4))
  const cutter = Math.max(6, numberValue(tool.cutter_length, 10))
  const overall = Math.max(cutter + 8, numberValue(tool.overall_length, 32))
  const radius = diameter / 2
  const scale = Math.min(width * 0.52 / Math.max(diameter * 3, 14), height * 0.74 / overall)
  const segments = 32
  const topZ = overall / 2
  const cutterTop = topZ - cutter
  const points = []
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    points.push({
      bottom: project3d([x, y, -overall / 2], rotation, scale, width, height),
      cutterTop: project3d([x, y, cutterTop], rotation, scale, width, height),
      top: project3d([x, y, topZ], rotation, scale, width, height),
      shade: 0.68 + Math.cos(angle - rotation.rz) * 0.18,
    })
  }
  for (let i = 0; i < segments; i += 1) {
    const next = points[(i + 1) % segments]
    const current = points[i]
    drawPolygon(ctx, [current.top, next.top, next.cutterTop, current.cutterTop], shadeColor('#96a7b3', current.shade), '#536b7a')
    drawPolygon(ctx, [current.cutterTop, next.cutterTop, next.bottom, current.bottom], shadeColor('#6f8491', current.shade), '#425563')
  }
  for (let i = 0; i < 3; i += 1) {
    const start = project3d([Math.cos(i * 2.1) * radius * 0.92, Math.sin(i * 2.1) * radius * 0.92, cutterTop], rotation, scale, width, height)
    const end = project3d([Math.cos(i * 2.1 + 1.4) * radius * 0.92, Math.sin(i * 2.1 + 1.4) * radius * 0.92, -overall / 2], rotation, scale, width, height)
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.strokeStyle = 'rgba(29,95,145,0.55)'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  drawPreviewLabel(ctx, `D ${formatNumber(diameter)}`, width * 0.24, height * 0.72)
  drawPreviewLabel(ctx, `L1 ${formatNumber(cutter)}`, width * 0.72, height * 0.62)
}

function prepareCanvas(canvas) {
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = Math.max(1, Math.round((rect.width || canvas.width) * dpr))
  const height = Math.max(1, Math.round((rect.height || canvas.height) * dpr))
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  return { ctx, height, width }
}

function drawCanvasBackground(ctx, width, height) {
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#f5f8fa'
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#e2e9f0'
  ctx.lineWidth = 1
  const step = 24
  for (let x = 0; x < width; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = 0; y < height; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
}

function boxFaces(box, rotation, scale, width, height) {
  const [x0, y0, z0] = box.min
  const [x1, y1, z1] = box.max
  const vertices = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ].map((point) => project3d(point, rotation, scale, width, height))
  const faceIndices = [
    [0, 1, 2, 3, 0.72],
    [4, 5, 6, 7, 1.12],
    [0, 1, 5, 4, 0.88],
    [1, 2, 6, 5, 0.98],
    [2, 3, 7, 6, 0.82],
    [3, 0, 4, 7, 0.78],
  ]
  return faceIndices.map(([a, b, c, d, shade]) => {
    const points = [vertices[a], vertices[b], vertices[c], vertices[d]]
    return {
      color: shadeColor(box.color, shade),
      depth: average(points.map((point) => point.depth)) ?? 0,
      points,
      stroke: '#536b7a',
    }
  })
}

function project3d(point, rotation, scale, width, height) {
  let [x, y, z] = point
  const cosZ = Math.cos(rotation.rz)
  const sinZ = Math.sin(rotation.rz)
  const zx = x * cosZ - y * sinZ
  const zy = x * sinZ + y * cosZ
  x = zx
  y = zy
  const cosX = Math.cos(rotation.rx)
  const sinX = Math.sin(rotation.rx)
  const yy = y * cosX - z * sinX
  const zz = y * sinX + z * cosX
  const distance = 600
  const perspective = distance / (distance + zz)
  return {
    depth: zz,
    x: width / 2 + x * scale * perspective,
    y: height * 0.56 - yy * scale * perspective,
  }
}

function drawFace(ctx, face) {
  drawPolygon(ctx, face.points, face.color, face.stroke)
}

function drawPolygon(ctx, points, fill, stroke) {
  ctx.beginPath()
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y)
    else ctx.lineTo(point.x, point.y)
  })
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.lineWidth = 1.2
  ctx.stroke()
}

function drawPreviewLabel(ctx, text, x, y) {
  ctx.save()
  ctx.font = '800 12px "Microsoft YaHei", Arial, sans-serif'
  const width = ctx.measureText(text).width + 14
  ctx.fillStyle = 'rgba(255,255,255,0.88)'
  ctx.strokeStyle = 'rgba(23,68,87,0.22)'
  roundedRect(ctx, x - width / 2, y - 11, width, 22, 11)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#173f56'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y + 0.5)
  ctx.restore()
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
}

function shadeColor(hex, factor) {
  const normalized = hex.replace('#', '')
  const channels = [0, 2, 4].map((start) => Number.parseInt(normalized.slice(start, start + 2), 16))
  return `rgb(${channels.map((value) => clamp(Math.round(value * factor), 0, 255)).join(', ')})`
}

function sampleRatioLabel(value) {
  if (value === '0.5') return t('param.half')
  if (value === '0.25') return t('param.quarter')
  return t('param.full')
}

function outputTypeLabel(type) {
  if (type === 'wall_error') return t('node.wtcInputMeta')
  if (type === 'compensation_plan') return t('node.wtcOutputMeta')
  if (type === 'pose') return t('result.pose')
  if (type === 'point_cloud_pair') return t('node.inputMeta')
  return type ?? t('field.unknown')
}

function registrationSampleSize(node) {
  if (node.params.sample_ratio === 'full') return '0'
  const input = groupInput(node.groupId)
  const ratio = Number(node.params.sample_ratio)
  const sourcePoints = Number(input?.geometry?.source?.points)
  const targetPoints = Number(input?.geometry?.target?.points)
  if (!Number.isFinite(ratio) || !Number.isFinite(sourcePoints) || !Number.isFinite(targetPoints)) return '0'
  return String(Math.max(1, Math.floor(Math.min(sourcePoints, targetPoints) * ratio)))
}

function pointsPreviewText(points) {
  if (!points.length) return t('result.empty')
  const first = points[0]
  return `${first.id ?? 'point'} (${formatNumber(first.x)}, ${formatNumber(first.y)}, ${formatNumber(first.z)})`
}

function boundsFromErrorPoints(points) {
  return points.reduce((bounds, point) => {
    const vector = [Number(point.x), Number(point.y), Number(point.z)]
    return vector.every(Number.isFinite) ? extendBounds(bounds, vector) : bounds
  }, null)
}

function extendBounds(bounds, point) {
  if (!bounds) return { min: [...point], max: [...point] }
  return {
    min: bounds.min.map((value, index) => Math.min(value, point[index])),
    max: bounds.max.map((value, index) => Math.max(value, point[index])),
  }
}

function average(values) {
  const numeric = values.map(Number).filter(Number.isFinite)
  if (!numeric.length) return null
  return numeric.reduce((sum, value) => sum + value, 0) / numeric.length
}

function poseSummaryHtml(pose) {
  if (!pose) return `<p class="muted">${escapeHtml(t('result.empty'))}</p>`
  const translation = pose.translation_xyz ?? [0, 0, 0]
  const angles = pose.angles_xyz_degrees ?? [0, 0, 0]
  const rows = [
    ['X', translation[0], ''],
    ['Y', translation[1], ''],
    ['Z', translation[2], ''],
    ['Rx', angles[0], 'deg'],
    ['Ry', angles[1], 'deg'],
    ['Rz', angles[2], 'deg'],
  ]
  return `
    <div class="metric-grid">
      ${rows.map(([label, value, unit]) => `
        <div class="metric">
          <span>${label}</span>
          <strong>${escapeHtml(formatNumber(value))}${unit ? ` ${unit}` : ''}</strong>
        </div>
      `).join('')}
    </div>
  `
}

function matrixHtml(matrix) {
  if (!Array.isArray(matrix)) return `<p class="muted">${escapeHtml(t('result.empty'))}</p>`
  return `
    <table class="matrix-table">
      ${matrix.map((row) => `<tr>${row.map((value) => `<td>${escapeHtml(formatNumber(value))}</td>`).join('')}</tr>`).join('')}
    </table>
  `
}

function poseFromTransform(transform) {
  if (!Array.isArray(transform) || transform.length < 4) return null
  const rotation = transform.slice(0, 3).map((row) => row.slice(0, 3))
  const translation = transform.slice(0, 3).map((row) => row[3] ?? 0)
  const sy = Math.hypot(rotation[0][0], rotation[1][0])
  let roll
  let pitch
  let yaw
  if (sy > 1e-9) {
    roll = Math.atan2(rotation[2][1], rotation[2][2])
    pitch = Math.atan2(-rotation[2][0], sy)
    yaw = Math.atan2(rotation[1][0], rotation[0][0])
  } else {
    roll = Math.atan2(-rotation[1][2], rotation[1][1])
    pitch = Math.atan2(-rotation[2][0], sy)
    yaw = 0
  }
  return {
    angles_xyz_degrees: [roll, pitch, yaw].map((value) => (value * 180) / Math.PI),
    angles_xyz_radians: [roll, pitch, yaw],
    rotation_matrix: rotation,
    translation_xyz: translation,
  }
}

function compactWorkflowBody(body) {
  const cloneBody = clone(body)
  const result = cloneBody.result
  if (result && typeof result === 'object') {
    ;['transformed_source_points', 'target_points', 'signed_deviations'].forEach((key) => {
      if (Array.isArray(result[key])) result[key] = `[${result[key].length} rows omitted in platform view]`
    })
  }
  return cloneBody
}

function formatNumber(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return '--'
  if (Math.abs(numeric) >= 100) return numeric.toFixed(2)
  if (Math.abs(numeric) >= 1) return numeric.toFixed(4)
  if (numeric === 0) return '0'
  return numeric.toPrecision(4)
}

function formatStiffnessAverageValue(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return ''
  return String(Number(numeric.toPrecision(12)))
}

function formatParameterValue(value, fallback = '--') {
  if (value == null || value === '') return fallback
  const numeric = Number(value)
  return Number.isFinite(numeric) ? formatNumber(numeric) : String(value)
}

function formatCount(value) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric.toLocaleString() : t('field.unknown')
}

function formatBounds(bounds) {
  if (!bounds) return t('field.unknown')
  const min = bounds.min.map(formatNumber).join(', ')
  const max = bounds.max.map(formatNumber).join(', ')
  return `min [${min}] / max [${max}]`
}

function numberOrNull(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function numberValue(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function positiveNumber(value, label) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${label} must be a positive number.`)
  return parsed
}

function integerValue(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? parsed : fallback
}

function valueFromInput(selector, fallback) {
  const value = document.querySelector(selector)?.value?.trim()
  return value || fallback
}

function normalizeApiBase(value) {
  return String(value ?? '').replace(/\/$/, '')
}

function setStatus(message, tone) {
  elements.graphStatus.textContent = message
  delete elements.graphStatus.dataset.runtimePreviewStatus
  document.body.dataset.status = tone
  state.workbenchStatus = {
    fact: String(message ?? '').trim(),
    severity: tone === 'error' ? 'error' : tone === 'warning' ? 'warning' : 'info',
    tone: String(tone ?? '').trim() || 'neutral',
  }
  renderWorkbenchStatus()
}


function canPreviewVirtualNode(node) {
  if (node?.type !== 'virtual') return false
  return (node.data?.wallErrorPoints ?? []).some((point) => Number.isFinite(Number(point.error)))
}

function setMenuButtonState(button, visible, enabled = true) {
  if (!button) return
  button.hidden = !visible
  button.disabled = !enabled
}

function updateNodeContextMenuForSelection(node = selectedNode()) {
  const hasNode = Boolean(node)
  const hasProcessApp = Boolean(node?.type === 'process' || node?.groupId)
  const isVirtual = node?.type === 'virtual'

  setMenuButtonState(elements.menuConfigure, hasNode)
  setMenuButtonState(elements.menuRun, hasNode)
  setMenuButtonState(elements.menuOpenApp, hasNode && hasProcessApp)
  setMenuButtonState(elements.menuPreviewCutting, hasNode && isVirtual, canPreviewVirtualNode(node))
  setMenuButtonState(elements.menuDeleteNode, hasNode)
}

function showNodeMenu(x, y) {
  hideEdgeMenu()
  updateNodeContextMenuForSelection(selectedNode())
  elements.nodeMenu.style.left = `${x}px`
  elements.nodeMenu.style.top = `${y}px`
  elements.nodeMenu.classList.add('visible')
  focusFirstEnabledNodeMenuItem()
}

function focusFirstEnabledNodeMenuItem() {
  elements.nodeMenu?.querySelector('button:not([hidden]):not([disabled])')?.focus()
}

function hideNodeMenu() {
  elements.nodeMenu?.classList.remove('visible')
}

function showEdgeMenu(x, y, edgeIndex) {
  if (!Number.isInteger(edgeIndex) || !state.edges[edgeIndex]) return
  hideNodeMenu()
  state.selectedEdgeIndex = edgeIndex
  elements.edgeMenu.style.left = `${x}px`
  elements.edgeMenu.style.top = `${y}px`
  elements.edgeMenu.classList.add('visible')
}

function hideEdgeMenu() {
  elements.edgeMenu?.classList.remove('visible')
  state.selectedEdgeIndex = null
}

function errorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback
}

function defaultApiBase() {
  const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:'
  const host = window.location.hostname || 'localhost'
  return `${protocol}//${host}/api/process-a`
}

function defaultStandaloneUrl() {
  const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:'
  const host = window.location.hostname || 'localhost'
  return `${protocol}//${host}/`
}

function defaultWallCompensationApiBase() {
  return '/api/wall-thickness-compensation'
}

function defaultWallCompensationStandaloneUrl() {
  return defaultLegacyCompensationStandaloneUrl()
}

function defaultVirtualMachiningApiBase() {
  return '/api/virtual-machining'
}

function defaultLegacyCompensationStandaloneUrl() {
  const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:'
  const host = window.location.hostname || 'localhost'
  return `${protocol}//${host}:18080/`
}

function defaultWallErrorPoints() {
  return [
    { id: 'K1_J1_I1', x: 0, y: 56, z: 60, stiffness: 1200, error: 0.08 },
    { id: 'K1_J2_I1', x: 0, y: 36, z: 60, stiffness: 980, error: 0.11 },
    { id: 'K1_J3_I1', x: 0, y: 16, z: 60, stiffness: 860, error: 0.13 },
  ]
}

function defaultStiffnessPoints() {
  return defaultVirtualStiffnessPoints()
}

function defaultVirtualMachiningParameters() {
  return normalizeVirtualMachiningParams({
    key_points: JSON.stringify(defaultStiffnessPoints(), null, 2),
    material_id: '7075-T6',
    material: {
      density: '2.81',
      elasticModulus: '71.7',
      name: '7075-T6',
      poissonRatio: '0.33',
    },
    model_version: 'v1.0',
    process: {
      axial_depth: '10',
      cutting_mode: 'down_milling',
      feed_rate: '48',
      radial_depth: '1.0',
      spindle_speed: '7200',
    },
    stiffness_file_name: DEFAULT_STIFFNESS_FILE_NAME,
    stiffness_file_path_hint: DEFAULT_STIFFNESS_FILE_PATH,
    tool: {
      cutter_length: '10',
      diameter: '4.0',
      helix_angle: '30',
      immersion_angle: '90',
      overall_length: '32',
      teeth: '2',
      type: 'flat_end_mill',
    },
    tool_id: 'flat_end_mill',
    toolpath: null,
    toolpath_file_name: '',
    workpiece: defaultWorkpieceParams('default-thinwall'),
    workpiece_preset_id: 'default-thinwall',
  })
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
