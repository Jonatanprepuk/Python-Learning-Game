import type { LevelDefinition, SnapshotValue, TestOutcome } from '../types'
import { Robot } from '../game/Robot'
import { classAttributes, className, pyRepr } from './pyValue'
import { TestsPanel } from './TestsPanel'
import './workshop.css'

interface Props {
  level: LevelDefinition
  variables: Record<string, SnapshotValue> | null
  results: TestOutcome[] | null
}

function Illustration({ kind, attrs }: { kind: string, attrs: Record<string, SnapshotValue> }) {
  const { position, energy, score, capacity, sold, title, items } = attrs
  if (kind === 'Robot') {
    const racing = typeof position === 'number'
    const progress = racing ? Math.min(4, Math.max(0, position)) * 25 : 50
    return <>
      <div className={racing ? 'lab-track racing' : 'lab-track'} aria-hidden="true">
        <div style={{ left: `${progress}%` }}><Robot x={0} y={0} direction="right" cellSize={48} bump={false} /></div>
      </div>
      {typeof energy === 'number' && <meter aria-label="Energi" min={0} max={racing ? 4 : 10} value={energy} />}
    </>
  }
  if (kind === 'Team' || kind === 'Player') return <div className="lab-score">{String(attrs.name ?? 'Poäng')}<strong>{String(score ?? '–')}</strong></div>
  if (kind === 'Concert' && typeof capacity === 'number') return <>
    <div className="lab-stage">SCEN</div>
    <div className="lab-seats" aria-hidden="true">
      {Array.from({ length: Math.min(100, capacity) }, (_, i) => <i key={i} className={i < Number(sold) ? 'taken' : ''} />)}
    </div>
    <small>Gul = bokad · Grå = ledig{capacity > 100 && ' · Visar första 100'}</small>
  </>
  if (kind === 'Book') return <div className="lab-book">{String(title ?? 'Utan titel')}</div>
  if (kind === 'Bag' && Array.isArray(items)) return <div className="lab-bag">{items.length ? items.map((item,i) => <span key={i}>{String(item)}</span>) : 'Tom väska'}</div>
  return null
}

export function ObjectWorkshopPanel({ level, variables, results }: Props) {
  const objects = Object.entries(variables ?? {}).flatMap<readonly [string, SnapshotValue]>(([key, value]) =>
    Array.isArray(value) ? value.map((v, i) => [`${key}[${i}]`, v] as const) : [[key, value] as const]
  ).filter(([, value]) => className(value))
  // The first exercise has no learner-created instances. Show the names read by the tests.
  const demo = level.id === 101 && !objects.length
  if (demo) results?.slice(1).forEach((result, i) => {
    if (result.ok) objects.push([`Test ${i + 1}`, { __class__: 'Robot', name: result.value ?? null }])
  })
  return <div className="object-workshop">
    <div className="object-workshop__title">{demo ? 'Verkstadens testrobotar' : 'Dina objekt'}</div>
    {!objects.length && <p className="object-workshop__empty">{demo
      ? 'När du kör koden provar vi din klass med namnen Atlas och Nova.'
      : 'Kör koden för att följa objekten här. Med stegning kan du se vad varje anrop ändrar.'}</p>}
    <div className="object-workshop__grid">
      {objects.map(([name, value]) => {
        const kind = className(value)!
        const attrs = classAttributes(value)
        return <div className="object-card" key={name}>
          <div className="object-card__header"><span className="object-card__name">{name}</span><span className="type-chip">{kind}</span></div>
          <Illustration kind={kind} attrs={Object.fromEntries(attrs)} />
          {attrs.map(([attr, v]) => <div className="object-card__row" key={attr}>
            <span className="object-card__attr">{attr}</span><span className="object-card__value">{pyRepr(v)}</span>
          </div>)}
        </div>
      })}
    </div>
    <TestsPanel automatic tests={level.tests ?? []} testResults={results} />
  </div>
}
