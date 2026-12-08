// Optional offline replay of the real exercise traces, without a Python runtime.
import { readFile, writeFile } from 'node:fs/promises'

export async function writePreview(build, path, examples) {
  const bundle = await build({
    stdin: { resolveDir: process.cwd(), loader:'jsx', contents:`
      import {createRoot} from 'react-dom/client'
      import {useEffect,useState} from 'react'
      import {ObjectWorkshopPanel} from './src/ui/ObjectWorkshopPanel'
      const examples = JSON.parse(document.querySelector('#data').textContent)
      function Demo() {
        const [index,choose] = useState(0)
        const [step,seek] = useState(0)
        const [playing,play] = useState(true)
        const {level,frames} = examples[index]
        const end = frames.length - 1
        useEffect(() => {
          if (!playing || step >= end) return
          const timer = setTimeout(() => seek(step+1),720)
          return () => clearTimeout(timer)
        },[index,step,playing,end])
        return <>
          <nav>
            <select aria-label="Uppdrag" value={index} onChange={e=>{choose(Number(e.target.value));seek(0);play(true)}}>
              {examples.map(({level},i)=><option key={i} value={i}>{i+1}. {level.title}</option>)}
            </select>
            <button onClick={()=>{seek(0);play(true)}}>Spela om</button>
            <button disabled={step===end} onClick={()=>play(!playing)}>{playing && step<end?'Pausa':'Spela'}</button>
          </nav>
          <ObjectWorkshopPanel key={index} level={level} {...frames[step]}/>
        </>
      }
      createRoot(document.querySelector('main')).render(<Demo/>)
    `},
    bundle:true, write:false, minify:true, jsx:'automatic',loader:{'.css':'empty'},
    define:{'import.meta.url':'""','process.env.NODE_ENV':'"production"'}
  })
  const styles = await Promise.all(['src/styles/global.css','src/ui/workshop.css'].map(p=>readFile(p,'utf8')))
  await writeFile(path, `<!doctype html><html lang="sv"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>Autonoma system · Förhandsvisning</title><style>${styles.join('\n').replace(/@import[^;]+;/g,'')}
    html,body{height:auto;overflow:auto}body{max-width:760px;margin:24px auto;padding:12px}
    nav{display:flex;gap:8px;flex-wrap:wrap;margin:15px 12px}nav>*{font:inherit;border-radius:6px;padding:8px;color:#162032;background:#c6e6ed;cursor:pointer}
    .tests-panel__subtitle{display:none}</style>
    <h1>Autonoma system</h1><p>Förhandsvisning av exempelprogram. Välj uppdrag för att se hur scenen förändras.</p>
    <main></main><script type="application/json" id="data">${JSON.stringify(examples).replaceAll('<','\\u003c')}</script>
    <script>${bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script></html>`)
}
