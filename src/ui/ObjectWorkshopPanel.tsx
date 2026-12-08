import type { LevelDefinition, SnapshotValue, TestOutcome, TraceStep } from '../types'
import { WorkshopScene, type Actor } from '../game/WorkshopScene'
import { classAttributes, className, pyRepr } from './pyValue'
import { TestsPanel } from './TestsPanel'
import './workshop.css'

interface Props {
  level: LevelDefinition
  variables: Record<string, SnapshotValue> | null
  results: TestOutcome[] | null
  output?: string
  returned?: TraceStep['returnInfo'] | null
}

// Keep the same lane, goal or bag even when objects are created in a different order.
const roles: Record<number, string[]> = {
  102:['bot'], 103:['book'], 104:['home','away'], 105:['player'], 106:['gig'], 107:['gig'],
  108:['vega','mio'], 109:['book'], 110:['red','blue'], 112:['sol','mio'],
  113:['sky'], 114:['team[0]','team[1]','team[2]'], 115:['team[0]','team[1]','team[2]'], 116:['vault'], 117:['tank','medic']
}

export function ObjectWorkshopPanel({ level, variables, results, output = '', returned: lastReturn }: Props) {
  // A class body that uses super() "returns" its internal __class__ cell. Learners should not see that.
  const returned = typeof lastReturn?.value === 'string' && lastReturn.value.startsWith('<cell at ') ? null : lastReturn
  const objects = Object.entries(variables ?? {}).flatMap<readonly [string, SnapshotValue]>(([key, value]) =>
    Array.isArray(value) ? value.map((v, i) => [`${key}[${i}]`, v] as const) : [[key, value] as const]
  ).filter(([, value]) => className(value))
  const demo = level.id === 101 && !objects.length
  if (demo) results?.slice(1).forEach((result, i) => {
    if (result.ok) objects.push([`Test ${i + 1}`, { __class__: 'Robot', name: result.value ?? null }])
  })
  // __class__ lets a scene draw subclasses differently, e.g. Lifter vs Robot.
  const actors = new Map(objects.map(([key,v]) => [key, {...Object.fromEntries(classAttributes(v)), __class__: className(v)} as Actor]))
  const cast = roles[level.id]?.map(key => actors.get(key)) ??
    [...actors].filter(([key]) => level.id !== 111 || key.startsWith('fleet[')).map(([,a]) => a)
  return <div className="object-workshop">
    <WorkshopScene id={level.id} actors={cast} output={output} returned={returned}/>
    <div className="lab-caption" aria-live="polite">
      {demo ? 'Verkstaden provar din klass med Atlas och Nova.' :
        returned ? `${returned.name}() → ${pyRepr(returned.value)}` :
        objects.length ? 'Objektens attribut visas nedan.' : 'Kör koden för att se vad som händer här.'}
    </div>
    <div className="object-workshop__grid">
      {objects.map(([name, value]) => <div className="object-card" key={name}>
        <div className="object-card__header"><span className="object-card__name">{name}</span><span className="type-chip">{className(value)}</span></div>
        {classAttributes(value).map(([attr, v]) => <div className="object-card__row" key={attr}>
          <span className="object-card__attr">{attr}</span>
          <span className="object-card__value" key={pyRepr(v)}>{pyRepr(v)}</span>
        </div>)}
      </div>)}
    </div>
    <TestsPanel automatic tests={level.tests ?? []} testResults={results} />
  </div>
}
