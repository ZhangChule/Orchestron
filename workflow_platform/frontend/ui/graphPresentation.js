const CARD_GEOMETRY = {
  height: 124,
  width: 220,
}

const PROCESS_MEMBER_TYPES = new Set(['processInput', 'process', 'processOutput'])

function cardGeometry() {
  return { ...CARD_GEOMETRY }
}

function displayPosition(node) {
  const x = Number(node?.x)
  const y = Number(node?.y)
  return {
    x: Number.isFinite(x) ? x : 0,
    y: Number.isFinite(y) ? y : 0,
  }
}

function nodeTitle(node) {
  return node?.label ?? node?.manifest?.name ?? node?.processKind ?? node?.id ?? 'Workflow node'
}

function atomicKind(node) {
  if (node?.type === 'logic') return 'logic'
  if (node?.type === 'virtual') return 'virtual'
  return 'atomic'
}

function atomicSummary(node) {
  if (node?.type === 'logic') return node?.data?.condition ?? node?.logicKind ?? 'Logic condition'
  if (node?.type === 'virtual') {
    const count = node?.data?.summary?.point_count ?? node?.data?.wallErrorPoints?.length
    return Number.isFinite(Number(count)) ? `${count} prediction points` : 'Virtual machining'
  }
  return node?.type ?? 'Workflow node'
}

function statusFor(statusByNodeId, nodeId) {
  const value = statusByNodeId?.[nodeId]
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') return value.status ?? value.state ?? null
  return value == null ? null : String(value)
}

function selectionNodeId(selection) {
  if (typeof selection === 'string') return selection
  if (!selection || typeof selection !== 'object') return null
  return selection.canonicalNodeId ?? selection.selectedNodeId ?? selection.nodeId ?? null
}

function processGroups(nodes) {
  const groups = new Map()
  for (const node of nodes) {
    if (!node?.groupId || !PROCESS_MEMBER_TYPES.has(node.type)) continue
    const group = groups.get(node.groupId) ?? {}
    group[node.type] = node
    groups.set(node.groupId, group)
  }
  return groups
}

function isCompleteProcessGroup(group) {
  return Boolean(group?.processInput && group.process && group.processOutput)
}

function processGroupCard(groupId, group, statusByNodeId) {
  const process = group.process
  return {
    action: {
      preserveBottomPanelTab: true,
      targetId: process.id,
      type: 'inspect-node',
    },
    canonicalNodeId: process.id,
    geometry: cardGeometry(),
    id: `process-group:${groupId}`,
    kind: 'process-group',
    memberNodeIds: [group.processInput.id, process.id, group.processOutput.id],
    microflow: [
      { action: { tab: 'input', type: 'select-inspector-tab' }, id: 'input', label: 'Input' },
      { action: { tab: 'process', type: 'select-inspector-tab' }, id: 'process', label: 'Process' },
      { action: { tab: 'output', type: 'select-inspector-tab' }, id: 'output', label: 'Output' },
    ],
    ports: {
      input: { id: 'input', nodeId: group.processInput.id, side: 'left' },
      output: { id: 'output', nodeId: group.processOutput.id, side: 'right' },
    },
    position: displayPosition(process),
    status: statusFor(statusByNodeId, process.id),
    summary: 'Input → Process → Output',
    title: nodeTitle(process),
    track: 'process',
  }
}

function atomicCard(node, statusByNodeId) {
  return {
    action: {
      preserveBottomPanelTab: true,
      targetId: node.id,
      type: 'inspect-node',
    },
    canonicalNodeId: node.id,
    geometry: cardGeometry(),
    id: `node:${node.id}`,
    kind: atomicKind(node),
    memberNodeIds: [node.id],
    microflow: [],
    ports: {
      input: { id: 'input', nodeId: node.id, side: 'left' },
      output: { id: 'output', nodeId: node.id, side: 'right' },
    },
    position: displayPosition(node),
    status: statusFor(statusByNodeId, node.id),
    summary: atomicSummary(node),
    title: nodeTitle(node),
    track: atomicKind(node),
  }
}

function topologicallyOrderedCards(cards, edges) {
  const cardById = new Map(cards.map((card) => [card.id, card]))
  const originalOrder = new Map(cards.map((card, index) => [card.id, index]))
  const indegree = new Map(cards.map((card) => [card.id, 0]))
  const outgoing = new Map(cards.map((card) => [card.id, new Set()]))

  for (const edge of edges) {
    const sourceCardId = edge?.sourceCardId
    const targetCardId = edge?.targetCardId
    if (!cardById.has(sourceCardId) || !cardById.has(targetCardId) || sourceCardId === targetCardId) continue
    const targets = outgoing.get(sourceCardId)
    if (targets.has(targetCardId)) continue
    targets.add(targetCardId)
    indegree.set(targetCardId, (indegree.get(targetCardId) ?? 0) + 1)
  }

  const queue = cards
    .filter((card) => (indegree.get(card.id) ?? 0) === 0)
    .map((card) => card.id)
  const orderedCardIds = []

  while (queue.length) {
    const cardId = queue.shift()
    orderedCardIds.push(cardId)
    const targetCardIds = [...(outgoing.get(cardId) ?? [])]
      .sort((left, right) => (originalOrder.get(left) ?? 0) - (originalOrder.get(right) ?? 0))
    for (const targetCardId of targetCardIds) {
      const remainingIndegree = (indegree.get(targetCardId) ?? 0) - 1
      indegree.set(targetCardId, remainingIndegree)
      if (remainingIndegree !== 0) continue
      queue.push(targetCardId)
      queue.sort((left, right) => (originalOrder.get(left) ?? 0) - (originalOrder.get(right) ?? 0))
    }
  }

  const orderedIdSet = new Set(orderedCardIds)
  const fallbackCardIds = cards
    .map((card) => card.id)
    .filter((cardId) => !orderedIdSet.has(cardId))
  return [...orderedCardIds, ...fallbackCardIds]
    .map((cardId) => cardById.get(cardId))
    .filter(Boolean)
}

/**
 * Creates a disposable Canvas view model without writing display-only keys to
 * the persisted workflow graph. The process group card keeps the existing
 * process node as its canonical command target.
 */
export function createGraphPresentation({ nodes = [], edges = [], selection = null, statusByNodeId = {} } = {}) {
  const workflowNodes = Array.isArray(nodes) ? nodes : []
  const workflowEdges = Array.isArray(edges) ? edges : []
  const groups = processGroups(workflowNodes)
  const cards = []
  const cardIdByNodeId = new Map()
  const canonicalNodeIdByNodeId = new Map()
  const emittedGroups = new Set()

  for (const node of workflowNodes) {
    if (!node?.id) continue
    const group = node.groupId ? groups.get(node.groupId) : null
    if (isCompleteProcessGroup(group)) {
      if (emittedGroups.has(node.groupId)) continue
      const card = processGroupCard(node.groupId, group, statusByNodeId)
      cards.push(card)
      emittedGroups.add(node.groupId)
      for (const memberNodeId of card.memberNodeIds) {
        cardIdByNodeId.set(memberNodeId, card.id)
        canonicalNodeIdByNodeId.set(memberNodeId, card.canonicalNodeId)
      }
      continue
    }

    const card = atomicCard(node, statusByNodeId)
    cards.push(card)
    cardIdByNodeId.set(node.id, card.id)
    canonicalNodeIdByNodeId.set(node.id, card.canonicalNodeId)
  }

  const projectedEdges = []
  workflowEdges.forEach((edge, realEdgeIndex) => {
    const sourceCardId = cardIdByNodeId.get(edge?.from)
    const targetCardId = cardIdByNodeId.get(edge?.to)
    if (!sourceCardId || !targetCardId || sourceCardId === targetCardId) return
    projectedEdges.push({
      id: `edge:${realEdgeIndex}`,
      realEdgeIndex,
      sourceCardId,
      sourceNodeId: edge.from,
      sourcePort: 'output',
      targetCardId,
      targetNodeId: edge.to,
      targetPort: 'input',
    })
  })

  const orderedCards = topologicallyOrderedCards(cards, projectedEdges)

  const selectedNodeId = selectionNodeId(selection)
  const selectedCardId = cardIdByNodeId.get(selectedNodeId) ?? null
  const selectedCanonicalNodeId = canonicalNodeIdByNodeId.get(selectedNodeId) ?? null

  return {
    canonicalNodeIdByCardId: Object.fromEntries(orderedCards.map((card) => [card.id, card.canonicalNodeId])),
    cards: orderedCards,
    edges: projectedEdges,
    selectedCardId,
    selectedCanonicalNodeId,
  }
}

/**
 * Provides the current Canvas identity for every persisted node without
 * storing display-only labels in the workflow graph. Process members share
 * their composite card identity so Inspector and Canvas never count them
 * differently.
 */
export function createGraphDisplayIdentity({ nodes = [], edges = [] } = {}) {
  const presentation = createGraphPresentation({ edges, nodes })
  const identityByNodeId = {}

  presentation.cards.forEach((card, index) => {
    const identity = {
      canonicalNodeId: card.canonicalNodeId,
      ordinal: `#${index + 1}`,
      title: card.title,
    }
    card.memberNodeIds.forEach((nodeId) => {
      identityByNodeId[nodeId] = identity
    })
  })

  return identityByNodeId
}
