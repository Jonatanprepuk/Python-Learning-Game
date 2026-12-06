import { useCallback, useEffect, useRef, useState } from 'react'
import type { FriendlyError, LevelDefinition, SimWorldState, SnapshotValue, TestOutcome, TileKind, TraceStep } from '../types'
import { createInitialState, checkWin } from '../engine/simulate'
import { usePyodideRunner } from './usePyodideRunner'
import { mazeKey, nextUniqueMaze } from '../levels/loopMaze'

export type RunPhase = 'idle' | 'running' | 'paused' | 'awaiting_input' | 'success' | 'failed' | 'error'

interface TracePlayback {
  token: number
  paused: boolean
  advance: () => void
}

const BASE_STEP_DELAY_MS = 420

/** How long the TestsPanel takes to tick through one result — kept here, not
 * in the panel, so the completion modal can be held back by the same amount
 * (see finishRun) instead of popping up while checkmarks are still revealing. */
export const TEST_REVEAL_DELAY_MS = 450

// Reuse the last successful definition. A direct visit still has a working example.
function initialCode(level: LevelDefinition) {
  if (level.world === 'autonoma-system' && level.id === 102) {
    try {
      const previous = sessionStorage.getItem('oop.robot')
      if (previous) return previous.trimEnd() + '\n\n# Skapa din robot här, utan indrag.\n'
    } catch { /* Storage may be disabled. */ }
  }
  return level.starterCode
}

export function useLevelSession(level: LevelDefinition) {
  const { status: engineStatus, run } = usePyodideRunner()

  const [code, setCodeState] = useState(() => initialCode(level))
  const [completion, setCompletion] = useState<{ levelId: number; run: number } | null>(null)
  const [mazeGrid, setMazeGrid] = useState(level.tileGrid)
  const activeGrid = level.randomMaze ? mazeGrid : level.tileGrid
  const [worldState, setWorldState] = useState<SimWorldState>(() =>
    createInitialState(level.tileGrid, level.playerStart, level.mechanisms, level.expedition)
  )
  const [phase, setPhase] = useState<RunPhase>('idle')
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null)
  const [error, setError] = useState<FriendlyError | null>(null)
  const [runCount, setRunCount] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [hintIndex, setHintIndex] = useState(0)
  const [lastActionNote, setLastActionNote] = useState<string | null>(null)
  const [lastStep, setLastStep] = useState<TraceStep | null>(null)
  const [consoleLines, setConsoleLines] = useState<string[]>([])
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null)
  const [finalVariables, setFinalVariables] = useState<Record<string, SnapshotValue> | null>(null)
  const [lastCall, setLastCall] = useState<TraceStep['callInfo'] | null>(null)
  const [lastReturn, setLastReturn] = useState<TraceStep['returnInfo'] | null>(null)
  const [testResults, setTestResults] = useState<TestOutcome[] | null>(null)
  const [currentVariables, setCurrentVariables] = useState<Record<string, SnapshotValue> | null>(null)
  const [failureReason, setFailureReason] = useState<string | null>(null)
  const [debugMode, setDebugMode] = useState(false)
  const [debugProgress, setDebugProgress] = useState({ current: 0, total: 0 })

  const runToken = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const completionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputsRef = useRef<string[]>([])
  const consoleRef = useRef<string[]>([])
  const seenMazes = useRef(new Set<string>())
  const playbackRef = useRef<TracePlayback | null>(null)
  const debugModeRef = useRef(false)
  const testsModeRef = useRef(false)
  const speedRef = useRef(speed)
  speedRef.current = speed

  // Remembers what the player typed on each level, across switching between
  // levels in the nav bar (not across a page reload). Written on every
  // keystroke (see setCode below) rather than only at switch-time, so there's
  // no reliance on catching the outgoing level's code in an effect closure
  // at exactly the right moment.
  const codeCacheRef = useRef<Map<number, string>>(new Map())

  const setCode = useCallback(
    (value: string) => {
      codeCacheRef.current.set(level.id, value)
      setCodeState(value)
    },
    [level.id]
  )

  // Reset all per-level state whenever the active level changes. Keyed on
  // level.id (not the whole object) so that a level whose tileGrid mutates in
  // place while staying "the same level" — e.g. the Playground's editable
  // grid — doesn't wipe the player's code/console every time a tile changes.
  useEffect(() => {
    runToken.current += 1
    if (timerRef.current) clearTimeout(timerRef.current)
    if (completionTimerRef.current) clearTimeout(completionTimerRef.current)
    playbackRef.current = null
    debugModeRef.current = false
    inputsRef.current = []
    consoleRef.current = []
    setCode(codeCacheRef.current.get(level.id) ?? initialCode(level))
    setCompletion(null)
    setMazeGrid(level.tileGrid)
    seenMazes.current = level.randomMaze ? new Set([mazeKey(level.tileGrid)]) : new Set()
    setWorldState(createInitialState(level.tileGrid, level.playerStart, level.mechanisms, level.expedition))
    setPhase('idle')
    setHighlightedLine(null)
    setError(null)
    setRunCount(0)
    setHintIndex(0)
    setLastActionNote(null)
    setLastStep(null)
    setConsoleLines([])
    setPendingPrompt(null)
    setFinalVariables(null)
    setLastCall(null)
    setLastReturn(null)
    setCurrentVariables(null)
    setTestResults(null)
    setFailureReason(null)
    setDebugMode(false)
    setDebugProgress({ current: 0, total: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id])

  // Re-derive worldState from the current level.tileGrid without touching
  // code/console/phase — used after editing the Playground's grid so a
  // freshly-placed coin doesn't render as "already collected".
  const refreshWorld = useCallback(() => {
    setWorldState(createInitialState(level.tileGrid, level.playerStart, level.mechanisms, level.expedition))
  }, [level])

  const stop = useCallback(() => {
    runToken.current += 1
    if (timerRef.current) clearTimeout(timerRef.current)
    if (completionTimerRef.current) clearTimeout(completionTimerRef.current)
    playbackRef.current = null
    debugModeRef.current = false
    setPhase('idle')
    setDebugMode(false)
    setHighlightedLine(null)
    setPendingPrompt(null)
  }, [])

  const reset = useCallback(() => {
    stop()
    inputsRef.current = []
    consoleRef.current = []
    setCode(initialCode(level))
    setWorldState(createInitialState(activeGrid, level.playerStart, level.mechanisms, level.expedition))
    setError(null)
    setLastActionNote(null)
    setLastStep(null)
    setConsoleLines([])
    setFinalVariables(null)
    setLastCall(null)
    setLastReturn(null)
    setCurrentVariables(null)
    setTestResults(null)
    setFailureReason(null)
    setCompletion(null)
    setDebugProgress({ current: 0, total: 0 })
  }, [level, activeGrid, stop, setCode])

  const finishRun = useCallback(
    (
      steps: TraceStep[],
      finalVars: Record<string, SnapshotValue> | undefined,
      grid: TileKind[][],
      hasIfStatement?: boolean,
      movedInFor?: boolean,
      movedInWhile?: boolean,
      hasFunctionDef?: boolean,
      hasWhileLoop?: boolean,
      hasForLoop?: boolean,
      testResults?: TestOutcome[],
      withTests = true,
      token = runToken.current
    ) => {
      setFinalVariables(finalVars ?? null)
      setTestResults(testResults ?? null)
      // The last line-level 'state' snapshot never captures the very last
      // statement's own effect (the trace event fires before a line runs),
      // so settle on the guaranteed-complete end-of-run snapshot here.
      if (finalVars) setCurrentVariables(finalVars)

      // 'tests' levels can be run two ways: a plain "Kör kod" (withTests
      // false) just executes the player's own code — handy for trying out
      // calls or print()s before committing — without grading it against the
      // level's examples. Only "Kör tester" (withTests true) actually checks
      // the result and can flip the level to success/failed.
      if (level.type === 'tests' && !withTests) {
        setFailureReason(null)
        setPhase('idle')
        setCompletion(null)
        setHighlightedLine(null)
        return
      }

      const finalState = steps.length ? steps[steps.length - 1].state : createInitialState(grid, level.playerStart, level.mechanisms, level.expedition)
      const variables = finalVars ?? {}
      let won: boolean
      const loopSatisfied = !level.requiredLoop || (level.requiredLoop === 'for' ? movedInFor : movedInWhile)
      const ifSatisfied = !level.requireIfStatement || hasIfStatement
      const functionSatisfied = !level.requireFunctionDef || hasFunctionDef
      const whileSatisfied = !level.requireWhileLoop || hasWhileLoop
      const forSatisfied = !level.requireForLoop || hasForLoop
      const noLoopsSatisfied = !level.forbidLoops || (!hasWhileLoop && !hasForLoop)
      if (level.successCheck) {
        // Robot levels with a successCheck validate BOTH the code's result and
        // that the robot actually reached the goal (e.g. a door-unlock room).
        won =
          level.successCheck({
            hasIfStatement,
            variables,
            consoleLines: consoleRef.current,
            ranWithoutError: true,
            usedInput: inputsRef.current.length > 0,
            testResults
          }) && (level.type !== 'robot' || checkWin(finalState, grid, level.requireAllResources))
      } else if (level.type === 'robot') {
        won = checkWin(finalState, grid, level.requireAllResources)
      } else {
        won = true
      }
      won = won && Boolean(loopSatisfied) && Boolean(ifSatisfied) && Boolean(functionSatisfied) && Boolean(whileSatisfied) && Boolean(forSatisfied) && Boolean(noLoopsSatisfied)

      const applyOutcome = () => {
        if (runToken.current !== token) return
        setFailureReason(
          !loopSatisfied
            ? `Använd ${level.requiredLoop}-loopen för att faktiskt flytta roboten.`
            : !ifSatisfied
            ? 'Använd en if-sats för att välja vad roboten ska göra.'
            : !functionSatisfied
            ? 'Skapa en egen funktion med def och anropa den.'
            : !whileSatisfied
            ? 'Använd en while-loop för att upprepa funktionen.'
            : !forSatisfied
            ? 'Använd en for-loop i din funktion.'
            : !noLoopsSatisfied
            ? 'Lös uppgiften med rekursion istället för en loop (for/while).'
            : null
        )
        if (won && level.world === 'autonoma-system' && level.id === 101) {
          try { sessionStorage.setItem('oop.robot', code) } catch { /* Use the example instead. */ }
        }
        setPhase(won ? 'success' : 'failed')
        setCompletion(won ? { levelId: level.id, run: runToken.current } : null)
        setHighlightedLine(null)
      }

      if (completionTimerRef.current) clearTimeout(completionTimerRef.current)
      if (level.type === 'tests' && testResults && testResults.length > 0) {
        // Hold the success/failed flip (and with it the completion modal)
        // back until the TestsPanel has finished ticking through its
        // checkmarks, so "uppdrag slutfört" never appears mid-reveal.
        // +400ms covers the last item's own check-pop animation (350ms, see
        // global.css .tests-panel__item--pass .tests-panel__icon) plus a
        // small margin, so the modal never beats that icon to the screen.
        completionTimerRef.current = setTimeout(applyOutcome, testResults.length * TEST_REVEAL_DELAY_MS + 400)
      } else if (level.type === 'class' && won) {
        // Let the final object state and checks appear before the modal covers them.
        completionTimerRef.current = setTimeout(applyOutcome, 1400)
      } else {
        applyOutcome()
      }
    },
    [level, code]
  )

  const playTrace = useCallback(
    (steps: TraceStep[], token: number, onDone: () => void, debug: boolean) => {
      let index = 0
      let visibleIndex = 0
      const total = steps.filter(step => step.type !== 'state').length
      const playback: TracePlayback = { token, paused: debug, advance: () => {} }
      playbackRef.current = playback
      setDebugProgress({ current: 0, total })
      if (debug) {
        setHighlightedLine(steps.find(step => step.type !== 'state')?.line ?? null)
        setPhase('paused')
      }

      const advance = () => {
        if (runToken.current !== token || playbackRef.current !== playback) return
        timerRef.current = null
        // During debugging, one click advances to the next action or sensor.
        // Snapshots in between still update variables, but do not consume a step.
        if (playback.paused || level.world === 'produktionshallen') {
          while (index < steps.length && steps[index].type === 'state') {
            const variables = steps[index].variables
            if (variables) setCurrentVariables(variables)
            index += 1
          }
        }
        if (index >= steps.length) {
          playbackRef.current = null
          onDone()
          return
        }

        const s = steps[index]
        setWorldState(s.state)
        setHighlightedLine(s.line)
        setLastActionNote(s.note ?? null)
        setLastStep(s)
        if ((s.type === 'print' || s.type === 'input') && s.output !== undefined) {
          consoleRef.current = [...consoleRef.current, s.output]
          setConsoleLines(consoleRef.current)
        }
        if (s.type === 'call' && s.callInfo) {
          setLastCall(s.callInfo)
          setLastReturn(null)
        }
        if (s.type === 'return' && s.returnInfo) setLastReturn(s.returnInfo)
        if (s.type === 'state' && s.variables) setCurrentVariables(s.variables)
        if (s.type !== 'state') {
          visibleIndex += 1
          setDebugProgress({ current: visibleIndex, total })
        }
        index += 1
        if (!playback.paused) {
          const delay = (level.world === 'produktionshallen' ? 90 : level.type === 'class' ? 135 : BASE_STEP_DELAY_MS) / speedRef.current
          timerRef.current = setTimeout(advance, delay)
        }
      }

      playback.advance = advance
      if (!debug) advance()
    },
    [level.world]
  )

  const execute = useCallback(
    async (inputs: string[], token: number, grid: TileKind[][], debug: boolean, withTests: boolean) => {
      const result = await run({
        code,
        tileGrid: grid,
        playerStart: level.playerStart,
        inputs,
        doorCondition: level.doorCondition, mechanisms: level.mechanisms, expedition: level.expedition,
        testSetup: withTests ? level.testSetup : undefined,
        testFunction: withTests ? level.testFunction : undefined,
        tests: withTests ? level.tests?.map((t) => t.args) : undefined
      })

      if (runToken.current !== token) return

      if (!result.ok) {
        setPhase('error')
        setError(
          result.error ?? {
            title: 'Något blev fel',
            message: 'Koden kunde inte köras just nu. Försök igen.',
            technical: 'unknown'
          }
        )
        setHighlightedLine(result.error?.line ?? null)
        return
      }

      if (result.awaitingInput) {
        const prompt = result.awaitingInput.prompt
        playTrace(result.steps, token, () => {
          if (runToken.current !== token) return
          setPendingPrompt(prompt)
          setPhase('awaiting_input')
        }, debug)
        return
      }

      playTrace(result.steps, token, () => finishRun(result.steps, result.finalVariables, grid, result.hasIfStatement, result.movedInFor, result.movedInWhile, result.hasFunctionDef, result.hasWhileLoop, result.hasForLoop, result.testResults, withTests, token), debug)
    },
    [code, level, run, playTrace, finishRun]
  )

  const startRun = useCallback((debug: boolean, withTests: boolean) => {
    if (phase === 'running' || phase === 'paused' || phase === 'awaiting_input') return
    runToken.current += 1
    const token = runToken.current
    debugModeRef.current = debug
    testsModeRef.current = withTests
    setDebugMode(debug)
    setDebugProgress({ current: 0, total: 0 })
    const grid = level.randomMaze ? nextUniqueMaze(seenMazes.current) : activeGrid
    if (level.randomMaze) setMazeGrid(grid)
    inputsRef.current = []
    consoleRef.current = []
    setPhase('running')
    setError(null)
    setPendingPrompt(null)
    setHighlightedLine(null)
    setLastStep(null)
    setLastActionNote(null)
    setFinalVariables(null)
    setLastCall(null)
    setLastReturn(null)
    setCurrentVariables(null)
    setTestResults(null)
    setFailureReason(null)
    setCompletion(null)
    setWorldState(createInitialState(grid, level.playerStart, level.mechanisms, level.expedition))
    setRunCount((c) => c + 1)
    setConsoleLines([])
    void execute([], token, grid, debug, withTests)
  }, [phase, level, activeGrid, execute])

  const runCode = useCallback(() => startRun(false, level.type !== 'tests'), [startRun, level.type])
  const debugCode = useCallback(() => startRun(true, level.type !== 'tests'), [startRun, level.type])
  const runTests = useCallback(() => startRun(false, true), [startRun])

  const pause = useCallback(() => {
    const playback = playbackRef.current
    if (!playback || phase !== 'running') return
    playback.paused = true
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    debugModeRef.current = true
    setDebugMode(true)
    setPhase('paused')
  }, [phase])

  const resume = useCallback(() => {
    const playback = playbackRef.current
    if (!playback || phase !== 'paused') return
    playback.paused = false
    setPhase('running')
    playback.advance()
  }, [phase])

  const stepOnce = useCallback(() => {
    const playback = playbackRef.current
    if (!playback || phase !== 'paused') return
    playback.advance()
  }, [phase])

  const submitInput = useCallback(
    (value: string) => {
      if (phase !== 'awaiting_input') return
      runToken.current += 1
      const token = runToken.current
      inputsRef.current = [...inputsRef.current, value]
      consoleRef.current = []
      setPendingPrompt(null)
      setPhase('running')
      setLastCall(null)
      setLastReturn(null)
      setCurrentVariables(null)
      setWorldState(createInitialState(activeGrid, level.playerStart, level.mechanisms, level.expedition))
      setConsoleLines([])
      void execute(inputsRef.current, token, activeGrid, debugModeRef.current, testsModeRef.current)
    },
    [phase, level, activeGrid, execute]
  )

  const revealNextHint = useCallback(() => {
    setHintIndex((i) => Math.min(i + 1, level.hints.length))
  }, [level.hints.length])

  return {
    engineStatus,
    code,
    completion,
    setCode,
    worldState,
    activeGrid,
    phase,
    highlightedLine,
    error,
    runCount,
    speed,
    setSpeed,
    hintIndex,
    revealNextHint,
    lastActionNote,
    lastStep,
    consoleLines,
    pendingPrompt,
    submitInput,
    finalVariables,
    lastCall,
    lastReturn,
    currentVariables,
    testResults,
    failureReason,
    debugMode,
    debugProgress,
    canPause: phase === 'running' && playbackRef.current !== null,
    runCode,
    runTests,
    debugCode,
    pause,
    resume,
    stepOnce,
    stop,
    reset,
    refreshWorld
  }
}
