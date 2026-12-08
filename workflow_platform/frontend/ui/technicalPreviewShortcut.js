/**
 * Read-only plan for the existing virtual-machining preview sequence.
 *
 * The plan deliberately describes evidence and existing handler boundaries;
 * it never issues Unity commands, creates sessions, or updates artifacts.
 */
export const TECHNICAL_PREVIEW_ACTION_IDS = Object.freeze([
  'validate-current-result',
  'prepare-scene',
  'start-machining',
  'wait-for-completed',
  'capture-tridexel',
  'report-terminal-state',
])

const OPERATION_V1_ACTION_IDS = Object.freeze([
  'validate-current-result',
  'prepare-scene',
  'await-scene-input-ready',
  'start-machining',
  'wait-for-completed',
  'capture-tridexel',
  'report-terminal-state',
])

const INTERRUPTION_STATES = new Set(['warning', 'invalidated', 'timeout'])

function latestPredictionAvailable(latestPrediction) {
  return latestPrediction === true || latestPrediction?.available === true
}

function guardDecision(guard) {
  if (guard === true || guard?.allowed === true) return { allowed: true, reason: null }
  return {
    allowed: false,
    reason: guard?.reason || 'preview-guard-rejected',
  }
}

/**
 * Builds the UI-only technical-preview plan from already-known evidence.
 * The caller owns the real guard and command handlers.
 */
export function createTechnicalPreviewPlan({
  artifactCaptured = false,
  bridgeMode = 'legacy',
  guard = null,
  interruption = null,
  latestPrediction = null,
} = {}) {
  if (artifactCaptured) {
    return {
      actions: [],
      allowed: false,
      reason: null,
      terminalState: 'artifact-captured-unconfirmed-idle',
    }
  }

  if (INTERRUPTION_STATES.has(interruption)) {
    return {
      actions: [],
      allowed: false,
      reason: interruption,
      terminalState: interruption,
    }
  }

  if (!latestPredictionAvailable(latestPrediction)) {
    return {
      actions: [],
      allowed: false,
      reason: 'no-latest-prediction',
      terminalState: 'guard-rejected',
    }
  }

  const resolvedGuard = guardDecision(guard)
  if (!resolvedGuard.allowed) {
    return {
      actions: [],
      allowed: false,
      reason: resolvedGuard.reason,
      terminalState: 'guard-rejected',
    }
  }

  return {
    actions: bridgeMode === 'operation-v1'
      ? [...OPERATION_V1_ACTION_IDS]
      : [...TECHNICAL_PREVIEW_ACTION_IDS],
    allowed: true,
    reason: null,
    terminalState: null,
  }
}

function terminalResult(stage, evidence, terminalState = evidence, reason = null) {
  return {
    evidence,
    reason,
    stage,
    terminalState,
  }
}

function currentInterruption(interruption) {
  return typeof interruption === 'function' ? interruption() ?? null : null
}

function capturedArtifact(artifactCaptured) {
  return typeof artifactCaptured === 'function' ? artifactCaptured() === true : artifactCaptured === true
}

/**
 * Runs the UI-level sequence through injected, existing preview handlers.
 *
 * This function deliberately has no Unity bridge, queue, session, or artifact
 * ownership. It only decides whether the next existing handler may run and
 * reports the evidence that the caller already has.
 */
export async function runTechnicalPreviewOrchestration({
  artifactCaptured = false,
  interruption = () => null,
  onStage = () => {},
  plan = null,
  prepareScene = async () => false,
  startMachining = async () => false,
  targetStillMatches = () => true,
} = {}) {
  if (!plan?.allowed) {
    const terminalState = plan?.terminalState ?? 'guard-rejected'
    return terminalResult(
      'validate-current-result',
      terminalState === 'guard-rejected' ? 'guard-rejected' : terminalState,
      terminalState,
      plan?.reason ?? null,
    )
  }

  onStage('validate-current-result', 'validated')
  const prepared = await prepareScene({ onStage })
  if (!prepared) {
    const evidence = currentInterruption(interruption) ?? 'failed'
    return terminalResult('prepare-scene', evidence)
  }

  const preparedInterruption = currentInterruption(interruption)
  if (preparedInterruption) return terminalResult('prepare-scene', preparedInterruption)
  if (!targetStillMatches()) return terminalResult('validate-current-result', 'guard-rejected', 'guard-rejected', 'selection-changed')

  const started = await startMachining({ onStage, prepared })
  if (!started) {
    const evidence = currentInterruption(interruption) ?? 'failed'
    return terminalResult('wait-for-completed', evidence)
  }

  const completionInterruption = currentInterruption(interruption)
  if (completionInterruption) return terminalResult('wait-for-completed', completionInterruption)
  if (!capturedArtifact(artifactCaptured)) {
    return terminalResult('capture-tridexel', 'callback-received-artifact-unconfirmed')
  }
  return terminalResult('report-terminal-state', 'artifact-captured-unconfirmed-idle')
}
