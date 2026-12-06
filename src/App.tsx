import { useEffect, useMemo, useState } from 'react'
import { LEVELS, WORLDS } from './levels/levels'
import { useLevelSession } from './hooks/useLevelSession'
import { GameWorld } from './game/GameWorld'
import { ControlCenterScene } from './game/ControlCenterScene'
import { CodeEditor } from './editor/CodeEditor'
import { DebugPanel } from './ui/DebugPanel'
import { ObjectivePanel } from './ui/ObjectivePanel'
import { Controls } from './ui/Controls'
import { HintPanel } from './ui/HintPanel'
import { ErrorPanel } from './ui/ErrorPanel'
import { ConsolePanel } from './ui/ConsolePanel'
import { VariableInspector } from './ui/VariableInspector'
import { DashboardPanel } from './ui/DashboardPanel'
import { InventoryPanel } from './ui/InventoryPanel'
import { DictionaryPanel } from './ui/DictionaryPanel'
import { FunctionMachinePanel } from './ui/FunctionMachinePanel'
import { TestsPanel } from './ui/TestsPanel'
import { ConsoleStage } from './ui/ConsoleStage'
import { ObjectWorkshopPanel } from './ui/ObjectWorkshopPanel'
import { CompletionModal } from './ui/CompletionModal'
import { HomePage } from './ui/HomePage'
import { Playground } from './ui/Playground'
import { ForensicsLab } from './forensics/ForensicsLab'

// BASE_URL is '/' in dev but '/Python-Learning-Game/' when built for the
// GitHub Pages project page (see vite.config.ts) — routes must be resolved
// under that prefix or a direct load / refresh of /playground 404s.
const PLAYGROUND_PATH = `${import.meta.env.BASE_URL}playground`.replace(/\/+$/, '')
const HOME_PATH = import.meta.env.BASE_URL
const FORENSICS_PATH = `${import.meta.env.BASE_URL}forensik`.replace(/\/+$/, '')
type AppRoute = 'app' | 'playground' | 'forensics'

function pathToRoute(pathname: string): AppRoute {
  const path = pathname.replace(/\/+$/, '')
  if (path === FORENSICS_PATH) return 'forensics'
  return path === PLAYGROUND_PATH ? 'playground' : 'app'
}

/**
 * Top-level router. Kept deliberately tiny: KodrobotApp owns a Pyodide
 * session (via useLevelSession) the moment it mounts, so it must NOT be
 * mounted at all while the Playground route is active — otherwise two
 * separate Pyodide workers would load at once.
 */
export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => pathToRoute(window.location.pathname))

  useEffect(() => {
    const onPopState = () => setRoute(pathToRoute(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const goToPlayground = () => {
    window.history.pushState(null, '', PLAYGROUND_PATH)
    setRoute('playground')
  }

  const leavePlayground = () => {
    window.history.pushState(null, '', HOME_PATH)
    setRoute('app')
  }

  if (route === 'playground') {
    return <Playground onBack={leavePlayground} />
  }

  if (route === 'forensics') return <ForensicsLab onBack={leavePlayground} />

  const goToForensics = () => {
    window.history.pushState(null, '', FORENSICS_PATH)
    setRoute('forensics')
  }

  return <KodrobotApp onOpenPlayground={goToPlayground} onOpenForensics={goToForensics} />
}

const COMPLETED_STORAGE_KEY = 'csa-programmeringskurs:completed-levels'

function loadCompleted(): Set<number> {
  try {
    const raw = window.localStorage.getItem(COMPLETED_STORAGE_KEY)
    if (!raw) return new Set()
    const ids = JSON.parse(raw)
    return Array.isArray(ids) ? new Set(ids.filter((id) => typeof id === 'number')) : new Set()
  } catch {
    return new Set()
  }
}

function saveCompleted(completed: Set<number>) {
  try {
    window.localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify([...completed]))
  } catch {
    // Private browsing / storage disabled — progress just won't persist.
  }
}

function KodrobotApp({ onOpenPlayground, onOpenForensics }: { onOpenPlayground: () => void; onOpenForensics: () => void }) {
  const [view, setView] = useState<'home' | 'game'>('home')
  const [levelIndex, setLevelIndex] = useState(0)
  const [completed, setCompleted] = useState<Set<number>>(loadCompleted)
  const [modalDismissed, setModalDismissed] = useState(false)

  const level = LEVELS[levelIndex]
  const session = useLevelSession(level)

  const enterWorld = (worldId: string) => {
    const firstIndex = LEVELS.findIndex((l) => l.world === worldId)
    if (firstIndex !== -1) setLevelIndex(firstIndex)
    setView('game')
  }

  const backToWorlds = () => setView('home')

  const navGroups = useMemo(() => {
    const groups: { world: string; title: string; items: { level: (typeof LEVELS)[number]; index: number }[] }[] = []
    LEVELS.forEach((l, i) => {
      const last = groups[groups.length - 1]
      if (last && last.world === l.world) {
        last.items.push({ level: l, index: i })
      } else {
        groups.push({
          world: l.world,
          title: WORLDS.find((w) => w.id === l.world)?.title ?? l.world,
          items: [{ level: l, index: i }]
        })
      }
    })
    return groups
  }, [])

  const worldTitle = WORLDS.find((w) => w.id === level.world)?.title ?? level.world

  useEffect(() => {
    setModalDismissed(false)
  }, [levelIndex])

  useEffect(() => {
    if (session.completion?.levelId === level.id) {
      setCompleted((prev) => {
        if (prev.has(level.id)) return prev
        const next = new Set(prev)
        next.add(level.id)
        return next
      })
    }
  }, [session.completion, level.id])

  // Persist completed levels so progress survives a page refresh.
  useEffect(() => {
    saveCompleted(completed)
  }, [completed])

  const linesOfCode = useMemo(
    () => session.code.split('\n').filter((l) => l.trim().length > 0).length,
    [session.code]
  )

  const worldLevelIndexes = useMemo(
    () => LEVELS.map((l, i) => (l.world === level.world ? i : -1)).filter((i) => i !== -1),
    [level.world]
  )
  const isLastLevel = levelIndex === worldLevelIndexes[worldLevelIndexes.length - 1]
  const worldLevelPosition = worldLevelIndexes.indexOf(levelIndex)
  const showModal = session.phase === 'success' && session.completion?.levelId === level.id && !modalDismissed

  const goToNext = () => {
    if (!isLastLevel) setLevelIndex((i) => i + 1)
  }

  const worldView = (() => {
    switch (level.type) {
      case 'robot':
        return <GameWorld level={level.randomMaze ? { ...level, tileGrid: session.activeGrid } : level} worldState={session.worldState} lastStep={session.lastStep} />
      case 'dashboard':
        return <DashboardPanel variables={session.currentVariables} watch={level.watchVariables ?? []} />
      case 'inventory':
        return <InventoryPanel variables={session.finalVariables} listName={level.watchList ?? ''} />
      case 'dictionary':
        return <DictionaryPanel variables={session.finalVariables} dictName={level.watchDict ?? ''} />
      case 'function':
        return <FunctionMachinePanel lastCall={session.lastCall} lastReturn={session.lastReturn} />
      case 'tests':
        return <TestsPanel tests={level.tests ?? []} testResults={session.testResults} />
      case 'class':
        return <ObjectWorkshopPanel key={level.id} output={session.consoleLines.join('')} returned={session.lastReturn} level={level} variables={session.currentVariables} results={session.testResults} />
      case 'terminal':
        return <ConsoleStage lines={session.consoleLines} />
      case 'scene':
        return (
          <ControlCenterScene
            sceneId={level.visualScene ?? ''}
            variables={session.currentVariables}
            consoleLines={session.consoleLines}
          />
        )
      default:
        return null
    }
  })()

  if (view === 'home') {
    return (
      <div className="app">
        <header className="app-header">
          <div className="app-header__brand">
            <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="CSA" className="app-header__logo" />
          </div>
        </header>
        <HomePage worlds={WORLDS} levels={LEVELS} completed={completed} onEnter={enterWorld} onOpenPlayground={onOpenPlayground} onOpenForensics={onOpenForensics} />
      </div>
    )
  }

  const currentWorldGroup = navGroups.find((group) => group.world === level.world)

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__brand">
          <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="CSA" className="app-header__logo" />
        </div>
        <button className="btn btn--ghost btn--small app-header__home" onClick={backToWorlds}>
          ← Världar
        </button>
        <nav className="level-nav">
          {currentWorldGroup && (
            <div className="level-nav__group" key={currentWorldGroup.world} data-world={currentWorldGroup.world}>
              <span className="level-nav__world">{currentWorldGroup.title}</span>
              <div className="level-nav__row">
                {currentWorldGroup.items.map(({ level: l, index: i }, position) => (
                  <button
                    key={l.id}
                    className={`level-nav__item${i === levelIndex ? ' level-nav__item--active' : ''}${
                      completed.has(l.id) ? ' level-nav__item--done' : ''
                    }`}
                    onClick={() => setLevelIndex(i)}
                    title={l.title}
                  >
                    {completed.has(l.id) ? '✓' : position + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </nav>
      </header>

      <ObjectivePanel
        level={level}
        levelIndex={worldLevelPosition}
        totalLevels={worldLevelIndexes.length}
        worldTitle={worldTitle}
      />

      <main className="main-split">
        <section className="panel panel--world">
          {worldView}
          {level.type === 'robot' && session.lastActionNote && session.phase === 'running' && (
            <div className="world-note">{session.lastActionNote}</div>
          )}
        </section>

        <section className="panel panel--editor">
          <CodeEditor
            value={session.code}
            onChange={session.setCode}
            highlightedLine={session.highlightedLine}
            readOnly={session.phase === 'running' || session.phase === 'paused' || session.phase === 'awaiting_input'}
          />
          {session.debugMode && <DebugPanel phase={session.phase} step={session.lastStep} progress={session.debugProgress} />}
          {(level.type === 'scene' || (level.type === 'robot' && ['sakerhetssystemet', 'datacentret', 'expeditionen'].includes(level.world))) && level.showVariables && (
            <VariableInspector variables={session.currentVariables} compact />
          )}
          {level.showConsole && (
            <ConsolePanel
              lines={session.consoleLines}
              pendingPrompt={session.pendingPrompt}
              onSubmit={session.submitInput}
            />
          )}
        </section>
      </main>

      {session.phase === 'error' && session.error && <ErrorPanel error={session.error} />}

      {session.phase === 'failed' && (
        <div className="not-there-yet">
          {session.failureReason ?? (level.world === 'expeditionen'
            ? `Nå målet och reparera alla reläer. ${level.requireAllResources === false ? 'Välj laddstopp så att energin räcker och kontrollera uppgiftens beräkningar.' : 'Samla alla energiceller.'} Kontrollera batteriet och använd rätt verktyg framför hindret. Återställ för ett nytt försök.`
            : level.world === 'datacentret'
            ? 'Kontrollera listornas ordning, registrets nycklar och värden och dina beräkningar. Aktivera panel A och nå sedan målet.'
            : level.world === 'sakerhetssystemet'
            ? 'Inte klart än. Besök panelrutorna och använd activate() med rätt villkor. Lägg robotens rörelser i rätt gren och nå den gröna målrutan.'
            : level.type === 'class'
            ? 'Titta på kontrollerna i verkstaden. Öppna en ledtråd om du kör fast.'
            : level.type === 'robot'
            ? 'Koden kördes utan fel, men roboten nådde inte målet än. Titta på var den stannade och prova att ändra koden.'
              : 'Koden kördes utan fel, men resultatet stämmer inte riktigt än. Kolla igenom villkoren i din kod och kör igen.')}
        </div>
      )}

      {showModal && level.type === 'class' && (
        <div className="lab-success" role="status">
          <strong>Uppdrag klart!</strong><span>{level.successTip}</span>
          <button className="btn btn--primary" onClick={isLastLevel ? backToWorlds : goToNext}>
            {isLastLevel ? 'Till kartan' : 'Nästa uppdrag →'}
          </button>
        </div>
      )}
      <footer className="app-footer">
        {level.hints.length > 0 && (
          <HintPanel
            hints={level.hints}
            revealedCount={session.hintIndex}
            onReveal={session.revealNextHint}
          />
        )}
        <Controls
          phase={session.phase}
          speed={session.speed}
          onSpeedChange={session.setSpeed}
          onRun={session.runCode}
          onRunTests={level.type === 'tests' ? session.runTests : undefined}
          onDebug={session.debugCode}
          onPause={session.pause}
          onResume={session.resume}
          onStep={session.stepOnce}
          onStop={session.stop}
          onReset={session.reset}
          engineReady={session.engineStatus === 'ready'}
          canPause={session.canPause}
        />
      </footer>

      {showModal && level.type !== 'class' && (
        <CompletionModal
          level={level}
          linesOfCode={linesOfCode}
          runCount={session.runCount}
          isLastLevel={isLastLevel}
          onNext={goToNext}
          onDismiss={() => setModalDismissed(true)}
          onBackToWorlds={backToWorlds}
        />
      )}
    </div>
  )
}
