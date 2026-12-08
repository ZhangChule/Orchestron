const WORKBENCH_COMMANDS = Object.freeze([
  {
    id: 'runWorkflow',
    elementKey: 'runWorkflow',
    handlerKey: 'runWorkflowAll',
    iconName: 'run',
    accessibleLabel: '运行工作流',
    tooltip: '运行当前工作流中的全部可执行节点',
  },
  {
    id: 'runFromSelected',
    elementKey: 'runFromSelected',
    handlerKey: 'runWorkflowFromSelected',
    iconName: 'run-selected',
    accessibleLabel: '从所选节点运行',
    tooltip: '从当前选中的节点开始运行',
  },
  {
    id: 'arrangeCanvas',
    elementKey: 'resetLayout',
    handlerKey: 'resetLayout',
    iconName: 'arrange',
    accessibleLabel: '整理画布',
    tooltip: '使用现有布局规则整理画布节点',
  },
  {
    id: 'importSnapshot',
    elementKey: 'importRunSnapshot',
    handlerKey: 'openRunSnapshotImport',
    iconName: 'import',
    accessibleLabel: '导入运行快照',
    tooltip: '从 JSON 文件导入运行快照',
  },
  {
    id: 'exportSnapshot',
    elementKey: 'exportRunSnapshot',
    handlerKey: 'exportCurrentRunSnapshot',
    iconName: 'export',
    accessibleLabel: '导出运行快照',
    tooltip: '将当前运行状态导出为 JSON 快照',
  },
])

export function createWorkbenchCommandDescriptors() {
  return WORKBENCH_COMMANDS.map((command) => ({ ...command }))
}

export function createWorkbenchStatusDescriptor({
  fact = '',
  severity = 'info',
  tone = 'neutral',
  accessibleLabelPrefix = '',
} = {}) {
  const normalizedFact = String(fact).trim()
  const normalizedPrefix = String(accessibleLabelPrefix).trim()
  return {
    fact: normalizedFact,
    severity: String(severity).trim() || 'info',
    tone: String(tone).trim() || 'neutral',
    accessibleLabel: normalizedPrefix && normalizedFact
      ? `${normalizedPrefix}: ${normalizedFact}`
      : normalizedPrefix || normalizedFact,
  }
}
