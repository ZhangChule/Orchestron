function finiteNumber(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function clamp(value, lower, upper) {
  return Math.min(Math.max(value, lower), upper)
}

export const CANVAS_ZOOM_LIMITS = Object.freeze({
  max: 2,
  min: 0.25,
  step: 0.1,
})

function cardPosition(card = {}) {
  const position = card.position ?? card
  return {
    x: finiteNumber(position?.x),
    y: finiteNumber(position?.y),
  }
}

function cardGeometry(card = {}) {
  return {
    height: Math.max(0, finiteNumber(card.geometry?.height ?? card.height, 124)),
    width: Math.max(0, finiteNumber(card.geometry?.width ?? card.width, 220)),
  }
}

function contentLimit(content, axis, fallback) {
  return Math.max(0, finiteNumber(content?.[axis], fallback))
}

function contentOrigin(content, axis) {
  return Math.max(0, finiteNumber(content?.origin?.[axis] ?? content?.[`origin${axis.toUpperCase()}`], 0))
}

function safeZoom(value) {
  return Math.max(Number.EPSILON, finiteNumber(value, 1))
}

function visibleCardBounds(cards, margin) {
  const visibleCards = Array.isArray(cards) ? cards : []
  if (!visibleCards.length) return { bottom: 0, left: 0, right: 0, top: 0 }
  return visibleCards.reduce((current, card) => {
    const position = cardPosition(card)
    const geometry = cardGeometry(card)
    return {
      bottom: Math.max(current.bottom, position.y + geometry.height + margin),
      left: Math.min(current.left, position.x - margin),
      right: Math.max(current.right, position.x + geometry.width + margin),
      top: Math.min(current.top, position.y - margin),
    }
  }, { bottom: -Infinity, left: Infinity, right: -Infinity, top: Infinity })
}

export function clampCanvasZoom(value, {
  maxZoom = CANVAS_ZOOM_LIMITS.max,
  minZoom = CANVAS_ZOOM_LIMITS.min,
} = {}) {
  const lower = Math.max(Number.EPSILON, finiteNumber(minZoom, CANVAS_ZOOM_LIMITS.min))
  const upper = Math.max(lower, finiteNumber(maxZoom, CANVAS_ZOOM_LIMITS.max))
  return clamp(finiteNumber(value, 1), lower, upper)
}

export function canvasContentExtent({
  cards = [],
  margin = 16,
  minHeight = 0,
  minWidth = 0,
  viewportHeight = 0,
  viewportWidth = 0,
  zoom = 1,
} = {}) {
  const safeMargin = Math.max(0, finiteNumber(margin, 16))
  const bounds = visibleCardBounds(cards, safeMargin)
  const scale = safeZoom(zoom)
  const logicalViewportHeight = Math.max(0, finiteNumber(viewportHeight) / scale)
  const logicalViewportWidth = Math.max(0, finiteNumber(viewportWidth) / scale)
  const origin = {
    x: Math.max(0, -bounds.left),
    y: Math.max(0, -bounds.top),
  }

  return {
    height: Math.ceil(Math.max(bounds.bottom + origin.y, finiteNumber(minHeight), logicalViewportHeight)),
    origin,
    width: Math.ceil(Math.max(bounds.right + origin.x, finiteNumber(minWidth), logicalViewportWidth)),
  }
}

export function canvasCardBounds({ cards = [], margin = 16 } = {}) {
  const safeMargin = Math.max(0, finiteNumber(margin, 16))
  const bounds = visibleCardBounds(cards, safeMargin)
  return {
    bottom: bounds.bottom,
    height: Math.ceil(Math.max(0, bounds.bottom - bounds.top)),
    left: bounds.left,
    right: bounds.right,
    top: bounds.top,
    width: Math.ceil(Math.max(0, bounds.right - bounds.left)),
  }
}

export function canvasContentDimensions({
  cards = [],
  margin = 16,
  minHeight = 0,
  minWidth = 0,
  viewportHeight = 0,
  viewportWidth = 0,
  zoom = 1,
} = {}) {
  const { height, width } = canvasContentExtent({
    cards,
    margin,
    minHeight,
    minWidth,
    viewportHeight,
    viewportWidth,
    zoom,
  })
  return { height, width }
}

export function fitCanvasZoom({
  content,
  maxZoom = CANVAS_ZOOM_LIMITS.max,
  minZoom = CANVAS_ZOOM_LIMITS.min,
  padding = 24,
  viewportHeight = 0,
  viewportWidth = 0,
} = {}) {
  const height = contentLimit(content, 'height', 0)
  const width = contentLimit(content, 'width', 0)
  const safePadding = Math.max(0, finiteNumber(padding, 24))
  const availableHeight = Math.max(0, finiteNumber(viewportHeight) - safePadding * 2)
  const availableWidth = Math.max(0, finiteNumber(viewportWidth) - safePadding * 2)
  if (!height || !width || !availableHeight || !availableWidth) return clampCanvasZoom(1, { maxZoom, minZoom })

  return clampCanvasZoom(Math.min(availableWidth / width, availableHeight / height), { maxZoom, minZoom })
}

export function fitCanvasWorldScrollPosition({ bounds, padding = 24, zoom = 1 } = {}) {
  const scale = safeZoom(zoom)
  const safePadding = Math.max(0, finiteNumber(padding, 24))
  return {
    left: finiteNumber(bounds?.left) - safePadding / scale,
    top: finiteNumber(bounds?.top) - safePadding / scale,
  }
}

export function scaledCanvasContentDimensions({ content, zoom = 1 } = {}) {
  const scale = safeZoom(zoom)
  return {
    height: Math.ceil(contentLimit(content, 'height', 0) * scale),
    width: Math.ceil(contentLimit(content, 'width', 0) * scale),
  }
}

export function canvasWorldDeltaFromViewport({ clientDx = 0, clientDy = 0, zoom = 1 } = {}) {
  const scale = safeZoom(zoom)
  return {
    dx: finiteNumber(clientDx) / scale,
    dy: finiteNumber(clientDy) / scale,
  }
}

export function canvasWorldScrollPosition({ origin, scrollLeft = 0, scrollTop = 0, zoom = 1 } = {}) {
  const scale = safeZoom(zoom)
  return {
    left: finiteNumber(scrollLeft) / scale - contentOrigin({ origin }, 'x'),
    top: finiteNumber(scrollTop) / scale - contentOrigin({ origin }, 'y'),
  }
}

export function canvasViewportScrollOffsets({ origin, position, zoom = 1 } = {}) {
  const scale = safeZoom(zoom)
  return {
    scrollLeft: Math.max(0, (finiteNumber(position?.left ?? position?.x) + contentOrigin({ origin }, 'x')) * scale),
    scrollTop: Math.max(0, (finiteNumber(position?.top ?? position?.y) + contentOrigin({ origin }, 'y')) * scale),
  }
}

export function clampCardDragDelta({ card, content, margin = 16, requestedDx = 0, requestedDy = 0 } = {}) {
  const position = cardPosition(card)
  const geometry = cardGeometry(card)
  const safeMargin = Math.max(0, finiteNumber(margin, 16))
  const originX = contentOrigin(content, 'x')
  const originY = contentOrigin(content, 'y')
  const minX = safeMargin - originX
  const minY = safeMargin - originY
  const maxX = Math.max(minX, contentLimit(content, 'width', geometry.width + safeMargin * 2) - originX - geometry.width - safeMargin)
  const maxY = Math.max(minY, contentLimit(content, 'height', geometry.height + safeMargin * 2) - originY - geometry.height - safeMargin)

  return {
    dx: clamp(finiteNumber(requestedDx), minX - position.x, maxX - position.x),
    dy: clamp(finiteNumber(requestedDy), minY - position.y, maxY - position.y),
  }
}

export function canvasContentPointFromViewport({
  cardHeight = 124,
  cardWidth = 220,
  clientX = 0,
  clientY = 0,
  content,
  margin = 16,
  rect,
  scrollLeft = 0,
  scrollTop = 0,
  zoom = 1,
} = {}) {
  const safeMargin = Math.max(0, finiteNumber(margin, 16))
  const width = Math.max(0, finiteNumber(cardWidth, 220))
  const height = Math.max(0, finiteNumber(cardHeight, 124))
  const scale = safeZoom(zoom)
  const originX = contentOrigin(content, 'x')
  const originY = contentOrigin(content, 'y')
  const rawX = (finiteNumber(clientX) - finiteNumber(rect?.left) + finiteNumber(scrollLeft)) / scale - originX - width / 2
  const rawY = (finiteNumber(clientY) - finiteNumber(rect?.top) + finiteNumber(scrollTop)) / scale - originY - height / 2
  const minX = safeMargin - originX
  const minY = safeMargin - originY
  const maxX = Math.max(minX, contentLimit(content, 'width', width + safeMargin * 2) - originX - width - safeMargin)
  const maxY = Math.max(minY, contentLimit(content, 'height', height + safeMargin * 2) - originY - height - safeMargin)

  return {
    x: clamp(rawX, minX, maxX),
    y: clamp(rawY, minY, maxY),
  }
}
