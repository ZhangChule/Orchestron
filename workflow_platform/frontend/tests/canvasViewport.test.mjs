import assert from 'node:assert/strict'
import test from 'node:test'

import * as canvasViewport from '../ui/canvasViewport.js'

import {
  canvasContentDimensions,
  canvasContentPointFromViewport,
  clampCardDragDelta,
} from '../ui/canvasViewport.js'

test('grouped card drag clamps against the visible composite card geometry instead of hidden member footprint', () => {
  const card = {
    geometry: { height: 124, width: 220 },
    position: { x: 430, y: 160 },
  }

  const delta = clampCardDragDelta({
    card,
    content: { height: 480, width: 960 },
    margin: 16,
    requestedDx: -1000,
    requestedDy: 1000,
  })

  assert.deepEqual(delta, { dx: -414, dy: 180 })
  assert.equal(card.position.x + delta.dx, 16)
  assert.equal(card.position.y + delta.dy, 340)
})

test('canvas content dimensions preserve the layout minimum while expanding for visible cards', () => {
  const dimensions = canvasContentDimensions({
    cards: [{
      geometry: { height: 124, width: 220 },
      position: { x: 1010, y: 160 },
    }],
    margin: 16,
    minHeight: 420,
    minWidth: 960,
    viewportHeight: 360,
    viewportWidth: 620,
  })

  assert.deepEqual(dimensions, { height: 420, width: 1246 })
})

test('empty Canvas can fill a constrained viewport without a legacy horizontal presentation floor', () => {
  const content = canvasViewport.canvasContentExtent({
    cards: [],
    minHeight: 180,
    minWidth: 276,
    viewportHeight: 420,
    viewportWidth: 686,
    zoom: 1,
  })

  assert.deepEqual(content, { height: 420, origin: { x: 0, y: 0 }, width: 686 })
  assert.deepEqual(canvasViewport.scaledCanvasContentDimensions({ content, zoom: 1 }), { height: 420, width: 686 })
})

test('canvas viewport events and scroll offsets resolve to the same content coordinate system', () => {
  const point = canvasContentPointFromViewport({
    cardHeight: 124,
    cardWidth: 220,
    clientX: 90,
    clientY: 70,
    content: { height: 640, width: 1246 },
    margin: 16,
    rect: { left: 10, top: 20 },
    scrollLeft: 300,
    scrollTop: 40,
  })

  assert.deepEqual(point, { x: 270, y: 28 })
})

test('viewport zoom is bounded and fit-to-view uses the available Canvas extent', () => {
  assert.equal(typeof canvasViewport.clampCanvasZoom, 'function')
  assert.equal(typeof canvasViewport.fitCanvasZoom, 'function')

  assert.equal(canvasViewport.clampCanvasZoom(0.1), 0.25)
  assert.equal(canvasViewport.clampCanvasZoom(2.4), 2)
  assert.equal(canvasViewport.clampCanvasZoom(1.15), 1.15)

  assert.equal(canvasViewport.fitCanvasZoom({
    content: { height: 500, width: 1000 },
    padding: 20,
    viewportHeight: 500,
    viewportWidth: 700,
  }), 0.66)
  assert.equal(canvasViewport.fitCanvasZoom({
    content: { height: 100, width: 200 },
    padding: 20,
    viewportHeight: 800,
    viewportWidth: 1200,
  }), 2)
})

test('scaled Canvas surface keeps long workflow cards reachable through native scrolling', () => {
  assert.equal(typeof canvasViewport.canvasContentExtent, 'function')
  assert.equal(typeof canvasViewport.scaledCanvasContentDimensions, 'function')

  assert.deepEqual(canvasViewport.scaledCanvasContentDimensions({
    content: { height: 480, width: 3200 },
    zoom: 0.25,
  }), { height: 120, width: 800 })
})

test('zoomed Canvas reserves an unscaled logical viewport so drop and drag follow the pointer below 1x', () => {
  const zoom = 0.25
  const content = canvasViewport.canvasContentExtent({
    minHeight: 480,
    minWidth: 960,
    viewportHeight: 360,
    viewportWidth: 600,
    zoom,
  })

  assert.deepEqual(content, { height: 1440, origin: { x: 0, y: 0 }, width: 2400 })
  assert.deepEqual(canvasViewport.scaledCanvasContentDimensions({ content, zoom }), { height: 360, width: 600 })

  const dropped = canvasContentPointFromViewport({
    cardHeight: 124,
    cardWidth: 220,
    clientX: 500,
    clientY: 180,
    content,
    margin: 28,
    rect: { left: 0, top: 0 },
    zoom,
  })
  assert.equal(dropped.x, 1890)
  assert.equal((dropped.x + 110) * zoom, 500)

  const requested = canvasViewport.canvasWorldDeltaFromViewport({ clientDx: 450, zoom })
  const dragged = clampCardDragDelta({
    card: { geometry: { height: 124, width: 220 }, position: { x: 100, y: 80 } },
    content,
    margin: 28,
    requestedDx: requested.dx,
  })
  assert.equal((100 + dragged.dx + 110) * zoom, 502.5)
})

test('fit-to-view retains a view-only origin for negative card coordinates and keeps every corner reachable', () => {
  assert.equal(typeof canvasViewport.canvasContentExtent, 'function')
  const cards = [{
    geometry: { height: 124, width: 220 },
    position: { x: -80, y: -40 },
  }, {
    geometry: { height: 124, width: 220 },
    position: { x: 400, y: 220 },
  }]
  const originalCards = structuredClone(cards)
  const content = canvasViewport.canvasContentExtent({ cards, margin: 16 })
  const zoom = canvasViewport.fitCanvasZoom({
    content,
    padding: 20,
    viewportHeight: 360,
    viewportWidth: 720,
  })

  assert.deepEqual(content.origin, { x: 96, y: 56 })
  assert.deepEqual(cards, originalCards)
  assert.ok(content.width * zoom <= 680)
  assert.ok(content.height * zoom <= 320)
  for (const card of cards) {
    const left = (card.position.x + content.origin.x) * zoom
    const top = (card.position.y + content.origin.y) * zoom
    const right = left + card.geometry.width * zoom
    const bottom = top + card.geometry.height * zoom
    assert.ok(left >= 0 && top >= 0)
    assert.ok(right <= 720 && bottom <= 360)
  }
  assert.equal(canvasViewport.fitCanvasZoom({
    content: { height: 0, width: 0 },
    viewportHeight: 360,
    viewportWidth: 720,
  }), 1)
})

test('Canvas fit bounds use the visible card box instead of the interactive layout floor', () => {
  assert.equal(typeof canvasViewport.canvasCardBounds, 'function')
  const bounds = canvasViewport.canvasCardBounds({
    cards: [{
      geometry: { height: 124, width: 220 },
      position: { x: 820, y: 120 },
    }],
    margin: 28,
  })

  assert.deepEqual(bounds, {
    bottom: 272,
    height: 180,
    left: 792,
    right: 1068,
    top: 92,
    width: 276,
  })
  assert.equal(canvasViewport.fitCanvasZoom({
    content: bounds,
    padding: 20,
    viewportHeight: 400,
    viewportWidth: 600,
  }), 2)
})

test('Fit brings far positive cards and negative cards into view from their true bounds', () => {
  assert.equal(typeof canvasViewport.fitCanvasWorldScrollPosition, 'function')

  const scenarios = [
    {
      cards: [{
        geometry: { height: 124, width: 220 },
        position: { x: 820, y: 120 },
      }],
      margin: 28,
      minHeight: 180,
      minWidth: 960,
      viewport: { height: 400, width: 600 },
    },
    {
      cards: [{
        geometry: { height: 124, width: 220 },
        position: { x: -80, y: -40 },
      }, {
        geometry: { height: 124, width: 220 },
        position: { x: 400, y: 220 },
      }],
      margin: 16,
      minHeight: 156,
      minWidth: 960,
      viewport: { height: 360, width: 720 },
    },
  ]

  for (const scenario of scenarios) {
    const bounds = canvasViewport.canvasCardBounds({ cards: scenario.cards, margin: scenario.margin })
    const zoom = canvasViewport.fitCanvasZoom({
      content: bounds,
      padding: 20,
      viewportHeight: scenario.viewport.height,
      viewportWidth: scenario.viewport.width,
    })
    const content = canvasViewport.canvasContentExtent({
      cards: scenario.cards,
      margin: scenario.margin,
      minHeight: scenario.minHeight,
      minWidth: scenario.minWidth,
      viewportHeight: scenario.viewport.height,
      viewportWidth: scenario.viewport.width,
      zoom,
    })
    const target = canvasViewport.fitCanvasWorldScrollPosition({ bounds, padding: 20, zoom })
    const requestedOffsets = canvasViewport.canvasViewportScrollOffsets({
      origin: content.origin,
      position: target,
      zoom,
    })
    const surface = canvasViewport.scaledCanvasContentDimensions({ content, zoom })
    const scrollLeft = Math.min(requestedOffsets.scrollLeft, Math.max(0, surface.width - scenario.viewport.width))
    const scrollTop = Math.min(requestedOffsets.scrollTop, Math.max(0, surface.height - scenario.viewport.height))

    for (const card of scenario.cards) {
      const left = (card.position.x + content.origin.x) * zoom - scrollLeft
      const top = (card.position.y + content.origin.y) * zoom - scrollTop
      const right = left + card.geometry.width * zoom
      const bottom = top + card.geometry.height * zoom
      assert.ok(left >= -0.001 && top >= -0.001)
      assert.ok(right <= scenario.viewport.width + 0.001 && bottom <= scenario.viewport.height + 0.001)
    }
  }
})

test('zoomed Canvas converts drop and drag coordinates back into world coordinates at .5x, 1x, and 2x', () => {
  assert.equal(typeof canvasViewport.canvasWorldDeltaFromViewport, 'function')
  assert.equal(typeof canvasViewport.canvasWorldScrollPosition, 'function')
  assert.equal(typeof canvasViewport.canvasViewportScrollOffsets, 'function')

  const content = { height: 640, origin: { x: 96, y: 56 }, width: 1246 }
  for (const zoom of [0.5, 1, 2]) {
    const scrollLeft = 80
    const scrollTop = 40
    const desired = { x: 260, y: 18 }
    const dropPoint = canvasContentPointFromViewport({
      cardHeight: 124,
      cardWidth: 220,
      clientX: 10 + (desired.x + content.origin.x + 110) * zoom - scrollLeft,
      clientY: 20 + (desired.y + content.origin.y + 62) * zoom - scrollTop,
      content,
      margin: 16,
      rect: { left: 10, top: 20 },
      scrollLeft,
      scrollTop,
      zoom,
    })

    assert.deepEqual(dropPoint, desired)
    assert.deepEqual(canvasViewport.canvasWorldDeltaFromViewport({
      clientDx: 80,
      clientDy: -40,
      zoom,
    }), { dx: 80 / zoom, dy: -40 / zoom })

    const worldScroll = canvasViewport.canvasWorldScrollPosition({ scrollLeft, scrollTop, zoom })
    assert.deepEqual(
      canvasViewport.canvasViewportScrollOffsets({ position: worldScroll, zoom }),
      { scrollLeft, scrollTop },
    )
  }
})

test('Canvas world scroll retains workflow coordinates when a display-only origin changes', () => {
  const oldOrigin = { x: 108, y: 36 }
  const workflowPosition = canvasViewport.canvasWorldScrollPosition({
    origin: oldOrigin,
    scrollLeft: 160,
    scrollTop: 84,
    zoom: 1,
  })

  assert.deepEqual(workflowPosition, { left: 52, top: 48 })
  assert.deepEqual(canvasViewport.canvasViewportScrollOffsets({
    origin: { x: 0, y: 0 },
    position: workflowPosition,
    zoom: 1,
  }), { scrollLeft: 52, scrollTop: 48 })
  assert.deepEqual(canvasViewport.canvasViewportScrollOffsets({
    origin: oldOrigin,
    position: { left: -108, top: -36 },
    zoom: 1,
  }), { scrollLeft: 0, scrollTop: 0 })
})
