import type { SnapshotValue, TraceStep } from '../types'

export type Actor = Record<string, SnapshotValue>
type SceneProps = {
  id: number
  actors: (Actor | undefined)[]
  output: string
  returned?: TraceStep['returnInfo'] | null
}
const gold = '#ffca58', mint = '#53ebbc', blue = '#70caff', pink = '#ff827a', ink = '#101c31'
const colors = [gold, blue, mint, pink]
const range = (n: number) => Array.from({length: n}, (_, i) => i)
const num = (v: SnapshotValue | undefined) => typeof v === 'number' && Number.isFinite(v) ? v : 0
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))
const label = (v: SnapshotValue | undefined, limit = 16) => {
  const s = String(v ?? '')
  return s.length > limit ? s.slice(0, limit - 1) + '…' : s
}

function Sign({x,y,text,color = '#fff',size = 16}: {x:number;y:number;text:string;color?:string;size?:number}) {
  return <text x={x} y={y} fill={color} fontSize={size} textAnchor="middle">{text}</text>
}

// Local origin is the centre of the wheels. Each robot keeps its colour as it moves.
function Bot({color, active}: {color:string;active:boolean}) {
  return <g stroke={ink} strokeWidth="3" strokeLinejoin="round" opacity={active ? 1 : .32}>
    <ellipse cy="7" rx="41" ry="7" fill="#081326" stroke="none"/>
    <rect x="-30" y="-12" width="60" height="17" rx="8" fill="#516279"/>
    {[-19,0,19].map(x=><circle key={x} cx={x} cy="-3" r="5" fill="#b5cad5"/>)}
    <rect x="-22" y="-36" width="44" height="26" rx="6" fill={color}/>
    <path d="M-10 -23h20M0 -82v-10" strokeWidth="5"/>
    <circle cy="-92" r="5" fill={active ? mint : '#778399'}/>
    <rect x="-38" y="-67" width="76" height="23" rx="7" fill={color}/>
    <rect x="-31" y="-82" width="62" height="49" rx="13" fill={color}/>
    <rect x="-24" y="-72" width="48" height="28" rx="9" fill={ink}/>
    {[-10,10].map(x=><rect key={x} x={x-3} y={active ? -65 : -58} width="6" height={active ? 13 : 3} rx="3" fill={active ? mint : '#afbdc9'} stroke="none"/>)}
    <path d="M-18 -76h17" stroke="white" opacity=".55" strokeLinecap="round"/>
  </g>
}

function Factory() {
  return <>
    <rect width="600" height="330" fill="#192d44"/>
    {range(10).map(i=><g key={i} transform={`translate(${60*i} 0)`}>
      <path d="M0 0V218" stroke="#32495e"/>
      <path d="M0 218L-140 330M0 218L140 330" stroke="#334c61"/>
      <rect x="5" y="14" width="50" height="7" rx="3" fill="#405970"/>
    </g>)}
    <path d="M0 218H600M0 249H600M0 298H600" stroke="#47637a"/>
  </>
}

function Docks({id,actors,returned}: SceneProps) {
  const power = id >= 111
  const count = Math.max(actors.length, id === 102 ? 1 : id === 111 ? 3 : 2)
  const width = 580 / count
  const scale = Math.min(1,width/174)
  return <>
    <Factory/>
    <Sign x={300} y={49} color={blue} text={power ? id === 112 ? 'ENERGIÖVERFÖRING' : 'LADDSTATION' : 'MONTERINGSHALL'}/>
    {id === 112 && <path d="M226 151H374" stroke="#7395ac" strokeWidth="7" fill="none"/>}
    {id === 112 && returned?.name === 'give' && returned.value === true &&
      <path className="power-flow" d="M226 151H374" stroke={mint} strokeWidth="5" strokeDasharray="12 10" fill="none"/>}
    {range(count).map(i=>{
      const a = actors[i], color = colors[i%4], energy = num(a?.energy)
      return <g key={i} transform={`translate(${10+width*(i+.5)} 200) scale(${scale})`}>
        <rect x="-75" y="-133" width="150" height="151" rx="10" fill="#0e1d30" stroke="#4a6579" strokeWidth="3"/>
        <path d="M-55 -125H55" stroke={a ? mint : '#536377'} strokeWidth="5"/>
        <rect x="-80" y="3" width="160" height="17" rx="4" fill="#4b6279"/>
        {range(13).map(j=><path key={j} d={`M${-70+j*11} 16l5 -9`} stroke={gold} strokeWidth="4"/>)}
        <g key={a ? 'built' : 'empty'} className={a ? 'bot-arrive' : ''} style={{animationDelay:`${i*.14}s`}}><Bot color={color} active={!!a}/></g>
        <Sign x={0} y={49} text={a ? label(a.name) || 'Namn saknas' : 'Plats '+(i+1)} color={a ? color : '#a9bacc'} size={19}/>
        {power && <>
          {range(10).map(j=><rect key={j} x={-64+j*13} y="61" width="10" height="16" rx="2" fill={j<energy ? mint : '#485b70'} className="cell"/>)}
          <Sign x={0} y={103} text={a ? energy+' energi' : 'Väntar'}/>
          {a && <g key={energy} className="charge-flash"><path d="M48 -91L32 -58H49L42 -33L72 -71H55L66 -91Z" fill={gold}/></g>}
        </>}
      </g>
    })}
  </>
}

function Race({actors}: SceneProps) {
  return <>
    <Factory/>
    {range(5).map(i=><Sign key={i} x={100+i*100} y={49} text={String(i)} color={blue}/>)}
    {[0,1].map(i=>{
      const a = actors[i], pos = clamp(num(a?.position),4), color = colors[i]
      return <g key={i} transform={`translate(0 ${i*130+58})`}>
        {range(5).map(j=><rect key={j} x={52+j*100} width="96" height="96" rx="7" fill={j<pos ? '#235650' : '#0f2033'} stroke="#557289"/>)}
        {range(12).map(j=><rect key={j} x={548+j%2*8} y={Math.floor(j/2)*16} width="8" height="16" fill={Math.floor(j/2)%2===j%2?'white':ink}/>)}
        <g className="race-runner" style={{transform:`translate(${100+pos*100}px, 82px)`}}>
          <g transform="scale(.76)"><Bot color={color} active={!!a}/></g>
        </g>
        <Sign x={119} y={119} text={label(a?.name ?? ['Vega','Mio'][i],12)} color={color}/>
        {range(4).map(j=><rect key={j} x={190+j*26} y="106" width="22" height="13" rx="3" fill={j<num(a?.energy)?mint:'#506075'}/>)}
        <Sign x={444} y={119} text={a && pos === (i ? 2 : 4) ? 'Rätt ruta!' : 'Mål i ruta '+(i ? 2 : 4)}/>
      </g>
    })}
  </>
}

function Match({actors}: SceneProps) {
  return <>
    <rect width="600" height="330" fill="#122535"/>
    {range(11).map(i=><rect key={i} x={36+48*i} y="84" width="48" height="216" fill={i%2?'#22815f':'#267656'}/>)}
    <g fill="none" stroke="#b7e3ce" strokeWidth="2">
      <path d="M36 84H564V300H36ZM300 84V300M36 126H115V258H36M564 126H485V258H564M36 157H13V227H36M564 157H587V227H564"/>
      <circle cx="300" cy="192" r="43"/>
    </g>
    <Sign x={300} y={53} text="–" size={32}/>
    {[0,1].map(i=>{
      const a=actors[i], score=num(a?.score), color=i?pink:blue
      return <g key={i}>
        <Sign x={i?462:138} y={47} text={label(a?.name ?? (i?'Borta':'Hemma'),15)} color={color} size={19}/>
        <Sign x={i?341:259} y={55} text={String(score)} size={38}/>
        {[[67,192],[161,139],[161,244],[243,192]].map(([x,y],j)=><g key={j} transform={`translate(${i?600-x:x} ${y})`}>
          <circle r="14" fill={color} stroke={ink} strokeWidth="3"/><circle r="7" fill="#ffdbad"/>
        </g>)}
        {score>0 && <g transform={i?'translate(600 0) scale(-1 1)':undefined}>
          <circle key={score} className="shot" cx="300" cy="192" r="10" fill="white" stroke={ink} strokeWidth="4"/>
        </g>}
      </g>
    })}
    <circle cx="300" cy="192" r="7" fill="white"/>
  </>
}

function Arcade({actors}: SceneProps) {
  const a=actors[0], score=num(a?.score)
  return <>
    <rect width="600" height="330" fill="#211b40"/>
    {range(50).map(i=><circle key={i} cx={i*137%600} cy={i*73%330} r={1+i%3} fill={colors[i%4]}/>)}
    <rect x="114" y="18" width="372" height="293" rx="26" fill={ink} stroke="#ac84fe" strokeWidth="6"/>
    <Sign x={300} y={60} text={'RUNDA '+num(a?.rounds)} color={blue}/>
    <Sign x={300} y={145} text={String(score)} size={78} color={gold}/>
    {range(25).map(i=><rect key={i} x={149+i*12.2} y="238" width="9" height="25" rx="2" fill={i<score?mint:'#374963'}/>)}
    <Sign x={300} y={291} text={score===25?'MÅLET NÅTT!':'MÅL   25 POÄNG'}/>
    {a && <g key={String(a.rounds)} className="coin"><circle cx="300" cy="192" r="24" fill={gold} stroke="#d88c33" strokeWidth="4"/><Sign x={300} y={201} text="★" color={ink} size={26}/></g>}
  </>
}

function Concert({id,actors,returned}: SceneProps) {
  const a=actors[0], capacity=a?clamp(Math.floor(num(a.capacity)),100):20, sold=num(a?.sold)
  const cols=Math.max(4,Math.ceil(Math.sqrt(capacity*1.6))), rows=Math.ceil(capacity/cols)
  const rejected=returned?.name==='book' && returned.value===false
  return <>
    <rect width="600" height="330" fill="#211c39"/>
    <path d="M0 0H600V78H0Z" fill="#402653"/>
    {[90,510].map(x=><path key={x} d={`M${x} 0L210 90H390Z`} fill={gold} opacity=".17"/>)}
    <Sign x={300} y={35} text={rejected?'BOKNING NEKAD':a && sold===num(a.capacity)?'SLUTSÅLT':'LIVE I KVÄLL'} color={gold} size={23}/>
    <Sign x={300} y={63} text={a ? sold+' av '+num(a.capacity)+' bokade' : 'Salongen öppnar när du kör koden'}/>
    {range(capacity).map(i=>{
      const x=300+(i%cols-(cols-1)/2)*Math.min(69,510/cols), y=109+Math.floor(i/cols)*(185/Math.max(1,rows-1))
      return <g key={i} transform={`translate(${x} ${y}) scale(${Math.min(1,4/rows,10/cols)})`}>
        <rect x="-18" y="-14" width="36" height="29" rx="8" fill="#554e72" stroke="#9189ac"/>
        {i<sold && <g className="seat-in" style={{animationDelay:`${i%8*.035}s`}}>
          <path d="M-15 16Q-15 -12 0 -9Q15 -12 15 16" fill={colors[i%4]}/>
          <circle cy="-10" r="10" fill={['#e7b083','#975d42','#fed6af'][i%3]}/>
        </g>}
      </g>
    })}
    {id === 106 && returned?.name === 'remaining' && <g className="seat-in">
      <rect x="184" y="8" width="232" height="36" rx="6" fill={gold}/>
      <Sign x={300} y={32} text={'Lediga enligt din kod: '+label(returned.value,5)} color={ink} size={13}/>
    </g>}
    {num(a?.capacity)>100 && <Sign x={300} y={323} text="Visar de första 100 platserna" size={12}/>}
  </>
}

function Library({actors,output,id}: SceneProps) {
  const a=actors[0]
  return <>
    <rect width="600" height="330" fill="#243a44"/>
    {range(2).map(row=><g key={row} transform={`translate(0 ${row*115})`}>
      {range(26).map(i=><rect key={i} x={i*24-6} y={30+i*13%40} width="20" height={80-i*13%40} rx="2" fill={colors[(i+row)%4]} opacity=".35"/>)}
      <rect y="110" width="600" height="12" fill="#80573d"/>
    </g>)}
    <rect y="237" width="600" height="93" fill="#684630"/>
    <rect x="190" y="21" width="220" height="223" rx="8" fill={ink} stroke="#59737c" strokeDasharray="5 5"/>
    {!a && <Sign x={300} y={139} text="Plats för din bok"/>}
    {a && <g className="book-in">
      <rect x="202" y="28" width="196" height="212" rx="7" fill="#92e4ce"/>
      <path d="M220 29V239" stroke="#298478" strokeWidth="9"/>
      <path d="M230 188L287 117L309 146L346 95L392 188Z" fill="#237775"/>
      <circle cx="263" cy="114" r="17" fill={gold}/>
      <Sign x={308} y={74} text={label(a.title,15)} color={ink} size={17}/>
      <Sign x={308} y={219} text={label(a.pages)+' sidor'} color={ink}/>
    </g>}
    <g key={output} className={output ? 'seat-in' : ''}>
    <rect x="63" y="264" width="474" height="42" rx="6" fill="#fff1ce"/>
    <Sign x={300} y={291} text={id===109 ? label(output.trim() || 'Skriv ut boken för att få en etikett',42) : a?'Inlagd i bokhyllan':'Biblioteket'} color={ink}/>
    </g>
  </>
}

function Bags({actors}: SceneProps) {
  return <>
    <rect width="600" height="330" fill="#86c6d7"/>
    <circle cx="505" cy="51" r="30" fill="#fff2ae"/>
    <path d="M0 170L120 46L210 134L321 24L510 181L600 99V330H0Z" fill="#467782"/>
    <path d="M262 85L321 24L388 80L344 68L314 88L299 67Z" fill="#e7f4f6"/>
    <path d="M0 203Q160 151 300 206T600 181V330H0Z" fill="#294f48"/>
    {[0,1].map(i=>{
      const items=actors[i]?.items
      return <g key={i} transform={`translate(${i?433:167} 0)`}>
        <path d="M-31 158V127Q0 99 31 127V158" fill="none" stroke={ink} strokeWidth="10"/>
        <rect x="-94" y="146" width="188" height="141" rx="29" fill={i?blue:pink} stroke={ink} strokeWidth="5"/>
        <rect x="-81" y="161" width="162" height="81" rx="12" fill={ink}/>
        {Array.isArray(items) && items.slice(0,3).map((item,j)=><g key={j} transform={`translate(${(j-(Math.min(items.length,3)-1)/2)*48} 199)`}>
          <g className="pack-in">
            {item==='äpple'?<><circle r="16" fill={pink}/><path d="M0 -12q0 -19 15 -14q-2 14 -15 14" fill={mint}/></>:item==='vatten'?<><rect x="-10" y="-14" width="20" height="34" rx="5" fill={blue}/><rect x="-6" y="-21" width="12" height="7" fill="white"/></>:<path d="M-18 -15L-6 -20L6 -14L18 -19V14L6 19L-6 13L-18 18Z" fill={gold}/>}
            <Sign x={0} y={34} text={label(item,6)} size={11}/>
          </g>
        </g>)}
        <Sign x={0} y={270} text={i?'blue':'red'} color={ink} size={20}/>
      </g>
    })}
  </>
}

export function WorkshopScene(props: SceneProps) {
  const {id}=props
  const Scene = id===104 ? Match : id===105 ? Arcade : id===106 || id===107 ? Concert :
    id===108 ? Race : id===103 || id===109 ? Library : id===110 ? Bags : Docks
  return <svg className="workshop-scene" viewBox="0 0 600 330" role="img" aria-label="Spelvy som uppdateras när koden körs">
    <Scene {...props}/>
  </svg>
}
