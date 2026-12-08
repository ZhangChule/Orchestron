export const VM_ERROR_DEFAULT_COLUMNS = Object.freeze([
  Object.freeze({ key: 'pointId', labelKey: 'results.column.pointId' }),
  Object.freeze({ key: 'xMm', labelKey: 'results.column.xMm' }),
  Object.freeze({ key: 'yMm', labelKey: 'results.column.yMm' }),
  Object.freeze({ key: 'zMm', labelKey: 'results.column.zMmBackendPrediction' }),
  Object.freeze({ key: 'designSurfaceErrorMm', labelKey: 'results.column.designSurfaceErrorMm' }),
])

export const VM_ERROR_OPTIONAL_COLUMNS = Object.freeze([
  Object.freeze({ key: 'executionSurfaceErrorMm', labelKey: 'results.column.executionSurfaceErrorMm' }),
  Object.freeze({ key: 'computedActualThicknessMm', labelKey: 'results.column.computedActualThicknessMm' }),
  Object.freeze({ key: 'executionRadialDepthMm', labelKey: 'results.column.executionRadialDepthMm' }),
  Object.freeze({ key: 'stiffnessNPerMm', labelKey: 'results.column.stiffnessNPerMm' }),
])

function cloneColumns(columns) {
  return columns.map((column) => ({ ...column }))
}

function cloneRows(rows) {
  return Array.isArray(rows) ? rows.map((row) => ({ ...row })) : []
}

/**
 * Creates an ephemeral editor projection for the current VM result. It does
 * not own selection, WorkflowState, snapshot data, or a Unity session.
 */
export function createVmErrorResultsEditorView({ analysis = {}, showOptionalColumns = false } = {}) {
  const prediction = analysis.prediction ?? {}
  const summary = analysis.summary ?? {}
  const optionalColumnsVisible = showOptionalColumns === true
  const hasCompleteCurrentPointTable = prediction.hasCurrentResult === true && prediction.hasPointTable === true

  return {
    availability: analysis.availability ?? 'no-current-result',
    canExport: hasCompleteCurrentPointTable,
    columns: [
      ...cloneColumns(VM_ERROR_DEFAULT_COLUMNS),
      ...(optionalColumnsVisible ? cloneColumns(VM_ERROR_OPTIONAL_COLUMNS) : []),
    ],
    isStale: prediction.stale === true,
    kind: 'vm-error-results',
    nodeId: analysis.vm?.id ?? null,
    nodeLabel: analysis.vm?.label ?? analysis.vm?.id ?? null,
    optionalColumnsVisible,
    prediction: { ...prediction },
    rows: cloneRows(analysis.rows),
    session: { ...(analysis.session ?? {}) },
    staleReason: prediction.staleReason ?? null,
    summary: { ...summary },
  }
}
