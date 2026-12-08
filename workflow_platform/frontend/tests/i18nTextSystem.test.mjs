import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8')

function functionSource(name, nextName) {
  const start = appSource.indexOf(`function ${name}`)
  const end = appSource.indexOf(`function ${nextName}`, start)
  assert.notEqual(start, -1, `${name} should exist`)
  assert.notEqual(end, -1, `${nextName} should exist after ${name}`)
  return appSource.slice(start, end)
}

function translationValues(key) {
  const escapedKey = key.replaceAll('.', '\\.')
  return [...appSource.matchAll(new RegExp(`'${escapedKey}':\\s*'([^']*)'`, 'g'))]
    .map((match) => match[1])
}

test('Virtual Machining Inspector uses localized labels, states, and units', () => {
  const source = functionSource('virtualInspectorHtml', 'virtualGeometrySourceText')
  const expectedKeys = [
    'virtual.inspector.workflowLabel',
    'virtual.inspector.nodeId',
    'virtual.inspector.geometrySource',
    'virtual.inspector.geometryArtifact',
    'virtual.inspector.designSurfaceThickness',
    'virtual.inspector.executionSurfaceThickness',
    'virtual.inspector.currentThicknessField',
    'virtual.inspector.executionRadialDepthField',
    'virtual.inspector.runtimeBase',
    'virtual.inspector.sourcePatches',
    'virtual.inspector.previewSession',
    'virtual.inspector.previewSource',
    'virtual.value.notAvailable',
    'virtual.value.notConfigured',
    'virtual.value.notRunYet',
    'virtual.value.none',
    'virtual.value.notReady',
    'virtual.value.active',
  ]

  for (const key of expectedKeys) {
    assert.match(source, new RegExp(`t\\('${key.replaceAll('.', '\\.')}'\\)`), `${key} should be rendered through t()`)
    assert.equal(translationValues(key).length, 2, `${key} should have zh and en resources`)
  }
  assert.match(source, /t\('unit\.mm'\)/)
  assert.doesNotMatch(source, /<dt>Workflow label<\/dt>|<dt>Node ID<\/dt>|<dt>Geometry source<\/dt>|<dt>Geometry artifact<\/dt>/)
  assert.doesNotMatch(source, /<dt>Design surface thickness<\/dt>|<dt>Execution surface thickness<\/dt>|<dt>Runtime base<\/dt>|<dt>Source patches<\/dt>/)
  assert.doesNotMatch(source, /'not available'|'not configured'|'not run yet'|'none'|'not ready'|'active'/)
})

test('Virtual Machining geometry and field summaries localize operator-facing grammar without translating technical IDs', () => {
  const geometrySource = functionSource('virtualGeometrySourceText', 'geometryArtifactOptionsHtml')
  const artifactOptions = functionSource('geometryArtifactOptionsHtml', 'upstreamVirtualNodeOptionsHtml')
  const fieldSummary = functionSource('fieldSummaryText', 'numericValuesFromField')
  const expectedKeys = [
    'virtual.geometry.fileArtifact',
    'virtual.geometry.fileUnavailable',
    'virtual.geometry.upstreamArtifact',
    'virtual.geometry.upstreamUnavailable',
    'virtual.geometry.parametric',
    'virtual.value.notSelected',
    'virtual.value.notResolved',
    'virtual.artifact.stale',
    'virtual.artifact.fresh',
    'virtual.inspector.fieldSummary',
  ]

  for (const key of expectedKeys) {
    assert.equal(translationValues(key).length, 2, `${key} should have zh and en resources`)
  }
  assert.match(geometrySource, /formatTranslation\('virtual\.geometry\.fileArtifact'/)
  assert.match(geometrySource, /formatTranslation\('virtual\.geometry\.upstreamArtifact'/)
  assert.match(geometrySource, /t\('virtual\.geometry\.parametric'\)/)
  assert.doesNotMatch(geometrySource, /return `file |return `upstream |return 'parametric'/)
  assert.match(artifactOptions, /t\('virtual\.artifact\.stale'\)/)
  assert.match(artifactOptions, /t\('virtual\.artifact\.fresh'\)/)
  assert.match(fieldSummary, /formatTranslation\('virtual\.inspector\.fieldSummary'/)
  assert.doesNotMatch(fieldSummary, /return 'not available'|return `count /)
})

test('status resources do not leak the opposite language into zh or en', () => {
  const demoLoaded = translationValues('status.demoLoaded')
  const snapshotExported = translationValues('status.snapshotExported')
  const snapshotImported = translationValues('status.snapshotImported')
  const snapshotImportFailed = translationValues('status.snapshotImportFailed')
  const runBlocked = translationValues('status.runBlocked')
  const logicExecutionBlocked = translationValues('status.logicExecutionBlocked')

  assert.equal(demoLoaded.length, 2)
  assert.equal(snapshotExported.length, 2)
  assert.equal(snapshotImported.length, 2)
  assert.equal(snapshotImportFailed.length, 2)
  assert.equal(runBlocked.length, 2)
  assert.equal(logicExecutionBlocked.length, 2)
  assert.notEqual(demoLoaded[0], demoLoaded[1])
  assert.notEqual(snapshotExported[0], snapshotExported[1])
  assert.notEqual(snapshotImported[0], snapshotImported[1])
  assert.notEqual(snapshotImportFailed[0], snapshotImportFailed[1])
  assert.notEqual(runBlocked[0], runBlocked[1])
  assert.equal(logicExecutionBlocked[1], 'Logic nodes use the minimal local runtime semantics in this phase.')
})

test('Results ordering description names the matrix order I then J then K in both languages', () => {
  const values = translationValues('results.defaultOrder')

  assert.equal(values.length, 2)
  for (const value of values) {
    assert.match(value, /I[\s\S]*J[\s\S]*K/)
  }
})
