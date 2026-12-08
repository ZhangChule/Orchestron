function normalizedStatus(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function latestResultVersionsByNodeId(workflowState = {}) {
  const latestByNodeId = new Map()
  for (const resultVersion of workflowState?.node_result_versions ?? []) {
    if (!resultVersion?.node_id) continue
    latestByNodeId.set(resultVersion.node_id, resultVersion)
  }
  return latestByNodeId
}

function statusFromResult(result) {
  return normalizedStatus(result?.status)
    ?? normalizedStatus(result?.raw_response?.status)
    ?? (result?.ok === true ? 'succeeded' : null)
}

/**
 * Converts existing workflow execution evidence into the small status vocabulary
 * that Canvas cards need. It never changes runtime state or execution results.
 */
export function graphRuntimeStatusByNodeId(workflowState = {}) {
  const statusByNodeId = {}
  const results = workflowState?.node_results ?? {}
  const latestVersions = latestResultVersionsByNodeId(workflowState)
  const nodeIds = new Set([...Object.keys(results), ...latestVersions.keys()])

  for (const nodeId of nodeIds) {
    const latestResultVersion = latestVersions.get(nodeId)
    if (latestResultVersion?.stale === true) {
      statusByNodeId[nodeId] = 'stale'
      continue
    }
    const status = statusFromResult(results[nodeId])
    if (status) statusByNodeId[nodeId] = status
  }

  for (const session of workflowState?.visualization_sessions ?? []) {
    const status = normalizedStatus(session?.status)
    if (session?.virtual_node_id && status) statusByNodeId[session.virtual_node_id] = status
  }

  return statusByNodeId
}
