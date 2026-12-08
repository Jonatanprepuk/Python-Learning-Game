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

// ---------------------------------------------------------------- Arv (113–117)
const red = '#ff5d6c'
const classColors: Record<string, string> = { Robot: '#9fb3c8', Lifter: gold, Sorter: mint, Drone: blue, Shielded: blue, Medic: mint }
const classOf = (a: Actor | undefined) => typeof a?.__class__ === 'string' ? a.__class__ : ''

function ClassBox({x, y, name, on}: {x:number;y:number;name:string;on:boolean}) {
  return <g className={on ? 'class-on' : ''}>
    <rect x={x-46} y={y} width="92" height="24" rx="6" fill={on ? '#3a3317' : ink} stroke={on ? gold : '#4f6a80'} strokeWidth={on ? 3 : 2}/>
    <Sign x={x} y={y+17} text={name} size={13} color={on ? gold : classColors[name] ?? '#d9e5ef'}/>
  </g>
}

// A small UML-style diagram: the hollow arrow points from each subclass to its parent.
function Lineage({x, y, parent, kids, active, note}: {x:number;y:number;parent:string;kids:string[];active?:string;note?:string}) {
  const xs = kids.map((_, i) => (i - (kids.length - 1) / 2) * 100)
  return <g transform={`translate(${x} ${y})`}>
    {xs.map((cx, i) => <path key={i} d={`M${cx} 50V41H0V33`} fill="none" stroke="#8aa3b8" strokeWidth="2"/>)}
    <path d="M-6 33L0 24L6 33Z" fill={ink} stroke="#8aa3b8" strokeWidth="2"/>
    <ClassBox x={0} y={0} name={parent} on={active === parent}/>
    {kids.map((k, i) => <ClassBox key={k} x={xs[i]} y={50} name={k} on={active === k}/>)}
    {note && <g key={note} className="seat-in"><Sign x={0} y={95} text={note} size={12} color={gold}/></g>}
  </g>
}

function Hangar({actors, returned}: SceneProps) {
  const a = actors[0], h = clamp(num(a?.height), 50), energy = num(a?.energy)
  const y = 280 - h * 4
  const climbed = returned?.name === 'climb', recharged = returned?.name === 'recharge'
  const denied = climbed && returned?.value === false
  const active = recharged ? 'Robot' : climbed ? 'Drone' : undefined
  return <>
    <defs><linearGradient id="hangar-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#070f26"/><stop offset="1" stopColor="#2c4c6e"/>
    </linearGradient></defs>
    <rect width="600" height="330" fill="url(#hangar-sky)"/>
    {range(40).map(i => <circle key={i} cx={(i*151)%600} cy={(i*67)%200} r={i%3 ? 1 : 1.8} fill="white" opacity={.25 + (i%4)*.15}/>)}
    <path d="M0 285L60 250H540L600 285Z" fill="#22384f"/>
    <rect y="285" width="600" height="45" fill="#172a3d"/>
    <ellipse cx="300" cy="290" rx="88" ry="13" fill="#2f4b63" stroke={gold} strokeWidth="2" strokeDasharray="8 6"/>
    <Sign x={300} y={296} text="H" color={gold} size={15}/>
    <path d="M118 80V280" stroke="#6f8aa2" strokeWidth="2"/>
    {range(6).map(i => <g key={i}>
      <path d={`M110 ${280-i*40}H126`} stroke="#6f8aa2" strokeWidth="2"/>
      <Sign x={88} y={285-i*40} text={`${i*10} m`} size={12} color="#a9bacc"/>
    </g>)}
    <path d="M130 120H560" stroke={gold} strokeWidth="2" strokeDasharray="10 7" opacity=".85"/>
    <Sign x={190} y={112} text={h >= 40 ? 'MÅL NÅTT!' : 'MÅL 40 m'} color={gold} size={14}/>
    <g className="drone-lift" style={{transform: `translate(300px, ${y}px)`}}>
      {h > 0 && <ellipse cy="14" rx="30" ry="9" fill={blue} opacity=".35" className="thrust"/>}
      <g transform="scale(.8)">
        <path d="M-70 -100H70M-42 -100V-84M42 -100V-84" stroke={ink} strokeWidth="6" strokeLinecap="round"/>
        {[-70, 70].map(x => <ellipse key={x} className={a && h > 0 ? 'rotor' : ''} cx={x} cy="-104" rx="30" ry="4" fill="#cfe7f5" opacity=".85"/>)}
        <Bot color={blue} active={!!a}/>
      </g>
      <Sign x={0} y={36} text={a ? `${label(a.name, 10)} · ${h} m` : 'Drone'} color={blue} size={14}/>
      {denied && <g key={`${energy}-${h}-no`} className="deny-pop"><Sign x={0} y={-104} text="FÖR LITE ENERGI" color={red} size={15}/></g>}
      {recharged && <g key={`${energy}-charge`} className="charge-flash"><path d="M34 -95L18 -62H35L28 -37L58 -75H41L52 -95Z" fill={gold}/></g>}
    </g>
    <rect x="512" y="128" width="64" height="152" rx="8" fill={ink} stroke="#4f6a80" strokeWidth="2"/>
    {range(10).map(j => <rect key={j} x="524" y={265-j*13.5} width="40" height="10" rx="2" fill={j < energy ? mint : '#3b4c61'} className="cell"/>)}
    <Sign x={544} y={300} text={`${energy} energi`} size={13}/>
    <Lineage x={440} y={14} parent="Robot" kids={['Drone']} active={active}
      note={recharged ? 'recharge() ärvd från Robot' : climbed ? 'climb() finns i Drone' : undefined}/>
  </>
}

function Crates({count}: {count:number}) {
  const shown = Math.min(count, 18)
  return <>
    {range(shown).map(j => <g key={j} className="pack-in" transform={`translate(${44 + Math.floor(j/6)*25} ${-12 - (j%6)*19})`}>
      <rect x="-11" y="-9" width="22" height="18" rx="2" fill="#c98b4a" stroke={ink} strokeWidth="2"/>
      <path d="M-11 0H11M0 -9V9" stroke="#8a5a2b" strokeWidth="2"/>
    </g>)}
    {count > shown && <Sign x={69} y={-130} text={`+${count - shown}`} color={gold} size={14}/>}
  </>
}

function PackLine({actors, returned}: SceneProps) {
  const count = Math.max(actors.length, 3), width = 580 / count, scale = Math.min(1, width / 190)
  const total = actors.reduce((sum, a) => sum + num(a?.crates), 0)
  const shifted = returned?.name === 'shift'
  return <>
    <Factory/>
    <Sign x={300} y={44} text="PACKLINJEN" color={blue}/>
    <g key={total} className={total ? 'seat-in' : ''}><Sign x={300} y={82} text={`${total} lådor i lagret`} color={gold} size={26}/></g>
    <rect x="0" y="262" width="600" height="26" fill="#2b3d52"/>
    <path className="belt" d="M0 275H600" stroke="#5b738b" strokeWidth="14" strokeDasharray="18 14"/>
    {range(count).map(i => {
      const a = actors[i], cls = classOf(a), color = classColors[cls] ?? colors[i % 4], resting = a?.resting === true
      return <g key={i} transform={`translate(${10 + width*(i + .5) - 30*scale} 255) scale(${scale})`}>
        <Crates count={num(a?.crates)}/>
        <g key={cls || 'empty'} className={a ? 'bot-arrive' : ''} style={{animationDelay: `${i*.12}s`}}><Bot color={color} active={!!a && !resting}/></g>
        {resting && <g className="zzz"><Sign x={34} y={-96} text="z Z" color="#cfe7f5" size={18}/></g>}
        <Sign x={0} y={-118} text={a ? label(a.name, 9) : 'Plats ' + (i + 1)} color={a ? color : '#a9bacc'} size={17}/>
        {cls && <><rect x="-50" y="-150" width="100" height="20" rx="10" fill={ink} stroke={color} strokeWidth="1.5"/>
          <Sign x={0} y={-135} text={cls === 'Robot' ? 'Robot' : `${cls}(Robot)`} size={11} color={color}/></>}
      </g>
    })}
    {shifted && <g className="seat-in">
      <rect x="196" y="296" width="208" height="28" rx="6" fill={gold}/>
      <Sign x={300} y={315} text={`shift() → ${label(returned?.value, 6)}`} color={ink} size={14}/>
    </g>}
  </>
}

function Vault({actors, returned}: SceneProps) {
  const a = actors[0], failed = num(a?.failed), locked = a?.locked === true, open = a?.is_open === true
  const denied = returned?.name === 'open' && returned.value === false
  const status = !a ? 'VÄNTAR' : locked ? 'LÅST' : open ? 'ÖPPET' : denied ? 'FEL KOD' : 'ANGE KOD'
  const statusColor = locked || denied ? red : open ? mint : blue
  return <>
    <rect width="600" height="330" fill="#121b29"/>
    {range(8).map(i => <rect key={i} x={i*76} y="0" width="72" height="330" fill="#172334" stroke="#1f2e42"/>)}
    {locked && <rect className="alarm" width="600" height="330" fill={red} opacity=".14"/>}
    <circle cx="220" cy="178" r="118" fill="#0a111c" stroke="#3b4f66" strokeWidth="6"/>
    <g opacity={open ? 1 : 0} className="vault-inside">
      {range(9).map(i => <rect key={i} x={170 + (i%3)*36 - (Math.floor(i/3)%2)*10} y={150 + Math.floor(i/3)*24} width="32" height="18" rx="2" fill={gold} stroke="#b07a1f" strokeWidth="2"/>)}
    </g>
    <g className={open ? 'vault-door vault-door--open' : 'vault-door'}>
      <circle cx="220" cy="178" r="104" fill="#5c6f86" stroke={ink} strokeWidth="5"/>
      <circle cx="220" cy="178" r="80" fill="#6f849c" stroke="#3e5066" strokeWidth="3"/>
      {range(12).map(i => <circle key={i} cx={220 + 92*Math.cos(i*Math.PI/6)} cy={178 + 92*Math.sin(i*Math.PI/6)} r="6" fill={locked ? red : '#a8bccf'} stroke={ink} strokeWidth="2"/>)}
      <g className={denied ? 'wheel-jam' : ''} style={{transformOrigin: '220px 178px'}}>
        {range(3).map(i => <path key={i} d="M220 128V228" stroke={ink} strokeWidth="9" strokeLinecap="round" transform={`rotate(${i*60} 220 178)`}/>)}
        <circle cx="220" cy="178" r="20" fill="#8ea3b8" stroke={ink} strokeWidth="5"/>
      </g>
      {locked && <g className="seat-in">
        <rect x="190" y="166" width="60" height="46" rx="8" fill={red} stroke={ink} strokeWidth="4"/>
        <path d="M200 166V152Q220 128 240 152V166" fill="none" stroke={ink} strokeWidth="7"/>
      </g>}
    </g>
    <g key={denied ? `deny-${failed}` : 'pad'} className={denied ? 'shake' : ''}>
      <rect x="402" y="54" width="156" height="240" rx="14" fill="#0d1624" stroke="#4f6a80" strokeWidth="3"/>
      <rect x="418" y="70" width="124" height="38" rx="5" fill="#04110f" stroke={statusColor} strokeWidth="2"/>
      <Sign x={480} y={95} text={status} color={statusColor} size={17}/>
      {range(3).map(i => <circle key={i} cx={450 + i*30} cy="128" r="8" fill={i < failed ? red : '#2b3a4d'} stroke={ink} strokeWidth="2"/>)}
      {range(12).map(i => <g key={i}>
        <rect x={426 + (i%3)*38} y={146 + Math.floor(i/3)*34} width="32" height="27" rx="5" fill="#26364a" stroke="#4f6a80"/>
        <Sign x={442 + (i%3)*38} y={165 + Math.floor(i/3)*34} text={['1','2','3','4','5','6','7','8','9','*','0','#'][i]} size={13} color="#b7c8d8"/>
      </g>)}
    </g>
    <Sign x={480} y={318} text={`${failed} av 3 felförsök`} size={13} color={failed ? red : '#a9bacc'}/>
    <Lineage x={70} y={10} parent="Door" kids={['SecureDoor']}/>
  </>
}

function HpBar({x, y, hp, max}: {x:number;y:number;hp:number;max:number}) {
  const segments = clamp(Math.round(max), 20) || 1, w = 120 / segments
  return <g>
    {range(segments).map(j => <rect key={j} x={x - 60 + j*w + 1} y={y} width={w - 2} height="12" rx="2" className="cell"
      fill={j < hp ? (hp <= max * .3 ? red : mint) : '#34465b'}/>)}
    <Sign x={x} y={y - 6} text={`${hp} / ${max} hp`} size={12}/>
  </g>
}

function Arena({actors, returned}: SceneProps) {
  const [tank, medic] = actors
  const tHp = num(tank?.hp), tMax = num(tank?.max_hp) || 10, shield = num(tank?.shield)
  const hit = returned?.name === 'take_hit', healed = returned?.name === 'heal'
  const active = hit ? 'Shielded' : healed ? 'Medic' : returned?.name === 'alive' ? 'Unit' : undefined
  return <>
    <rect width="600" height="330" fill="#141a2b"/>
    {range(13).map(i => <path key={i} d={`M${i*50} 235L${300 + (i*50 - 300)*1.8} 330`} stroke="#263149"/>)}
    <path d="M0 235H600M0 262H600M0 298H600" stroke="#263149"/>
    <rect y="226" width="600" height="9" fill={gold} opacity=".7"/>
    {range(30).map(i => <path key={i} d={`M${i*20} 226l9 9h-6l-9 -9z`} fill={ink}/>)}
    <Sign x={300} y={40} text="STRESSTEST" color={pink} size={20}/>
    {[0, 1].map(i => {
      const a = actors[i], x = i ? 450 : 190, hp = num(a?.hp), max = num(a?.max_hp) || (i ? 6 : 10)
      const color = i ? mint : blue, down = !!a && hp <= 0
      return <g key={i}>
        {a && <HpBar x={x} y={74} hp={hp} max={max}/>}
        <g transform={`translate(${x} 222)`}>
          <g key={hit && !i ? `hit-${tHp}-${shield}` : 'still'} className={hit && !i ? 'recoil' : ''}>
            <Bot color={color} active={!!a && !down}/>
            {i === 1 && <g><circle cy="-23" r="10" fill="white" stroke={ink} strokeWidth="2"/><path d="M0 -29V-17M-6 -23H6" stroke={red} strokeWidth="4"/></g>}
          </g>
          {i === 0 && shield > 0 && <circle key={shield} className="shield" cy="-44" r="74" fill={blue} fillOpacity={.06 + shield*.03} stroke={blue} strokeWidth={1.5 + shield}/>}
          <Sign x={0} y={34} text={a ? label(a.name, 10) : i ? 'Medic' : 'Shielded'} color={color} size={16}/>
          {i === 0 && <Sign x={0} y={54} text={`sköld ${shield}`} size={12} color={shield ? blue : '#7d8ca0'}/>}
          {down && <Sign x={0} y={-112} text="UR FUNKTION" color={red} size={14}/>}
        </g>
      </g>
    })}
    {hit && tank && <g key={`boom-${tHp}-${shield}`} className="charge-flash">
      <path d="M190 140l10 -24l6 20l22 -12l-12 20l22 6l-24 6l10 20l-20 -12l-8 22l-4 -22l-22 8l14 -18l-20 -10z" fill={gold} stroke={red} strokeWidth="2"/>
    </g>}
    {healed && returned?.value === true && <g key={`heal-${tHp}`}>
      <path className="power-flow" d="M420 170Q320 120 222 170" fill="none" stroke={mint} strokeWidth="5" strokeDasharray="12 10"/>
      {range(3).map(j => <g key={j} className="heal-plus" style={{animationDelay: `${j*.18}s`}}><Sign x={240 + j*70} y={150 - (j%2)*14} text="+" color={mint} size={24}/></g>)}
    </g>}
    {healed && returned?.value === false && <g className="deny-pop"><Sign x={300} y={196} text="KAN INTE LAGAS" color={red} size={15}/></g>}
    <Lineage x={320} y={250} parent="Unit" kids={['Shielded', 'Medic']} active={active}/>
    {tank && tHp === tMax && shield === 0 && <Sign x={86} y={300} text="Full hp igen!" color={mint} size={14}/>}
  </>
}

export function WorkshopScene(props: SceneProps) {
  const {id}=props
  const Scene = id===104 ? Match : id===105 ? Arcade : id===106 || id===107 ? Concert :
    id===108 ? Race : id===103 || id===109 ? Library : id===110 ? Bags :
    id===113 ? Hangar : id===114 || id===115 ? PackLine : id===116 ? Vault : id===117 ? Arena : Docks
  return <svg className="workshop-scene" viewBox="0 0 600 330" role="img" aria-label="Spelvy som uppdateras när koden körs">
    <Scene {...props}/>
  </svg>
}
