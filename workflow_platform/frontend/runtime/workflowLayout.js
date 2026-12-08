export function arrangeWorkflowNodes(nodes = [], options = {}) {
  const edges = Array.isArray(options.edges) ? options.edges : []
  if (edges.length) return arrangeConnectedWorkflowNodes(nodes, options)
  return arrangeWorkflowUnits(nodes, options)
}

function arrangeConnectedWorkflowNodes(nodes = [], options = {}) {
  const originX = options.originX ?? 80
  const originY = options.originY ?? 110
  const unitGap = options.unitGap ?? 260
  const rowGap = options.rowGap ?? 180
  const processGap = options.processGap ?? 190
  const nodeWidth = options.nodeWidth ?? 220
  const canvasWidth = options.canvasWidth ?? 1440
  const nextNodes = cloneValue(nodes)
  const units = workflowUnits(nextNodes)
  const nodeToUnit = nodeUnitIndex(units)
  const graph = unitGraph(units, options.edges ?? [], nodeToUnit)
  const ranks = unitRanks(units, graph)
  const rankGroups = unitsByRank(units, ranks)
  const rankLayout = rankColumns(rankGroups, { canvasWidth, nodeWidth, originX, processGap, rowGap, unitGap })

  for (const [rank, rankUnits] of rankGroups) {
    const placement = rankLayout.get(rank) ?? { x: originX, yOffset: 0 }
    rankUnits.forEach((unit, index) => {
      placeUnit(unit, placement.x, originY + placement.yOffset + index * rowGap, processGap)
    })
  }

  return nextNodes
}

function arrangeWorkflowUnits(nodes = [], options = {}) {
  const originX = options.originX ?? 80
  const originY = options.originY ?? 110
  const unitGap = options.unitGap ?? 260
  const rowGap = options.rowGap ?? 180
  const processGap = options.processGap ?? 190
  const groupGap = options.groupGap ?? 150
  const canvasWidth = options.canvasWidth ?? 1440
  const maxSlots = Math.max(1, Math.floor((canvasWidth - originX * 2) / unitGap))
  const nextNodes = cloneValue(nodes)
  const units = workflowUnits(nextNodes)
  let slot = 0
  let row = 0

  for (const unit of units) {
    const unitSlots = unit.type === 'group' ? 3 : 1
    if (slot > 0 && slot + unitSlots > maxSlots) {
      slot = 0
      row += 1
    }

    const x = originX + slot * unitGap
    const y = originY + row * rowGap
    placeUnit(unit, x, y, processGap)
    slot += unitSlots

    if (slot >= maxSlots) {
      slot = 0
      row += 1
    } else if (unit.type === 'group') {
      slot += Math.max(0, Math.round(groupGap / unitGap))
    }
  }

  return nextNodes
}

function workflowUnits(nodes) {
  const units = []
  const seenGroups = new Set()
  for (const [order, node] of nodes.entries()) {
    if (node.groupId) {
      if (seenGroups.has(node.groupId)) continue
      seenGroups.add(node.groupId)
      units.push({
        id: 'group:' + node.groupId,
        input: nodes.find((item) => item.groupId === node.groupId && item.type === 'processInput') ?? null,
        output: nodes.find((item) => item.groupId === node.groupId && item.type === 'processOutput') ?? null,
        process: nodes.find((item) => item.groupId === node.groupId && item.type === 'process') ?? null,
        order,
        type: 'group',
      })
    } else {
      units.push({ id: 'node:' + node.id, node, order, type: 'node' })
    }
  }
  return units
}

function nodeUnitIndex(units) {
  const index = new Map()
  units.forEach((unit, unitIndex) => {
    unitNodes(unit).forEach((node) => {
      if (node?.id) index.set(node.id, unitIndex)
    })
  })
  return index
}

function unitNodes(unit) {
  if (unit.type === 'group') return [unit.input, unit.process, unit.output].filter(Boolean)
  return [unit.node].filter(Boolean)
}

function unitGraph(units, edges, nodeToUnit) {
  const outgoing = new Map(units.map((_unit, index) => [index, new Set()]))
  const incoming = new Map(units.map((_unit, index) => [index, new Set()]))
  for (const edge of edges) {
    const from = nodeToUnit.get(edge?.from)
    const to = nodeToUnit.get(edge?.to)
    if (from == null || to == null || from === to) continue
    outgoing.get(from)?.add(to)
    incoming.get(to)?.add(from)
  }
  return { incoming, outgoing }
}

function unitRanks(units, graph) {
  const ranks = new Map(units.map((_unit, index) => [index, 0]))
  const incomingCount = new Map(units.map((_unit, index) => [index, graph.incoming.get(index)?.size ?? 0]))
  const queue = units
    .map((_unit, index) => index)
    .filter((index) => incomingCount.get(index) === 0)
    .sort((a, b) => units[a].order - units[b].order)
  const processed = new Set()

  while (queue.length) {
    const current = queue.shift()
    if (processed.has(current)) continue
    processed.add(current)
    const nextIndexes = [...(graph.outgoing.get(current) ?? [])]
      .sort((a, b) => units[a].order - units[b].order)
    for (const next of nextIndexes) {
      ranks.set(next, Math.max(ranks.get(next) ?? 0, (ranks.get(current) ?? 0) + 1))
      incomingCount.set(next, Math.max(0, (incomingCount.get(next) ?? 0) - 1))
      if (incomingCount.get(next) === 0) queue.push(next)
    }
    queue.sort((a, b) => (ranks.get(a) - ranks.get(b)) || (units[a].order - units[b].order))
  }

  if (processed.size < units.length) {
    let fallbackRank = Math.max(0, ...ranks.values()) + 1
    units.forEach((_unit, index) => {
      if (!processed.has(index)) {
        ranks.set(index, fallbackRank)
        fallbackRank += 1
      }
    })
  }

  return ranks
}

function unitsByRank(units, ranks) {
  const grouped = new Map()
  units.forEach((unit, index) => {
    const rank = ranks.get(index) ?? 0
    if (!grouped.has(rank)) grouped.set(rank, [])
    grouped.get(rank).push(unit)
  })
  return new Map([...grouped.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rank, rankUnits]) => [rank, rankUnits.sort((a, b) => a.order - b.order)]))
}

function rankColumns(rankGroups, options) {
  const rankPlacement = new Map()
  const canvasWidth = Math.max(options.originX + options.nodeWidth, options.canvasWidth ?? 1440)
  let x = options.originX
  let yOffset = 0
  let bandMaxRows = 0
  let placedInBand = false

  for (const [rank, units] of rankGroups) {
    const maxSpan = Math.max(0, ...units.map((unit) => unitSpan(unit, options.processGap)))
    const rankWidth = options.nodeWidth + maxSpan
    if (placedInBand && x + rankWidth > canvasWidth) {
      x = options.originX
      yOffset += Math.max(1, bandMaxRows) * options.rowGap
      bandMaxRows = 0
      placedInBand = false
    }

    rankPlacement.set(rank, { x, yOffset })
    bandMaxRows = Math.max(bandMaxRows, units.length)
    x += Math.max(options.unitGap, maxSpan + options.unitGap)
    placedInBand = true
  }
  return rankPlacement
}

function unitSpan(unit, processGap) {
  return unit.type === 'group' ? processGap * 2 : 0
}

function placeUnit(unit, x, y, processGap) {
  if (unit.type === 'group') {
    if (unit.input) Object.assign(unit.input, { x, y })
    if (unit.process) Object.assign(unit.process, { x: x + processGap, y })
    if (unit.output) Object.assign(unit.output, { x: x + processGap * 2, y })
    return
  }
  Object.assign(unit.node, { x, y })
}

function cloneValue(value) {
  if (value == null) return value
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value))
}
