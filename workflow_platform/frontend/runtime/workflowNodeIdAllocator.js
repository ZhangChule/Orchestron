function positiveInteger(value, fallback = 1) {
  const numeric = Number(value)
  return Number.isInteger(numeric) && numeric > 0 ? numeric : fallback
}

function ordinalFromNodeIdentity(value) {
  const match = String(value ?? '').match(/-(\d+)(?:-(?:input|process|output))?$/)
  return match ? Number(match[1]) : null
}

function reservesNodeId(node, candidate) {
  if (!node || typeof candidate !== 'string') return false
  const memberPrefix = `${candidate}-`
  return node.id === candidate
    || node.groupId === candidate
    || String(node.id ?? '').startsWith(memberPrefix)
}

/**
 * Rebuilds the in-memory allocator cursor from restored graph identities.
 * It intentionally does not alter node IDs or the persisted snapshot shape.
 */
export function rebaseWorkflowNodeIdCounter(nodes = [], currentCounter = 1) {
  const highestAssignedOrdinal = (Array.isArray(nodes) ? nodes : []).reduce((highest, node) => {
    const candidates = [node?.id, node?.groupId]
      .map(ordinalFromNodeIdentity)
      .filter(Number.isFinite)
    return Math.max(highest, ...candidates)
  }, 0)
  return Math.max(positiveInteger(currentCounter), highestAssignedOrdinal + 1)
}

/**
 * Allocates a technical node ID that cannot collide with an atomic node or a
 * persisted three-member process group.
 */
export function allocateWorkflowNodeId(nodes = [], prefix, currentCounter = 1) {
  const workflowNodes = Array.isArray(nodes) ? nodes : []
  let ordinal = positiveInteger(currentCounter)

  while (workflowNodes.some((node) => reservesNodeId(node, `${prefix}-${ordinal}`))) {
    ordinal += 1
  }

  return {
    id: `${prefix}-${ordinal}`,
    nextCounter: ordinal + 1,
  }
}
