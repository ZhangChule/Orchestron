function finiteNumber(value) {
  if (value == null || (typeof value === 'string' && value.trim() === '')) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function pointNumber(point, keys) {
  for (const key of keys) {
    if (point?.[key] !== undefined) return finiteNumber(point[key])
  }
  return null
}

function pointIdentifier(point) {
  for (const key of ['id', 'point_id', 'pointId']) {
    if (point?.[key] != null) return String(point[key])
  }
  return null
}

const MATRIX_POINT_ID = /^K(\d+)_J(\d+)_I(\d+)$/

function matrixPointIndices(pointId) {
  const match = MATRIX_POINT_ID.exec(pointId ?? '')
  if (!match) return null
  return [BigInt(match[3]), BigInt(match[2]), BigInt(match[1])]
}

function compareRowsByMatrixPointId(left, right) {
  const leftIndices = matrixPointIndices(left.pointId)
  const rightIndices = matrixPointIndices(right.pointId)
  if (!leftIndices && !rightIndices) return left.sourceIndex - right.sourceIndex
  if (!leftIndices) return 1
  if (!rightIndices) return -1
  for (let index = 0; index < leftIndices.length; index += 1) {
    if (leftIndices[index] !== rightIndices[index]) return leftIndices[index] < rightIndices[index] ? -1 : 1
  }
  return left.sourceIndex - right.sourceIndex
}

function rowsFor(points) {
  return points.map((point, sourceIndex) => {
    const designSurfaceErrorMm = pointNumber(point, ['design_surface_error', 'designSurfaceError', 'error'])
    return {
      absDesignSurfaceErrorMm: designSurfaceErrorMm == null ? null : Math.abs(designSurfaceErrorMm),
      computedActualThicknessMm: pointNumber(point, ['computed_actual_thickness', 'computedActualThickness']),
      designSurfaceErrorMm,
      executionRadialDepthMm: pointNumber(point, ['execution_radial_depth', 'executionRadialDepth']),
      executionSurfaceErrorMm: pointNumber(point, ['execution_surface_error', 'executionSurfaceError']),
      pointId: pointIdentifier(point),
      sourceIndex,
      stiffnessNPerMm: pointNumber(point, ['stiffness']),
      xMm: pointNumber(point, ['x']),
      yMm: pointNumber(point, ['y']),
      zMm: pointNumber(point, ['z']),
    }
  }).sort(compareRowsByMatrixPointId)
}

function summaryFor(rows) {
  const errors = rows
    .map((row) => row.absDesignSurfaceErrorMm)
    .filter((value) => value != null)
  if (!errors.length) {
    return {
      maxAbsDesignSurfaceErrorMm: null,
      meanAbsDesignSurfaceErrorMm: null,
      pointCount: 0,
      validDesignSurfaceErrorCount: 0,
    }
  }
  return {
    maxAbsDesignSurfaceErrorMm: Math.max(...errors),
    meanAbsDesignSurfaceErrorMm: errors.reduce((total, value) => total + value, 0) / errors.length,
    pointCount: rows.length,
    validDesignSurfaceErrorCount: errors.length,
  }
}

function noCurrentResult(vmNode, version = null) {
  return {
    availability: version ? 'metadata-only' : 'no-current-result',
    kind: 'vm-wall-error-result-analysis',
    prediction: {
      coordinateSpace: null,
      executionIndex: null,
      hasCurrentResult: false,
      hasPointTable: false,
      modelVersion: null,
      nodeResultVersionId: version?.node_result_version_id ?? null,
      parameterBaseVersionId: version?.parameter_base_version_id ?? null,
      resultCreatedAt: version?.result_created_at ?? version?.created_at ?? null,
      stale: version?.stale === true,
      staleReason: version?.stale_reason ?? null,
    },
    rows: [],
    session: {
      visualizationSessionId: null,
    },
    summary: {
      maxAbsDesignSurfaceErrorMm: null,
      meanAbsDesignSurfaceErrorMm: null,
      pointCount: 0,
      validDesignSurfaceErrorCount: 0,
    },
    vm: {
      id: vmNode?.id ?? null,
      label: vmNode?.label ?? vmNode?.id ?? null,
    },
    workflow: {
      id: null,
      runId: null,
    },
  }
}

function resultVersionId(record, result) {
  return result?.node_result_version_id
    ?? record?.result_version_id
    ?? record?.result_version?.node_result_version_id
    ?? null
}

export const VM_ERROR_RESULT_CSV_COLUMNS = Object.freeze([
  'workflow_id', 'run_id', 'vm_node_id', 'vm_node_label', 'node_result_version_id',
  'execution_index', 'model_version', 'result_created_at', 'result_stale', 'stale_reason',
  'parameter_base_version_id', 'visualization_session_id', 'point_id',
  'x_mm', 'y_mm', 'z_mm', 'stiffness_n_per_mm', 'design_surface_error_mm',
  'execution_surface_error_mm', 'computed_actual_thickness_mm', 'execution_radial_depth_mm',
])

function workflowIdentity(workflowState = {}) {
  return {
    id: workflowState.workflow_id ?? workflowState.workflowId ?? null,
    runId: workflowState.run_id ?? workflowState.runId ?? null,
  }
}

function csvValue(value) {
  const text = value == null ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function filenamePart(value, fallback) {
  const normalized = String(value ?? '')
    .trim()
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return normalized || fallback
}

function utcTimestamp(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) throw new TypeError('CSV export requires a valid timestamp')
  const two = (number) => String(number).padStart(2, '0')
  return `${date.getUTCFullYear()}${two(date.getUTCMonth() + 1)}${two(date.getUTCDate())}T${two(date.getUTCHours())}${two(date.getUTCMinutes())}${two(date.getUTCSeconds())}Z`
}

function csvRecordForRow(analysis, row) {
  const prediction = analysis.prediction ?? {}
  const workflow = analysis.workflow ?? {}
  return {
    workflow_id: workflow.id,
    run_id: workflow.runId,
    vm_node_id: analysis.vm?.id,
    vm_node_label: analysis.vm?.label,
    node_result_version_id: prediction.nodeResultVersionId,
    execution_index: prediction.executionIndex,
    model_version: prediction.modelVersion,
    result_created_at: prediction.resultCreatedAt,
    result_stale: prediction.stale === true,
    stale_reason: prediction.staleReason,
    parameter_base_version_id: prediction.parameterBaseVersionId,
    visualization_session_id: analysis.session?.visualizationSessionId,
    point_id: row.pointId,
    x_mm: row.xMm,
    y_mm: row.yMm,
    z_mm: row.zMm,
    stiffness_n_per_mm: row.stiffnessNPerMm,
    design_surface_error_mm: row.designSurfaceErrorMm,
    execution_surface_error_mm: row.executionSurfaceErrorMm,
    computed_actual_thickness_mm: row.computedActualThicknessMm,
    execution_radial_depth_mm: row.executionRadialDepthMm,
  }
}

/**
 * Serializes the already-projected current prediction result. It does not read
 * Canvas caches or Unity payloads and has no browser-download side effects.
 */
export function serializeVmErrorResultCsv(analysis, { now = new Date() } = {}) {
  if (analysis?.prediction?.hasCurrentResult !== true || analysis?.prediction?.hasPointTable !== true) {
    throw new Error('CSV export requires a complete current VM point table')
  }
  const timestamp = utcTimestamp(now)
  const workflowPart = filenamePart(analysis.workflow?.id, 'workflow')
  const vmPart = filenamePart(analysis.vm?.label ?? analysis.vm?.id, 'vm-node')
  const versionPart = filenamePart(analysis.prediction?.nodeResultVersionId, 'result-version')
  const records = (analysis.rows ?? []).map((row) => csvRecordForRow(analysis, row))
  const lines = [
    VM_ERROR_RESULT_CSV_COLUMNS.join(','),
    ...records.map((record) => VM_ERROR_RESULT_CSV_COLUMNS.map((column) => csvValue(record[column])).join(',')),
  ]

  return {
    columns: [...VM_ERROR_RESULT_CSV_COLUMNS],
    csv: lines.join('\r\n'),
    filename: `${workflowPart}__${vmPart}__wall-error__${versionPart}__${timestamp}.csv`,
  }
}

export function createVmErrorResultAnalysis({ workflowState = {}, vmNode = null } = {}) {
  const record = vmNode?.id ? workflowState.node_results?.[vmNode.id] : null
  if (!record) {
    const versions = (workflowState.node_result_versions ?? [])
      .filter((candidate) => candidate.node_id === vmNode?.id)
    const hasCanvasCachedPoints = Array.isArray(vmNode?.data?.wallErrorPoints)
    return {
      ...noCurrentResult(vmNode, hasCanvasCachedPoints ? null : versions.at(-1) ?? null),
      workflow: workflowIdentity(workflowState),
    }
  }
  const result = record.result ?? record
  const nodeResultVersionId = resultVersionId(record, result)
  const points = result.wallErrorPoints ?? result.wall_error_points ?? result.points
  const version = workflowState.node_result_versions
    .find((candidate) => candidate.node_result_version_id === nodeResultVersionId)
  const session = workflowState.visualization_sessions
    .find((candidate) => candidate.virtual_node_id === vmNode.id
      && candidate.node_result_version_id === nodeResultVersionId)
  const hasPointTable = Array.isArray(points)
  const rows = hasPointTable ? rowsFor(points) : []
  const stale = result.stale === true || version?.stale === true

  return {
    availability: !hasPointTable ? 'metadata-only' : (points.length === 0 ? 'empty' : (stale ? 'stale' : 'available')),
    kind: 'vm-wall-error-result-analysis',
    prediction: {
      coordinateSpace: points?.[0]?.coordinate_space ?? points?.[0]?.coordinateSpace ?? null,
      executionIndex: version?.execution_index ?? null,
      hasCurrentResult: true,
      hasPointTable,
      modelVersion: result.model_version,
      nodeResultVersionId,
      parameterBaseVersionId: result.parameter_base_version_id,
      resultCreatedAt: result.result_created_at,
      stale,
      staleReason: version?.stale_reason ?? result.stale_reason ?? null,
    },
    rows,
    session: {
      visualizationSessionId: session?.visualization_session_id ?? null,
    },
    summary: summaryFor(rows),
    vm: {
      id: vmNode.id,
      label: vmNode.label,
    },
    workflow: workflowIdentity(workflowState),
  }
}
