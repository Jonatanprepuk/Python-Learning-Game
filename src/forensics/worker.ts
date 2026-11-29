/// <reference lib="webworker" />
import { FORENSICS_HELPERS, PYTHON_DATA, friendlyError } from './python'

const scope = self as unknown as DedicatedWorkerGlobalScope
const indexURL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
let python: any

async function init() {
  try {
    const module = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)
    python = await module.loadPyodide({ indexURL })
    scope.postMessage({ type: 'ready' })
  } catch {
    scope.postMessage({ type: 'fatal', message: 'Python kunde inte laddas. Kontrollera internetanslutningen och ladda om sidan.' })
  }
}

scope.onmessage = async (message: MessageEvent) => {
  const { type, id, code } = message.data
  if (type === 'init') { await init(); return }
  if (type !== 'run' || !python) return
  const globals = python.toPy({})
  let count = 0
  try {
    globals.set('__data_json', PYTHON_DATA)
    globals.set('__bridge', (json: string) => {
      if (++count > 400) throw new Error('Koden skriver ut för mycket. Använd visa() i stället för print() inuti en loop.')
      scope.postMessage({ type: 'event', id, event: JSON.parse(json) })
    })
    python.runPython(FORENSICS_HELPERS, { globals })
    globals.set('__user_code', code)
    python.runPython("exec(compile(__user_code, '<kod>', 'exec'), globals())", { globals })
    scope.postMessage({ type: 'done', id })
  } catch (error) {
    const technical = String(error)
    const frames = [...technical.matchAll(/File "<kod>", line (\d+)/g)]
    const line = frames.length ? Number(frames[frames.length - 1][1]) : null
    scope.postMessage({ type: 'done', id, error: friendlyError(technical), line })
  } finally {
    globals.destroy()
  }
}
