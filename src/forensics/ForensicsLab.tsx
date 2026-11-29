import { useEffect, useMemo, useState } from 'react'
import { CAPTURES, CASE_ID, EXCERPTS, STUDIO } from './caseData'
import { ALL_EVIDENCE, LEVELS, MAIN_LEVELS, POINTS, rankFor, shuffled } from './levels'
import type { Answer, Level, Question, Tool } from './levels'
import { BoardWorkspace, DocumentsWorkspace, PacketWorkspace, PythonWorkspace } from './Workspaces'
import { useForensicsRunner } from './useForensicsRunner'
import './forensics.css'

const STORAGE_KEY = 'csa-forensik:ir-2611:v1'

interface Progress {
  started: boolean
  /** level id → base points awarded when the level was cleared */
  cleared: Record<string, number>
  /** `${level}:${question}` → true */
  correct: Record<string, true>
  hints: Record<string, number>
  codes: Record<string, string>
}
const EMPTY: Progress = { started: false, cleared: {}, correct: {}, hints: {}, codes: {} }

function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch { return EMPTY }
}

const TOOL_LABELS: Record<Tool, string> = { paket: 'Paketvisare', python: 'Python', dokument: 'Dokument', bevis: 'Bevistavla' }

function isUnlocked(level: Level, progress: Progress) {
  if (level.bonus) return Boolean(level.unlockAfter && progress.cleared[level.unlockAfter] !== undefined)
  const index = MAIN_LEVELS.findIndex(l => l.id === level.id)
  return index === 0 || progress.cleared[MAIN_LEVELS[index - 1].id] !== undefined
}

function levelPoints(level: Level, progress: Progress) {
  const bonus = level.questions.filter(q => q.bonus && progress.correct[`${level.id}:${q.id}`]).length * POINTS.bonus
  return (progress.cleared[level.id] ?? 0) + bonus
}

export function ForensicsLab({ onBack }: { onBack: () => void }) {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [levelId, setLevelId] = useState(() => {
    const p = loadProgress()
    return MAIN_LEVELS.find(level => p.cleared[level.id] === undefined && isUnlocked(level, p))?.id ?? 'L0'
  })
  const [chosenTool, setTool] = useState<Tool>('paket')
  const [celebrate, setCelebrate] = useState<{ level: Level; points: number } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const runner = useForensicsRunner()

  const level = LEVELS.find(l => l.id === levelId) ?? LEVELS[0]
  const tool = level.tools.includes(chosenTool) ? chosenTool : level.tools[0]
  const total = LEVELS.reduce((sum, l) => sum + levelPoints(l, progress), 0)
  const unlockedCards = ALL_EVIDENCE.filter(card => LEVELS.some(l => progress.cleared[l.id] !== undefined && l.evidence?.includes(card)))
  const code = progress.codes[level.id] ?? level.starterCode ?? ''
  const finished = progress.cleared.L7 !== undefined

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)) } catch { /* storage unavailable */ } }, [progress])
  useEffect(() => { setTool(level.tools[0]); runner.clear() }, [level.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const packets = useMemo(() => (level.dataset === 'kvall' ? CAPTURES.kvall.packets : level.dataset ? EXCERPTS[level.dataset] : []), [level.dataset])
  const datasetLabel = level.dataset === 'intro' ? 'Utdrag: 6 paket' : level.dataset === 'byggserver' ? 'Utdrag: all trafik till och från BUILD-01 (10.0.0.5)' : CAPTURES.kvall.label

  function markCorrect(question: Question) {
    setProgress(previous => {
      const correct = { ...previous.correct, [`${level.id}:${question.id}`]: true as const }
      const requiredDone = level.questions.filter(q => !q.bonus).every(q => correct[`${level.id}:${q.id}`])
      if (!requiredDone || previous.cleared[level.id] !== undefined) return { ...previous, correct }
      const base = Math.max(POINTS.minimum, POINTS.level - POINTS.hint * (previous.hints[level.id] ?? 0))
      setCelebrate({ level, points: base })
      return { ...previous, correct, cleared: { ...previous.cleared, [level.id]: base } }
    })
  }

  function goTo(id: string) {
    setCelebrate(null)
    setLevelId(id)
    window.scrollTo({ top: 0 })
  }

  const nextLevel = (from: Level): Level | undefined => {
    const main = from.bonus ? MAIN_LEVELS.find(l => progress.cleared[l.id] === undefined) : MAIN_LEVELS[MAIN_LEVELS.findIndex(l => l.id === from.id) + 1]
    return main ?? LEVELS.find(l => l.bonus && l.id !== from.id && progress.cleared[l.id] === undefined && isUnlocked(l, progress))
  }

  if (!progress.started) return <div className="ir-lab"><StartScreen onStart={() => setProgress(p => ({ ...p, started: true }))} onBack={onBack} /></div>

  return <div className="ir-lab">
    <header className="ir-header">
      <a href={import.meta.env.BASE_URL} onClick={e => { e.preventDefault(); onBack() }}>← Kursen</a>
      <div className="ir-brand"><span className="ir-brand__mark">IR</span><div><strong>Incidentteamet</strong><span>{STUDIO} · ärende {CASE_ID}</span></div></div>
      <div className="ir-score"><span>{rankFor(total)}</span><strong>{total} p</strong></div>
    </header>

    <div className="ir-layout">
      <nav className="ir-rail" aria-label="Nivåer">
        <span className="ir-overline">Utredningen</span>
        <ol>{MAIN_LEVELS.map(l => <LevelLink key={l.id} level={l} active={l.id === level.id} progress={progress} onSelect={goTo} />)}</ol>
        <span className="ir-overline">Extrauppdrag</span>
        <ol>{LEVELS.filter(l => l.bonus).map(l => <LevelLink key={l.id} level={l} active={l.id === level.id} progress={progress} onSelect={goTo} />)}</ol>
        <div className="ir-register">
          <span className="ir-overline">Bevisregister · {unlockedCards.length}</span>
          {unlockedCards.length ? <ul>{unlockedCards.map(card => <li key={card.id}><code>{card.id}</code> {card.text}</li>)}</ul> : <p className="ir-muted">Bevis du hittar hamnar här.</p>}
        </div>
        {confirmReset
          ? <div className="ir-reset"><p>All poäng och kod raderas.</p><button className="ir-btn ir-btn--danger" onClick={() => { setProgress({ ...EMPTY, started: true }); setConfirmReset(false); goTo('L0') }}>Ja, börja om</button><button className="ir-btn" onClick={() => setConfirmReset(false)}>Avbryt</button></div>
          : <button className="ir-link ir-reset-link" onClick={() => setConfirmReset(true)}>Börja om från början</button>}
      </nav>

      <section className="ir-brief" key={level.id}>
        <span className="ir-overline">{level.bonus ? `Extrauppdrag ${level.label}` : `Nivå ${level.label} av ${MAIN_LEVELS.length - 1}`} · {level.concept} · ca {level.minutes} min</span>
        <h1>{level.title}</h1>
        <div className="ir-message">
          <span className="ir-avatar">SE</span>
          <div><strong>Sara Ek, incidentledare</strong>{level.briefing.map((p, i) => <p key={i}>{p}</p>)}</div>
        </div>
        <details className="ir-learn" open={progress.cleared[level.id] === undefined}>
          <summary>Lär dig: {level.learn.title}</summary>
          <p>{level.learn.text}</p>
        </details>
        <div className="ir-questions">
          {level.questions.filter(q => q.type !== 'board').map(q => <QuestionCard key={q.id} question={q} done={Boolean(progress.correct[`${level.id}:${q.id}`])} onCorrect={() => markCorrect(q)} />)}
          {level.questions.some(q => q.type === 'board') && <p className="ir-muted">Bygg upp ditt fall på bevistavlan till höger.</p>}
        </div>
        <Hints level={level} used={progress.hints[level.id] ?? 0} cleared={progress.cleared[level.id] !== undefined} onUse={() => setProgress(p => ({ ...p, hints: { ...p.hints, [level.id]: (p.hints[level.id] ?? 0) + 1 } }))} />
        {progress.cleared[level.id] !== undefined && nextLevel(level) && <button className="ir-btn ir-btn--primary ir-next" onClick={() => goTo(nextLevel(level)!.id)}>Vidare till {nextLevel(level)!.title} →</button>}
      </section>

      <section className="ir-work" aria-label="Arbetsyta">
        {level.tools.length > 1 && <div className="ir-tabs" role="tablist">{level.tools.map(t => <button key={t} role="tab" aria-selected={tool === t} className={tool === t ? 'is-active' : ''} onClick={() => setTool(t)}>{TOOL_LABELS[t]}</button>)}</div>}
        <div className="ir-work__body">
          {tool === 'paket' && <PacketWorkspace key={level.id} packets={packets} label={datasetLabel} suggestion={level.filterSuggestion} />}
          {tool === 'python' && <PythonWorkspace
            key={level.id}
            code={code}
            onChange={value => setProgress(p => ({ ...p, codes: { ...p.codes, [level.id]: value } }))}
            onRun={() => runner.run(code)}
            onReset={() => { setProgress(p => { const codes = { ...p.codes }; delete codes[level.id]; return { ...p, codes } }); runner.clear() }}
            onRestart={runner.restart}
            phase={runner.phase} events={runner.events} error={runner.error} errorLine={runner.errorLine} />}
          {tool === 'dokument' && <DocumentsWorkspace />}
          {tool === 'bevis' && <BoardWorkspace cards={unlockedCards} solved={finished} onSolved={() => markCorrect(level.questions[0])} />}
        </div>
      </section>
    </div>

    {celebrate && <Celebration level={celebrate.level} points={celebrate.points} total={total} next={nextLevel(celebrate.level)} onNext={id => goTo(id)} onClose={() => setCelebrate(null)} />}
  </div>
}

function LevelLink({ level, active, progress, onSelect }: { level: Level; active: boolean; progress: Progress; onSelect: (id: string) => void }) {
  const unlocked = isUnlocked(level, progress)
  const cleared = progress.cleared[level.id] !== undefined
  return <li>
    <button className={`ir-level${active ? ' is-active' : ''}${cleared ? ' is-cleared' : ''}`} disabled={!unlocked} onClick={() => onSelect(level.id)} title={unlocked ? level.title : 'Låst'}>
      <span className="ir-level__badge">{cleared ? '✓' : unlocked ? level.label : '🔒'}</span>
      <span className="ir-level__text"><strong>{level.title}</strong><small>{level.concept}</small></span>
      {cleared && <span className="ir-level__points">{levelPoints(level, progress)}</span>}
    </button>
  </li>
}

function QuestionCard({ question, done, onCorrect }: { question: Question; done: boolean; onCorrect: () => void }) {
  const initial: Answer = question.type === 'multi' ? [] : question.type === 'order' ? shuffled(question.items ?? []) : ''
  const [answer, setAnswer] = useState<Answer>(initial)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [tries, setTries] = useState(0)

  function check() {
    if ((Array.isArray(answer) ? answer.length === 0 : !answer.trim())) { setMessage({ ok: false, text: 'Skriv eller välj ett svar först.' }); return }
    if (question.check(answer)) {
      setMessage({ ok: true, text: question.success ?? 'Rätt!' })
      onCorrect()
    } else {
      setTries(t => t + 1)
      setMessage({ ok: false, text: question.feedback?.(answer) ?? (question.type === 'order' ? 'Inte riktigt. Tänk på vad som måste hända först, innan datorn ens vet vart den ska ansluta.' : 'Inte rätt än. Undersök vidare, eller ta en ledtråd.') })
    }
  }

  const move = (index: number, delta: number) => setAnswer(a => {
    const list = [...(a as string[])]
    const target = index + delta
    if (target < 0 || target >= list.length) return list
    ;[list[index], list[target]] = [list[target], list[index]]
    return list
  })

  return <div className={`ir-question${done ? ' is-done' : ''}${question.bonus ? ' is-bonus' : ''}`}>
    <div className="ir-question__head">
      <span className="ir-tag">{question.bonus ? `Bonus +${POINTS.bonus}` : 'Uppdrag'}</span>
      {done && <span className="ir-tag ir-tag--ok">✓ Löst</span>}
      {!done && tries > 0 && <span className="ir-muted">{tries} försök</span>}
    </div>
    <p className="ir-question__prompt">{question.prompt}</p>
    {!done && <form onSubmit={e => { e.preventDefault(); check() }}>
      {question.type === 'text' && <input value={answer as string} onChange={e => setAnswer(e.target.value)} placeholder={question.placeholder} spellCheck={false} />}
      {question.type === 'choice' && <div className="ir-options">{question.options!.map(o => <label key={o} className={`ir-option${answer === o ? ' is-on' : ''}`}><input type="radio" checked={answer === o} onChange={() => setAnswer(o)} /><span>{o}</span></label>)}</div>}
      {question.type === 'multi' && <div className="ir-chips">{question.options!.map(o => { const on = (answer as string[]).includes(o); return <label key={o} className={`ir-chip${on ? ' is-on' : ''}`}><input type="checkbox" checked={on} onChange={() => setAnswer(a => on ? (a as string[]).filter(x => x !== o) : [...(a as string[]), o])} />{o}</label> })}</div>}
      {question.type === 'order' && <ol className="ir-order">{(answer as string[]).map((item, i, list) => <li key={item}><span className="ir-order__n">{i + 1}</span><span className="ir-order__text">{item}</span><button type="button" aria-label="Flytta upp" disabled={i === 0} onClick={() => move(i, -1)}>↑</button><button type="button" aria-label="Flytta ner" disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button></li>)}</ol>}
      <button type="submit" className="ir-btn ir-btn--primary">Kontrollera</button>
    </form>}
    {done && question.type === 'order' && <ol className="ir-order ir-order--done">{question.items!.map((item, i) => <li key={item}><span className="ir-order__n">{i + 1}</span><span className="ir-order__text">{item}</span></li>)}</ol>}
    {message && (!done || message.ok) && <p className={message.ok ? 'ir-success' : 'ir-error'} role="status">{message.text}</p>}
  </div>
}

function Hints({ level, used, cleared, onUse }: { level: Level; used: number; cleared: boolean; onUse: () => void }) {
  return <div className="ir-hints">
    {level.hints.slice(0, used).map((hint, i) => <p key={i} className="ir-hint"><span>Ledtråd {i + 1}</span>{hint}</p>)}
    {used < level.hints.length && <button className="ir-link" onClick={onUse}>{used ? 'Nästa ledtråd' : 'Behöver du en ledtråd?'}{!cleared && ` (−${POINTS.hint} p)`}</button>}
  </div>
}

function Celebration({ level, points, total, next, onNext, onClose }: { level: Level; points: number; total: number; next?: Level; onNext: (id: string) => void; onClose: () => void }) {
  const finale = level.id === 'L7'
  const unlocked = LEVELS.filter(l => l.bonus && l.unlockAfter === level.id)
  return <div className="ir-modal" role="dialog" aria-modal="true" aria-label={finale ? 'Fallet löst' : 'Nivå klarad'}>
    <div className={`ir-modal__card${finale ? ' is-finale' : ''}`}>
      <span className="ir-overline">{finale ? `Ärende ${CASE_ID}` : level.bonus ? 'Extrauppdrag' : `Nivå ${level.label}`}</span>
      <h2>{finale ? 'Fallet är löst' : 'Nivå klarad'}</h2>
      <p className="ir-modal__points">+{points} poäng <span>· totalt {total} p · {rankFor(total)}</span></p>
      {level.evidence && <div className="ir-modal__evidence"><span>Nytt i bevisregistret</span>{level.evidence.map(card => <p key={card.id}><code>{card.id}</code> {card.text}</p>)}</div>}
      {finale && <div className="ir-modal__debrief">
        <p>Din rapport pekar ut <strong>LAPTOP-14</strong>, som hämtade konceptmaterial från byggservern 19:20, slog upp fildrop 19:41 och laddade upp 0,87 MB mellan 19:42 och 19:47. Läckan publicerades 21:05.</p>
        <p>Det du inte kan säga är <em>vem</em> som satt vid datorn eller exakt <em>vad</em> som fanns i den krypterade trafiken. Nästa steg är att undersöka själva datorn och tala med personerna som hade tillgång till den. Det är där en riktig utredning skulle fortsätta.</p>
      </div>}
      {unlocked.length > 0 && <p className="ir-modal__unlock">Upplåst: {unlocked.map(l => `${l.label} ${l.title}`).join(', ')}</p>}
      {!finale && level.questions.some(q => q.bonus) && <p className="ir-muted">Bonusfrågorna på nivån ger extrapoäng, och du kan svara på dem när som helst.</p>}
      <div className="ir-modal__actions">
        {next && <button className="ir-btn ir-btn--primary ir-btn--large" onClick={() => onNext(next.id)}>{next.bonus ? 'Extrauppdrag' : 'Nästa'}: {next.title} →</button>}
        <button className="ir-btn" onClick={onClose}>{next ? 'Stanna kvar' : 'Stäng'}</button>
      </div>
    </div>
  </div>
}

function StartScreen({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  return <div className="ir-start">
    <a href={import.meta.env.BASE_URL} onClick={e => { e.preventDefault(); onBack() }}>← Kursen</a>
    <div className="ir-start__card">
      <span className="ir-overline">Ärende {CASE_ID} · Inkom 17 november 08:12</span>
      <h1>Läckan av Projekt Aurora</h1>
      <p className="ir-start__lead">Spelstudion {STUDIO} har arbetat i tre år på ett hemligt spel. I går kväll publicerades konceptbilder och story-dokument från spelet på ett forum. Någon har läckt dem.</p>
      <p>Du ingår i incidentteamet som ska ta reda på hur materialet lämnade studion. Allt du har att gå på är fyra timmars inspelad nätverkstrafik, några loggar och de verktyg en riktig analytiker använder.</p>
      <ul className="ir-start__facts">
        <li><strong>8 nivåer</strong> som bygger på varandra, plus extrauppdrag</li>
        <li><strong>100 poäng</strong> per nivå. Ledtrådar kostar 25, bonusfrågor ger 50</li>
        <li><strong>Python</strong> används från nivå 3. Inga förkunskaper krävs</li>
      </ul>
      <button className="ir-btn ir-btn--primary ir-btn--large" onClick={onStart}>Öppna ärendet →</button>
      <p className="ir-muted">Allt material är påhittat. Studion, personerna och adresserna finns inte på riktigt.</p>
    </div>
  </div>
}
