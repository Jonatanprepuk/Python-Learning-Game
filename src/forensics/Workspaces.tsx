import { useMemo, useState } from 'react'
import { CodeEditor } from '../editor/CodeEditor'
import { ASSETS, INCIDENT_TIMELINE, SCHEDULE, STATIC_HOSTS, isInternal } from './caseData'
import type { Packet } from './caseData'
import { compileDisplayFilter } from './displayFilter'
import { TOOL_REFERENCE } from './python'
import { CONCLUSIONS, DEVICES, judgeBoard } from './levels'
import type { BoardAnswer, EvidenceCard } from './levels'
import type { OutputEvent } from './useForensicsRunner'

const PAGE = 100

// ---------------------------------------------------------------------------
// Packet viewer
// ---------------------------------------------------------------------------

export function PacketWorkspace({ packets, label, suggestion }: { packets: Packet[]; label: string; suggestion?: string }) {
  const [draft, setDraft] = useState('')
  const [filter, setFilter] = useState('')
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Packet | null>(null)
  const [page, setPage] = useState(0)
  const rows = useMemo(() => {
    try { return packets.filter(compileDisplayFilter(filter)) } catch { return packets }
  }, [packets, filter])
  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  const current = Math.min(page, pages - 1)

  function apply(value = draft) {
    try { compileDisplayFilter(value); setFilter(value); setDraft(value); setError(''); setPage(0); setSelected(null) }
    catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }

  return <div className="ir-packets">
    <form className="ir-filter" onSubmit={e => { e.preventDefault(); apply() }}>
      <span className="ir-filter__label">Filter</span>
      <input value={draft} onChange={e => setDraft(e.target.value)} placeholder={suggestion ? `t.ex. ${suggestion}` : 'Skriv ett filter, t.ex. dns'} spellCheck={false} aria-label="Visningsfilter" />
      <button type="submit" className="ir-btn ir-btn--primary">Filtrera</button>
      {filter && <button type="button" className="ir-btn" onClick={() => apply('')}>Rensa</button>}
    </form>
    {error && <p className="ir-error" role="alert">{error}</p>}
    <div className="ir-packets__meta">
      <span>{label}</span>
      <span><strong>{rows.length}</strong> av {packets.length} paket{filter && <> · filter: <code>{filter}</code></>}</span>
    </div>
    <div className="ir-table-wrap">
      <table className="ir-table">
        <thead><tr><th>Nr</th><th>Tid</th><th>Från</th><th>Till</th><th>Protokoll</th><th>Storlek</th><th>Info</th></tr></thead>
        <tbody>
          {rows.slice(current * PAGE, (current + 1) * PAGE).map(p => (
            <tr key={p.nr} className={`ir-proto-${p.protokoll.toLowerCase()}${selected?.nr === p.nr ? ' is-selected' : ''}`} onClick={() => setSelected(p)}>
              <td>{p.nr}</td><td>{p.tid}</td><td>{p.från}</td><td>{p.till}</td><td>{p.protokoll}</td><td>{p.storlek}</td><td className="ir-info">{p.info}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="ir-empty">Inga paket matchar filtret. Kontrollera stavningen eller prova ett enklare villkor.</div>}
    </div>
    {pages > 1 && <div className="ir-pager">
      <button className="ir-btn" disabled={!current} onClick={() => setPage(current - 1)}>← Föregående</button>
      <span>Sida {current + 1} av {pages}</span>
      <button className="ir-btn" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Nästa →</button>
    </div>}
    {selected ? <PacketDetails packet={selected} onFollow={() => apply(`tcp.stream == ${selected.ström}`)} /> : <div className="ir-details ir-details--empty">Klicka på ett paket för att se vad det innehåller.</div>}
    <details className="ir-filter-help">
      <summary>Hur skriver man filter?</summary>
      <ul>
        <li><code>dns</code>, <code>tls</code>, <code>http</code>, <code>smb</code>, <code>tcp</code> visar bara det protokollet.</li>
        <li><code>ip.addr == 10.0.0.5</code> visar paket till <em>eller</em> från adressen. <code>ip.src</code> är bara från, <code>ip.dst</code> bara till.</li>
        <li><code>tcp.stream == 12</code> visar en enda anslutning. <code>tcp.len &gt; 0</code> visar paket som innehåller data.</li>
        <li><code>frame.time &gt;= 19:40</code> visar paket efter en viss tid. <code>dns.qry.name == nyheter.example</code> söker på ett namn.</li>
        <li>Kombinera med <code>&amp;&amp;</code> (och) eller <code>||</code> (eller): <code>dns &amp;&amp; ip.addr == 10.0.0.12</code></li>
      </ul>
    </details>
  </div>
}

function PacketDetails({ packet: p, onFollow }: { packet: Packet; onFollow: () => void }) {
  const direction = isInternal(p.från) && !isInternal(p.till) ? 'Från studion ut på internet.' : !isInternal(p.från) && isInternal(p.till) ? 'Från internet in till studion.' : 'Inne i studions nätverk.'
  return <section className="ir-details" aria-label="Paketdetaljer">
    <header><strong>Paket nr {p.nr}</strong><span>{p.tid}</span>{p.protokoll !== 'DNS' && <button className="ir-link" onClick={onFollow}>Följ anslutningen (tcp.stream == {p.ström}) →</button>}</header>
    <dl>
      <dt>Från</dt><dd><code>{p.från}</code> port {p.från_port}</dd>
      <dt>Till</dt><dd><code>{p.till}</code> port {p.till_port}</dd>
      <dt>Riktning</dt><dd>{direction}</dd>
      <dt>Protokoll</dt><dd>{p.protokoll}{p.protokoll === 'DNS' ? ', namnuppslag' : p.protokoll === 'TLS' ? ', krypterad trafik' : p.protokoll === 'SMB' ? ', fildelning i lokala nätverk' : p.protokoll === 'HTTP' ? ', okrypterad webbtrafik' : ''}</dd>
      {p.flaggor && <><dt>TCP-flaggor</dt><dd>{p.flaggor}</dd></>}
      <dt>Storlek</dt><dd>{p.storlek} byte data{p.storlek === 0 ? ' (bara kontrollinformation, ingen data)' : ''}</dd>
      {p.namn && <><dt>{p.protokoll === 'DNS' ? 'Namn' : 'Servernamn'}</dt><dd><code>{p.namn}</code></dd></>}
      {p.svar && <><dt>DNS-svar</dt><dd><code>{p.svar}</code></dd></>}
      <dt>Info</dt><dd>{p.info}</dd>
    </dl>
    {p.data && <div className="ir-plaintext"><span>Innehåll (klartext, okrypterat)</span><code>{p.data}</code></div>}
    {p.protokoll === 'TLS' && p.info.startsWith('Application') && <p className="ir-note">Innehållet är krypterat. Vi ser att data skickas, och hur mycket, men inte vad.</p>}
  </section>
}

// ---------------------------------------------------------------------------
// Python
// ---------------------------------------------------------------------------

interface PythonProps {
  code: string; onChange: (code: string) => void; onRun: () => void; onReset: () => void; onRestart: () => void
  phase: 'loading' | 'ready' | 'running' | 'error'; events: OutputEvent[]; error: string | null; errorLine: number | null
}

export function PythonWorkspace({ code, onChange, onRun, onReset, onRestart, phase, events, error, errorLine }: PythonProps) {
  return <div className="ir-python">
    <div className="ir-python__bar">
      <button className="ir-btn ir-btn--primary" onClick={onRun} disabled={phase !== 'ready'}>{phase === 'loading' ? 'Python laddas…' : phase === 'running' ? 'Kör…' : '▶ Kör'}</button>
      <button className="ir-btn" onClick={onReset} disabled={phase === 'running'}>Återställ koden</button>
      {phase === 'error' && <button className="ir-btn" onClick={onRestart}>Starta om Python</button>}
      <span className="ir-python__hint">Ctrl/⌘ + Enter kör koden</span>
    </div>
    <div className="ir-editor" onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); onRun() } }}>
      <CodeEditor value={code} onChange={onChange} highlightedLine={errorLine} readOnly={phase === 'running'} />
    </div>
    <div className="ir-output" aria-live="polite">
      <span className="ir-output__title">Resultat</span>
      {!events.length && !error && <p className="ir-muted">{phase === 'running' ? 'Kör koden…' : 'Klicka på Kör för att se resultatet här.'}</p>}
      {events.map((event, i) => <OutputBlock key={i} event={event} />)}
      {error && <div className="ir-error">{errorLine ? `Rad ${errorLine}: ` : ''}{error}</div>}
    </div>
    <details className="ir-reference">
      <summary>Verktygslista</summary>
      <dl>{TOOL_REFERENCE.map(tool => <div key={tool.name}><dt><code>{tool.name}</code></dt><dd>{tool.text}</dd></div>)}</dl>
    </details>
  </div>
}

function OutputBlock({ event }: { event: OutputEvent }) {
  if (event.kind === 'text') return <pre className="ir-console">{event.text}</pre>
  if (event.kind === 'dhcp') return <div className="ir-out-table">
    <span>DHCP-loggen för {event.ip}: {event.rows.length} rader</span>
    <table className="ir-table"><thead><tr><th>Tid</th><th>Händelse</th><th>IP-adress</th><th>Dator</th></tr></thead>
      <tbody>{event.rows.map((r, i) => <tr key={i}><td>{r.tid}</td><td>{r.händelse}</td><td>{r.ip}</td><td>{r.dator}</td></tr>)}</tbody></table>
    {!event.rows.length && <p className="ir-muted">Inga rader. Är adressen rätt skriven?</p>}
  </div>
  return <div className="ir-out-table">
    <span>visa(): {event.total} paket{event.total > event.packets.length ? ` (visar de första ${event.packets.length})` : ''}</span>
    <div className="ir-table-wrap ir-table-wrap--short">
      <table className="ir-table"><thead><tr><th>Nr</th><th>Tid</th><th>Från</th><th>Till</th><th>Protokoll</th><th>Storlek</th><th>Info</th></tr></thead>
        <tbody>{event.packets.map(p => <tr key={p.nr} className={`ir-proto-${p.protokoll.toLowerCase()}`}><td>{p.nr}</td><td>{p.tid}</td><td>{p.från}</td><td>{p.till}</td><td>{p.protokoll}</td><td>{p.storlek}</td><td className="ir-info">{p.info}</td></tr>)}</tbody></table>
    </div>
  </div>
}

// ---------------------------------------------------------------------------
// Case documents
// ---------------------------------------------------------------------------

export function DocumentsWorkspace() {
  return <div className="ir-docs">
    <section><h3>Incidentens förlopp, 16 november</h3>
      <table className="ir-table"><tbody>{INCIDENT_TIMELINE.map(row => <tr key={row.tid}><td className="ir-nowrap">{row.tid}</td><td>{row.vad}</td></tr>)}</tbody></table></section>
    <section><h3>Nätverkskarta: fasta adresser</h3>
      <table className="ir-table"><thead><tr><th>IP-adress</th><th>Dator</th><th>Roll</th></tr></thead><tbody>{STATIC_HOSTS.map(h => <tr key={h.ip}><td><code>{h.ip}</code></td><td>{h.dator}</td><td>{h.roll}</td></tr>)}</tbody></table>
      <p className="ir-note">Bärbara datorer får en ledig adress automatiskt (DHCP) när de ansluter. Vilken bärbar dator som hade en viss adress står därför inte här. Det står i DHCP-loggen. Externa adresser är okända tills du har sett dem i ett DNS-svar.</p></section>
    <section><h3>Schema för kvällen</h3>
      <table className="ir-table"><tbody>{SCHEDULE.map(row => <tr key={row.vad}><td className="ir-nowrap">{row.tid}</td><td>{row.vad}</td></tr>)}</tbody></table></section>
    <section><h3>Inventarielista</h3>
      <table className="ir-table"><thead><tr><th>Dator</th><th>Tilldelad</th><th>Avdelning</th></tr></thead><tbody>{ASSETS.map(a => <tr key={a.dator}><td>{a.dator}</td><td>{a.tilldelad}</td><td>{a.avdelning}</td></tr>)}</tbody></table>
      <p className="ir-note">Inventarielistan visar vem som ansvarar för en dator, inte vem som använde den vid ett visst tillfälle.</p></section>
  </div>
}

// ---------------------------------------------------------------------------
// Final case board
// ---------------------------------------------------------------------------

export function BoardWorkspace({ cards, solved, onSolved }: { cards: EvidenceCard[]; solved: boolean; onSolved: () => void }) {
  const [answer, setAnswer] = useState<BoardAnswer>({ device: '', cards: [], conclusion: '' })
  const [verdict, setVerdict] = useState<{ ok: boolean; message: string } | null>(null)
  const toggle = (id: string) => setAnswer(a => ({ ...a, cards: a.cards.includes(id) ? a.cards.filter(c => c !== id) : [...a.cards, id] }))
  function submit() {
    const result = judgeBoard(answer, cards)
    setVerdict(result)
    if (result.ok) onSolved()
  }
  return <div className="ir-board">
    <section><h3>1. Vilken dator pekar du ut?</h3>
      <div className="ir-chips">{DEVICES.map(d => <label key={d} className={`ir-chip${answer.device === d ? ' is-on' : ''}`}><input type="radio" name="device" checked={answer.device === d} onChange={() => setAnswer(a => ({ ...a, device: d }))} />{d}</label>)}</div></section>
    <section><h3>2. Vilka bevis stödjer det?</h3>
      <p className="ir-muted">Välj bara kort som stärker anklagelsen. Kort som har en annan förklaring försvagar rapporten.</p>
      <div className="ir-cards">{cards.map(card => <label key={card.id} className={`ir-card${answer.cards.includes(card.id) ? ' is-on' : ''}`}><input type="checkbox" checked={answer.cards.includes(card.id)} onChange={() => toggle(card.id)} /><span className="ir-card__id">{card.id}</span><span>{card.text}</span></label>)}</div></section>
    <section><h3>3. Vilken slutsats räcker bevisen till?</h3>
      <div className="ir-options">{CONCLUSIONS.map(c => <label key={c} className={`ir-option${answer.conclusion === c ? ' is-on' : ''}`}><input type="radio" name="conclusion" checked={answer.conclusion === c} onChange={() => setAnswer(a => ({ ...a, conclusion: c }))} /><span>{c}</span></label>)}</div></section>
    <div className="ir-board__submit">
      <button className="ir-btn ir-btn--primary ir-btn--large" onClick={submit}>Lägg fram fallet</button>
      {verdict && <p className={verdict.ok ? 'ir-success' : 'ir-error'} role="status">{verdict.message}</p>}
      {solved && !verdict && <p className="ir-success">Fallet är redan löst. Du kan pröva andra kombinationer om du vill.</p>}
    </div>
  </div>
}
