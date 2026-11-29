import { useCallback, useEffect, useRef, useState } from 'react'
import type { DhcpRecord, Packet } from './caseData'

export type OutputEvent =
  | { kind: 'text'; line: number; text: string }
  | { kind: 'packets'; line: number; packets: Packet[]; total: number }
  | { kind: 'dhcp'; line: number; rows: DhcpRecord[]; ip: string }

type Phase = 'loading' | 'ready' | 'running' | 'error'

/** Owns one Pyodide worker for the whole lab. Each run gets fresh globals. */
export function useForensicsRunner() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [events, setEvents] = useState<OutputEvent[]>([])
  const [error, setError] = useState<string | null>(null)
  const [errorLine, setErrorLine] = useState<number | null>(null)
  const worker = useRef<Worker | null>(null)
  const runId = useRef(0)
  const watchdog = useRef<ReturnType<typeof setTimeout>>()

  const spawn = useCallback(() => {
    const active = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.current = active
    setPhase('loading')
    const boot = setTimeout(() => { if (worker.current === active) { setError('Python tog för lång tid att ladda. Ladda om sidan.'); setPhase('error') } }, 60000)
    active.onerror = () => { if (worker.current === active) { setError('Python-motorn kraschade. Klicka på ”Starta om Python”.'); setPhase('error') } }
    active.onmessage = ({ data }) => {
      if (worker.current !== active) return
      if (data.type === 'ready') { clearTimeout(boot); setPhase('ready'); return }
      if (data.type === 'fatal') { clearTimeout(boot); setError(data.message); setPhase('error'); return }
      if (data.id !== runId.current) return
      if (data.type === 'event') setEvents(previous => [...previous, data.event])
      if (data.type === 'done') {
        clearTimeout(watchdog.current)
        setError(data.error ?? null)
        setErrorLine(data.line ?? null)
        setPhase('ready')
      }
    }
    active.postMessage({ type: 'init' })
    return () => { clearTimeout(boot); active.terminate() }
  }, [])

  useEffect(() => {
    const cleanup = spawn()
    return () => { cleanup(); clearTimeout(watchdog.current); worker.current = null }
  }, [spawn])

  const restart = useCallback(() => {
    clearTimeout(watchdog.current)
    worker.current?.terminate()
    setEvents([]); setError(null); setErrorLine(null)
    spawn()
  }, [spawn])

  const run = useCallback((code: string) => {
    if (!worker.current || phase !== 'ready') return
    setEvents([]); setError(null); setErrorLine(null); setPhase('running')
    const id = ++runId.current
    watchdog.current = setTimeout(() => {
      worker.current?.terminate()
      setError('Koden tog för lång tid. Kanske en loop som aldrig tar slut? Python startas om.')
      spawn()
    }, 15000)
    worker.current.postMessage({ type: 'run', id, code })
  }, [phase, spawn])

  const clear = useCallback(() => { setEvents([]); setError(null); setErrorLine(null) }, [])

  return { phase, events, error, errorLine, run, restart, clear }
}
