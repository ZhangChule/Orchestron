function tabIds(tabs) {
  return (Array.isArray(tabs) ? tabs : [])
    .map((tab) => typeof tab === 'string' ? tab : tab?.id)
    .filter(Boolean)
}

export function nextInspectorTabId(tabs, currentTabId, key) {
  const ids = tabIds(tabs)
  if (!ids.length) return null
  if (key === 'Home') return ids[0]
  if (key === 'End') return ids.at(-1)
  const direction = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : null
  if (direction === null) return null
  const currentIndex = ids.indexOf(currentTabId)
  if (currentIndex < 0) return null
  return ids[(currentIndex + direction + ids.length) % ids.length]
}
