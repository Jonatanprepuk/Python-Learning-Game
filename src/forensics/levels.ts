import { FACTS, FILEDROP, SUSPECT_IP, READER_IP, QA, MARK, VIDEO, newDestinations } from './caseData'

export type Tool = 'paket' | 'python' | 'dokument' | 'bevis'
export type Answer = string | string[]

export interface Question {
  id: string
  prompt: string
  type: 'text' | 'choice' | 'multi' | 'order' | 'board'
  placeholder?: string
  options?: string[]
  /** For 'order': the items in their correct order (shown shuffled). */
  items?: string[]
  bonus?: boolean
  check: (answer: Answer) => boolean
  /** Targeted nudge for a specific wrong answer. */
  feedback?: (answer: Answer) => string | undefined
  /** Shown after a correct answer. */
  success?: string
}

export interface EvidenceCard {
  id: string
  text: string
  /** key = supports the accusation, decoy = explained or irrelevant, info = neutral context */
  kind: 'key' | 'decoy' | 'info'
}

export interface Level {
  id: string
  label: string
  title: string
  concept: string
  minutes: number
  briefing: string[]
  learn: { title: string; text: string }
  tools: Tool[]
  dataset?: 'intro' | 'byggserver' | 'kvall'
  filterSuggestion?: string
  starterCode?: string
  questions: Question[]
  hints: string[]
  evidence?: EvidenceCard[]
  bonus?: boolean
  unlockAfter?: string
}

// ---------------------------------------------------------------------------
// Answer helpers — forgiving about spaces, case and separators
// ---------------------------------------------------------------------------

const text = (a: Answer) => (Array.isArray(a) ? a.join(',') : a).trim()
const squash = (a: Answer) => text(a).toLowerCase().replace(/\s+/g, '').replace(/[.。]$/, '')
const isIp = (target: string) => (a: Answer) => squash(a).replace(/^"|"$/g, '') === target
const isNumber = (target: number) => (a: Answer) => {
  const digits = text(a).replace(/[\s ]/g, '').replace(/byte$/i, '')
  return /^\d+$/.test(digits) && Number(digits) === target
}
const isTime = (target: string) => (a: Answer) => squash(a).replace(/[.,]/g, ':') === target
const isChoice = (target: string) => (a: Answer) => text(a) === target
const isSet = (target: string[]) => (a: Answer) => Array.isArray(a) && a.length === target.length && target.every(t => a.includes(t))
const isOrder = (target: string[]) => (a: Answer) => Array.isArray(a) && a.join('|') === target.join('|')

function durationSeconds(a: Answer) {
  const nums = text(a).match(/\d+/g)?.map(Number) ?? []
  if (nums.length === 1) return nums[0] > 59 ? nums[0] : nums[0] * 60
  if (nums.length === 2) return nums[0] * 60 + nums[1]
  return NaN
}
const toSeconds = (t: string) => t.split(':').map(Number).reduce((sum, n) => sum * 60 + n, 0)
const leakDuration = toSeconds(FACTS.leakFin) - toSeconds(FACTS.leakSyn)
const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export const formatNumber = (n: number) => n.toLocaleString('sv-SE').replace(/ /g, ' ')

const INTERNAL_OPTIONS = ['10.0.0.10', '10.0.0.12', '10.0.0.17', '10.0.0.23', '10.0.0.31']

// ---------------------------------------------------------------------------
// Final case board
// ---------------------------------------------------------------------------

export const DEVICES = ['LAPTOP-03', 'LAPTOP-09', 'LAPTOP-14', 'QA-02', 'MARK-01']
export const CONCLUSIONS = [
  'K. Holm har bevisligen läckt Projekt Aurora och bör stängas av direkt.',
  'LAPTOP-14 hämtade konceptmaterial från byggservern och laddade upp ungefär 0,87 MB till fildrop knappt 1,5 timme före läckan. Vem som använde datorn och exakt vilka filer som skickades behöver utredas vidare.',
  'Nätverkstrafik är krypterad, så det går inte att dra någon slutsats alls.',
  'MARK-01 läckte materialet i samband med trailer-uppladdningen.'
]
export interface BoardAnswer { device: string; cards: string[]; conclusion: string }

export function judgeBoard(answer: BoardAnswer, cards: EvidenceCard[]): { ok: boolean; message: string } {
  const chosen = cards.filter(card => answer.cards.includes(card.id))
  const keys = cards.filter(card => card.kind === 'key')
  const decoy = chosen.find(card => card.kind === 'decoy')
  if (!answer.device) return { ok: false, message: 'Välj vilken dator du pekar ut.' }
  if (answer.device !== 'LAPTOP-14') return { ok: false, message: answer.device === 'LAPTOP-03' ? 'LAPTOP-03 hade adressen 10.0.0.23 i morse, men inte i kväll. Titta på tiderna i DHCP-loggen igen.' : answer.device === 'MARK-01' ? 'MARK-01 skickade mycket data, men det förklaras av marknadsschemat. Stort betyder inte misstänkt.' : 'Bevisen pekar inte på den datorn. Vilken dator hade 10.0.0.23 under kvällen?' }
  if (decoy) return { ok: false, message: `Försvaret skulle direkt ifrågasätta kortet ”${decoy.text}”. Det stödjer inte anklagelsen. Ta bort det.` }
  if (!answer.cards.includes('E-dhcp')) return { ok: false, message: 'Du pekar ut en dator men bevisen handlar om en IP-adress. Vilket kort kopplar ihop adressen med datorn?' }
  const keyCount = chosen.filter(card => card.kind === 'key').length
  if (keyCount < keys.length - 1) return { ok: false, message: `Fallet håller inte ännu. Du har ${keyCount} av ${keys.length} bärande bevis. Vad hände före uppladdningen, och hur mycket skickades?` }
  if (!answer.conclusion) return { ok: false, message: 'Välj vilken slutsats bevisen räcker till.' }
  if (answer.conclusion !== CONCLUSIONS[1]) return { ok: false, message: answer.conclusion === CONCLUSIONS[0] ? 'För starkt. Nätverkstrafik visar vilken dator som skickade data, inte vilken person som satt vid den. Datorn är tilldelad K. Holm, men någon annan kan ha använt den.' : 'Den slutsatsen stämmer inte med bevisen du har valt. Läs alternativen igen.' }
  return { ok: true, message: 'Fallet håller. Du har pekat ut rätt dator med kontrollerbara bevis och skiljer på vad vi vet och vad som behöver utredas vidare.' }
}

// ---------------------------------------------------------------------------
// Levels
// ---------------------------------------------------------------------------

export const LEVELS: Level[] = [
  {
    id: 'L0', label: '0', title: 'Läs ett paket', concept: 'Paket och IP-adresser', minutes: 4,
    briefing: [
      'Välkommen till incidentteamet. I går kväll, den 16 november, läckte hemligt material från Ljusfall Studios kommande spel Projekt Aurora ut på ett forum på nätet. Studion har bett oss ta reda på hur det gick till.',
      'Vi har tur. IT spelade in all nätverkstrafik i studion mellan 18:00 och 22:00. Innan du får tillgång till hela inspelningen vill jag se att du kan läsa ett paket.'
    ],
    learn: { title: 'Vad är ett paket?', text: 'All data som skickas i ett nätverk delas upp i små paket. Varje paket har en avsändare (Från), en mottagare (Till), en tid och ett protokoll, alltså vilket "språk" datorerna pratar. Adresserna kallas IP-adresser. Här börjar studions egna datorer på 10.0.0. Alla andra adresser finns ute på internet.' },
    tools: ['paket'], dataset: 'intro',
    questions: [
      { id: 'q1', type: 'text', prompt: 'Vilken IP-adress skickade paket nr 3?', placeholder: 't.ex. 10.0.0.99', check: isIp('10.0.0.12'), feedback: a => (squash(a) === '198.51.100.20' ? 'Det är mottagaren. Vem skickade paketet?' : undefined) },
      { id: 'b1', type: 'text', bonus: true, prompt: 'Paket nr 2 är ett svar. Vilken IP-adress har updates.example enligt det?', placeholder: 'IP-adress', check: isIp('198.51.100.20') }
    ],
    hints: ['Paketlistan har en kolumn som heter Från.', 'Klicka på raden med nr 3 och läs fältet Från i detaljvyn under listan.', 'Svaret är en av studions egna datorer och börjar med 10.0.0.']
  },
  {
    id: 'L1', label: '1', title: 'Byggservern', concept: 'Avsändare och mottagare', minutes: 7,
    briefing: [
      'Materialet som läckte låg på byggservern BUILD-01, som har adressen 10.0.0.5. Jag har plockat ut alla paket till och från den under kvällen.',
      'Ta reda på vilka datorer som hämtade filer från byggservern efter arbetstid. Kolla också om någon av dem har en naturlig förklaring.'
    ],
    learn: { title: 'En anslutning går åt två håll', text: 'Datorn som vill ha en fil skickar en förfrågan till servern, och servern skickar tillbaka filen i många paket. Protokollet SMB används för att dela filer inne på ett kontor. Läs Info-kolumnen: där syns vilken fil som efterfrågades.' },
    tools: ['paket', 'dokument'], dataset: 'byggserver', filterSuggestion: 'ip.dst == 10.0.0.5',
    questions: [
      { id: 'q1', type: 'multi', prompt: 'Vilka datorer hämtade filer från byggservern 10.0.0.5? Markera alla.', options: INTERNAL_OPTIONS, check: isSet(FACTS.buildServerClients), feedback: a => (Array.isArray(a) && a.length === 1 ? 'Det finns fler. Titta i hela listan, inte bara i början.' : undefined) },
      { id: 'b1', type: 'text', bonus: true, prompt: 'Vilken fil hämtade 10.0.0.23?', placeholder: 'filnamn', check: a => squash(a).endsWith('aurora_koncept.zip') },
      { id: 'b2', type: 'choice', bonus: true, prompt: 'En av hämtningarna förklaras av ett schema. Vilken? (Se fliken Dokument.)', options: ['10.0.0.23', '10.0.0.31'], check: isChoice(QA), success: 'QA-nattestet hämtar varje kväll en ny build. Det förklarar 10.0.0.31.' }
    ],
    hints: ['Byggservern är 10.0.0.5. Titta på vilka adresser som står i Från när Till är 10.0.0.5.', 'Skriv ip.dst == 10.0.0.5 i filterrutan för att bara se paket som skickas TILL byggservern.', 'Två olika adresser skickar paket till 10.0.0.5. Den ena gör det 18:30, den andra 19:20.'],
    evidence: [
      { id: 'E-build', kind: 'key', text: '10.0.0.23 hämtade aurora_koncept.zip från byggservern kl. 19:20' },
      { id: 'D-qa', kind: 'decoy', text: '10.0.0.31 hämtade nightly_1116.zip från byggservern kl. 18:30' }
    ]
  },
  {
    id: 'L2', label: '2', title: 'Telefonkatalogen', concept: 'DNS', minutes: 8,
    briefing: [
      'Läckan publicerades 21:05 på forumet leakbay.example, med en länk till fildelningstjänsten fildrop.example. Någon laddade alltså upp materialet dit.',
      'Datorer hittar varandra med IP-adresser, inte med namn. Om någon i studion använde fildrop måste deras dator först ha frågat efter adressen. Nu får du hela kvällens inspelning, 3 497 paket. Använd filtret.'
    ],
    learn: { title: 'DNS: internets telefonkatalog', text: 'Innan en dator kan kontakta fildrop.example frågar den en DNS-server: "Vilken adress har fildrop.example?" och får ett svar med en IP-adress. Både fråga och svar syns i trafiken. Skriv dns i filterrutan för att bara se dem.' },
    tools: ['paket', 'dokument'], dataset: 'kvall', filterSuggestion: 'dns',
    questions: [
      { id: 'q1', type: 'text', prompt: 'Vilken IP-adress har fildrop.example?', placeholder: 'IP-adress', check: isIp(FILEDROP.ip) },
      { id: 'b1', type: 'text', bonus: true, prompt: 'Två datorer i studion frågade efter fildrop.example. Vilken frågade först?', placeholder: 'IP-adress', check: isIp(SUSPECT_IP), feedback: a => (squash(a) === READER_IP ? 'Den frågan kom 21:32, efter att läckan redan var publicerad. Fanns det någon som frågade tidigare?' : undefined), success: '10.0.0.23 frågade 19:41, mer än en timme innan läckan publicerades.' }
    ],
    hints: ['Skriv dns i filterrutan och tryck på Filtrera.', 'Du kan söka på namnet direkt: dns.qry.name == fildrop.example', 'Svaret står i Info-kolumnen: "Svar: fildrop.example har adressen …"'],
    evidence: [
      { id: 'E-dns', kind: 'key', text: '10.0.0.23 frågade efter fildrop.example kl. 19:41:58' },
      { id: 'D-reader', kind: 'decoy', text: '10.0.0.17 frågade efter fildrop.example kl. 21:32:20' }
    ]
  },
  {
    id: 'L3', label: '3', title: 'För många paket', concept: 'Python: variabler och funktioner', minutes: 10,
    briefing: [
      `Nu vet vi adressen till fildrop: ${FILEDROP.ip}. Nästa fråga: hur mycket trafik gick dit?`,
      'Att scrolla igenom 3 500 paket fungerar inte, och riktiga inspelningar har miljontals paket. Därför använder analytiker kod. Du behöver inte kunna Python sedan tidigare. Koden är nästan klar, du behöver bara fylla i en sak.'
    ],
    learn: { title: 'Variabler och funktioner', text: 'paket = ladda("kvall") betyder: läs in inspelningen och spara den i en variabel som heter paket. filtrera(...) är en funktion. Du ger den paketen och ett villkor, och den ger tillbaka de paket som matchar. len() räknar hur många det blev. Text, som IP-adresser, skrivs alltid inom citattecken.' },
    tools: ['python'],
    starterCode: `# Läs in hela kvällens inspelning
paket = ladda("kvall")
print("Paket totalt:", len(paket))

# Behåll bara paketen som skickades TILL fildrop
till_fildrop = filtrera(paket, till="?")
print("Paket till fildrop:", len(till_fildrop))

visa(till_fildrop)
`,
    questions: [
      { id: 'q1', type: 'text', prompt: `Hur många paket skickades till fildrop (${FILEDROP.ip})?`, placeholder: 'antal', check: isNumber(FACTS.packetsToFiledrop), feedback: a => (isNumber(3497)(a) ? 'Det är alla paket i inspelningen. Har du filtrerat på fildrops adress?' : undefined) },
      { id: 'b1', type: 'multi', bonus: true, prompt: 'Vilka av studions datorer skickade paket till fildrop? Markera alla.', options: INTERNAL_OPTIONS, check: isSet([READER_IP, SUSPECT_IP]) }
    ],
    hints: ['Byt ut ? mot fildrops IP-adress. Behåll citattecknen runt den.', `Raden ska se ut så här: till_fildrop = filtrera(paket, till="${FILEDROP.ip}")`, 'Klicka på Kör och läs siffran efter "Paket till fildrop:".'],
    evidence: [{ id: 'I-two', kind: 'info', text: 'Två datorer kontaktade fildrop under kvällen: 10.0.0.23 och 10.0.0.17' }]
  },
  {
    id: 'L4', label: '4', title: 'Vem satt där?', concept: 'DHCP och tid', minutes: 8,
    briefing: [
      'Vi har en IP-adress: 10.0.0.23. Men en IP-adress är inte en dator, och absolut inte en person.',
      'Routern delar ut adresser till datorer när de ansluter, och samma adress kan gå till olika datorer under samma dag. Varje utdelning sparas i DHCP-loggen. Ta reda på vilken dator som hade 10.0.0.23 när uppladdningen skedde.'
    ],
    learn: { title: 'DHCP: lånade adresser', text: 'DHCP fungerar som skåpen på ett gym. När du går hem lämnar du tillbaka nyckeln, och nästa person kan få samma skåp. För att veta vem som hade ett skåp måste du veta exakt när. Det är därför tidsstämplar är så viktiga inom forensik.' },
    tools: ['python', 'dokument'],
    starterCode: `# Sök i DHCP-loggen efter adressen
slå_upp("?")
`,
    questions: [
      { id: 'q1', type: 'choice', prompt: 'Vilken dator hade 10.0.0.23 kl. 19:42, när uppladdningen till fildrop startade?', options: ['LAPTOP-03', 'LAPTOP-09', 'LAPTOP-14', 'QA-02'], check: isChoice('LAPTOP-14'), feedback: a => (text(a) === 'LAPTOP-03' ? 'LAPTOP-03 hade adressen i morse men släppte den 17:31. Vem fick den efter det?' : undefined) },
      { id: 'b1', type: 'choice', bonus: true, prompt: 'Vem är LAPTOP-14 tilldelad enligt inventarielistan? (Se Dokument.)', options: ['A. Lind', 'R. Nilsson', 'K. Holm', 'S. Berg'], check: isChoice('K. Holm'), success: 'Rätt. Men kom ihåg att det inte betyder att K. Holm använde datorn. Den kan ha lånats ut eller stått olåst.' }
    ],
    hints: ['Byt ut ? mot "10.0.0.23" och kör koden.', 'Loggen visar när adressen tilldelades och när den släpptes. Vilket tidsintervall innehåller 19:42?', 'LAPTOP-03 släppte adressen 17:31. Titta på raden efter.'],
    evidence: [
      { id: 'E-dhcp', kind: 'key', text: '10.0.0.23 tilldelades LAPTOP-14 kl. 18:55 och släpptes 22:14' },
      { id: 'D-dhcp', kind: 'decoy', text: '10.0.0.23 tillhörde LAPTOP-03 mellan 08:02 och 17:31' }
    ]
  },
  {
    id: 'L5', label: '5', title: 'Följ anslutningen', concept: 'TCP och tidslinjer', minutes: 8,
    briefing: [
      'Nu ska vi fastställa exakt när uppladdningen skedde. Det behövs i rapporten.',
      'En TCP-anslutning börjar alltid på samma sätt, med en så kallad handskakning. Hitta anslutningen från 10.0.0.23 till fildrop och bygg upp händelseförloppet steg för steg.'
    ],
    learn: { title: 'TCP-handskakningen', text: 'Innan data skickas hälsar datorerna på varandra: SYN ("får jag ansluta?"), SYN, ACK ("ja, välkommen") och ACK ("tack, då kör vi"). När allt är skickat avslutar de med FIN. Varje anslutning har ett eget strömnummer (tcp.stream), så att du kan följa just den anslutningen.' },
    tools: ['paket'], dataset: 'kvall', filterSuggestion: `ip.addr == ${FILEDROP.ip}`,
    questions: [
      { id: 'q1', type: 'order', prompt: 'Lägg händelserna i den ordning de hände.', items: ['DNS-fråga: vilken adress har fildrop.example?', `DNS-svar: ${FILEDROP.ip}`, 'SYN', 'SYN, ACK', 'ACK', 'Client Hello: krypteringen startar', 'Data skickas (Application Data)', 'FIN: anslutningen avslutas'], check: () => false },
      { id: 'q2', type: 'text', prompt: 'Vilken tid skickade 10.0.0.23 sitt SYN-paket till fildrop?', placeholder: 'hh:mm:ss', check: isTime(FACTS.leakSyn), feedback: a => (squash(a).startsWith('19:41') ? 'Det är tiden för namnuppslaget. Själva anslutningen startar lite senare.' : undefined) },
      { id: 'b1', type: 'text', bonus: true, prompt: 'Hur länge pågick anslutningen, från SYN till FIN?', placeholder: 'minuter:sekunder', check: a => durationSeconds(a) === leakDuration, success: `${formatDuration(leakDuration)}, alltså knappt sex minuter.` }
    ],
    hints: [`Filtrera på ip.addr == ${FILEDROP.ip} och se till att ip.src är 10.0.0.23. Prova ip.addr == ${FILEDROP.ip} && ip.addr == 10.0.0.23`, 'Det första paketet i den anslutningen har flaggan SYN. Klicka på ett paket och sedan "Följ anslutningen".', 'Namnuppslaget (DNS) sker alltid före anslutningen. Handskakningen har tre steg.'],
    evidence: [{ id: 'E-tcp', kind: 'key', text: `Anslutningen 10.0.0.23 → fildrop pågick ${FACTS.leakSyn}–${FACTS.leakFin}` }]
  },
  {
    id: 'L6', label: '6', title: 'Hur mycket?', concept: 'Python: loopar', minutes: 12,
    briefing: [
      'Studions jurister kommer att fråga hur mycket data som faktiskt skickades. Vi summerar storleken på alla paket från 10.0.0.23 till fildrop.',
      'Och sedan en sak som stör mig: en annan dator skickade ännu mer data ut ur nätverket i går kväll. Kontrollera den också.'
    ],
    learn: { title: 'Loopar', text: 'En for-loop gör samma sak för varje sak i en lista. for p in uppladdning: betyder "för varje paket p i listan". Raderna under, som har indrag, körs en gång per paket. Varje paket är en dictionary, och p["storlek"] ger paketets storlek i byte.' },
    tools: ['python', 'dokument'],
    starterCode: `paket = ladda("kvall")
uppladdning = filtrera(paket, från="10.0.0.23", till="${FILEDROP.ip}")

totalt = 0
for p in uppladdning:
    totalt = totalt + ___   # vilket fält i paketet är ett antal byte?

print("Skickat till fildrop:", totalt, "byte")
`,
    questions: [
      { id: 'q1', type: 'text', prompt: 'Hur många byte skickade 10.0.0.23 till fildrop?', placeholder: 'antal byte', check: isNumber(FACTS.leakBytes), success: `${formatNumber(FACTS.leakBytes)} byte är ungefär 0,87 MB. Det räcker gott för ett paket med konceptbilder och dokument.` },
      { id: 'b1', type: 'choice', bonus: true, prompt: `MARK-01 (${MARK}) skickade ännu mer till ${VIDEO.name}. Varför pekar vi ändå inte ut den datorn?`, options: ['Uppladdningen var planerad och godkänd: den officiella trailern enligt schemat', 'Trafiken var krypterad, så den kan inte vara farlig', 'Stora överföringar är aldrig misstänkta', 'MARK-01 är en server och kan inte läcka något'], check: isChoice('Uppladdningen var planerad och godkänd: den officiella trailern enligt schemat'), success: 'Precis. Stort betyder inte misstänkt. Jämför alltid med vad som är normalt och planerat.' }
    ],
    hints: ['Det som saknas efter "totalt +" är ett fält i paketet. Titta i verktygslistan under koden.', 'Skriv p["storlek"] i stället för ___', `För att kontrollera MARK-01: ändra från= till "${MARK}" och till= till "${VIDEO.ip}".`],
    evidence: [
      { id: 'E-bytes', kind: 'key', text: `10.0.0.23 skickade ${formatNumber(FACTS.leakBytes)} byte (≈ 0,87 MB) till fildrop` },
      { id: 'D-mark', kind: 'decoy', text: `MARK-01 skickade ${formatNumber(FACTS.markBytes)} byte till video.example mellan 19:00 och 19:25` }
    ]
  },
  {
    id: 'L7', label: '7', title: 'Fallrapporten', concept: 'Bevis eller gissning', minutes: 10,
    briefing: [
      'Dags att lägga fram fallet för studions ledning. Allt du har hittat finns som kort i bevisregistret.',
      'Välj vilken dator du pekar ut, vilka bevis som stödjer det och vilken slutsats bevisen faktiskt räcker till. Ta inte med något som inte hör hit. Försvaret letar efter svaga punkter.'
    ],
    learn: { title: 'Vad kan nätverkstrafik bevisa?', text: 'Ett bevis är något som går att kontrollera i materialet. Nätverkstrafik kan visa vilken dator som skickade data, vart och när. Den kan inte visa vilken person som satt vid tangentbordet, eller exakt vilka filer som fanns i krypterad trafik. En bra rapport säger tydligt vad vi vet och vad vi inte vet.' },
    tools: ['bevis'],
    questions: [{ id: 'q1', type: 'board', prompt: 'Lägg fram fallet.', check: () => false }],
    hints: ['Följ kedjan: hämtning från byggservern, sedan namnuppslag, IP-adress, dator och till sist uppladdningen.', 'Kort som förklaras av ett schema, eller som hände efter publiceringen, stödjer inte anklagelsen.', 'Nätverkstrafik visar datorer, inte personer. Välj slutsatsen som säger vad vi vet och vad som återstår.']
  },
  {
    id: 'B1', label: 'B1', title: 'Manipulerat bevis?', concept: 'Hashvärden', minutes: 8, bonus: true, unlockAfter: 'L4',
    briefing: [
      'Ett allvarligt problem: vi har tre kopior av DHCP-loggen, och flera personer har haft tillgång till dem. Om en kopia har ändrats kan den inte användas som bevis.',
      'Som tur var antecknade IT ett fingeravtryck, en hash, av originalloggen när den säkrades. Kontrollera kopiorna.'
    ],
    learn: { title: 'Hash: filens fingeravtryck', text: 'En hashfunktion som SHA-256 räknar fram ett fingeravtryck av en fil. Ändras ett enda tecken blir fingeravtrycket helt annorlunda. Om hashen av en kopia är samma som originalets vet vi att kopian inte har ändrats. Därför hashar forensiker allt de säkrar.' },
    tools: ['python'],
    starterCode: `print("Original (manifest):", manifest())
print()
print("Kopia 1:", hash_av("dhcp_kopia_1.log"))
print("Kopia 2:", hash_av("dhcp_kopia_2.log"))
print("Kopia 3:", hash_av("dhcp_kopia_3.log"))
`,
    questions: [
      { id: 'q1', type: 'choice', prompt: 'Vilken kopia har ändrats?', options: ['Kopia 1', 'Kopia 2', 'Kopia 3', 'Ingen'], check: isChoice('Kopia 2') },
      { id: 'b1', type: 'choice', bonus: true, prompt: 'Vad har ändrats i den manipulerade kopian? (Tips: print(läs("dhcp_kopia_2.log")))', options: ['En tid har flyttats fram en timme', 'LAPTOP-14 har bytts ut mot LAPTOP-03 kl. 18:55', 'En rad har tagits bort', 'IP-adressen 10.0.0.23 har bytts ut'], check: isChoice('LAPTOP-14 har bytts ut mot LAPTOP-03 kl. 18:55'), success: 'Någon har försökt flytta misstanken till en annan dator. Utan hashen hade det kanske lyckats.' }
    ],
    hints: ['Kör koden och jämför varje kopias hash med manifestets, tecken för tecken. Börja med de första och sista tecknen.', 'Två av kopiorna har exakt samma hash som manifestet.', 'Skriv print(läs("dhcp_kopia_2.log")) och jämför med vad slå_upp visade på nivå 4.']
  },
  {
    id: 'B2', label: 'B2', title: 'Lösenord i klartext', concept: 'HTTP och kryptering', minutes: 6, bonus: true, unlockAfter: 'L2',
    briefing: [
      'När vi gick igenom trafiken hittade vi något som inte har med läckan att göra, men som är nästan lika allvarligt.',
      'Den gamla wikin WIKI-01 (10.0.0.8) använder HTTP utan kryptering. Ta reda på vad det betyder i praktiken.'
    ],
    learn: { title: 'HTTP eller HTTPS', text: 'HTTP skickar allt som vanlig text. Alla som kan se trafiken kan läsa den, precis som du gör nu. HTTPS (HTTP över TLS) krypterar trafiken så att bara mottagaren kan läsa den. Det är därför webbläsaren varnar för sidor utan hänglås.' },
    tools: ['paket'], dataset: 'kvall', filterSuggestion: 'http',
    questions: [
      { id: 'q1', type: 'text', prompt: 'Vilket lösenord skickades till wikin?', placeholder: 'lösenord', check: a => text(a) === FACTS.password, feedback: a => (text(a).toLowerCase() === FACTS.password.toLowerCase() ? 'Nästan. Lösenord skiljer på stora och små bokstäver.' : undefined) },
      { id: 'b1', type: 'choice', bonus: true, prompt: 'Vad bör studion göra?', options: ['Byta till HTTPS och byta lösenordet', 'Byta till ett längre lösenord men behålla HTTP', 'Ingenting, trafiken stannar ju inne i studion'], check: isChoice('Byta till HTTPS och byta lösenordet'), success: 'Ja. Lösenordet måste ses som läckt, och trafiken måste krypteras.' }
    ],
    hints: ['Skriv http i filterrutan.', 'Klicka på paketet med POST /login och titta i detaljvyn.', 'Innehållet ser ut som anvandare=…&losenord=… Lösenordet står efter losenord=.']
  },
  {
    id: 'B3', label: 'B3', title: 'Nya kontakter', concept: 'Egen kod: jämföra med det normala', minutes: 15, bonus: true, unlockAfter: 'L6',
    briefing: [
      'Ett bra sätt att hitta avvikelser är att jämföra med en vanlig dag. Vi har också inspelningen från kvällen innan, den 15 november.',
      'Vilka externa adresser kontaktades på incidentkvällen men inte kvällen innan? Den här uppgiften är för dig som vill skriva mer kod själv.'
    ],
    learn: { title: 'Mängder och villkor', text: 'En set (mängd) är som en lista utan dubbletter. set() skapar en tom mängd och .add(x) lägger till något. x not in mängd är sant om x saknas. text.startswith("10.") är sant om texten börjar med "10.". Med if kan du bestämma att en rad bara ska köras när ett villkor är sant.' },
    tools: ['python'],
    starterCode: `idag = ladda("kvall")
igar = ladda("igar")

# 1. Samla alla adresser som det skickades paket till i går
adresser_igar = set()
for p in igar:
    adresser_igar.add(p["till"])

# 2. Hitta adresser från i dag som är externa (inte börjar med "10.")
#    och som inte fanns med i går
nya = set()
for p in idag:
    pass   # skriv din kod här

print(nya)
`,
    questions: [
      { id: 'q1', type: 'text', prompt: 'Hur många nya externa adresser kontaktades på incidentkvällen?', placeholder: 'antal', check: isNumber(newDestinations().length) },
      { id: 'b1', type: 'text', bonus: true, prompt: 'Vilken av de nya adresserna kontaktades först under kvällen?', placeholder: 'IP-adress', check: a => isIp(FILEDROP.ip)(a) || squash(a) === FILEDROP.name, success: 'Fildrop kontaktades 19:42, långt innan någon besökte forumet 21:31.' }
    ],
    hints: ['Inuti loopen behöver du ett if-villkor med två delar som båda ska vara sanna. Koppla ihop dem med and.', 'Villkoret kan se ut så här: if not p["till"].startswith("10.") and p["till"] not in adresser_igar:', 'Under if-raden, med ytterligare indrag: nya.add(p["till"]). Ta bort raden med pass.']
  }
]

export const MAIN_LEVELS = LEVELS.filter(level => !level.bonus)
export const ALL_EVIDENCE: EvidenceCard[] = LEVELS.flatMap(level => level.evidence ?? [])

/** Deterministic shuffle so the order puzzle looks the same for everyone. */
export function shuffled<T>(items: T[], seed = 7): T[] {
  const copy = [...items]
  let s = seed
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  if (copy.join('|') === items.join('|')) copy.reverse()
  return copy
}

// order questions compare against their own item list
for (const level of LEVELS) for (const q of level.questions) if (q.type === 'order' && q.items) q.check = isOrder(q.items)

export const POINTS = { level: 100, hint: 25, bonus: 50, minimum: 25 }
export const RANKS = [
  { min: 0, title: 'Analytiker under utbildning' },
  { min: 300, title: 'Junioranalytiker' },
  { min: 650, title: 'Analytiker' },
  { min: 1000, title: 'Senioranalytiker' },
  { min: 1300, title: 'Incidentansvarig' }
]
export const rankFor = (points: number) => [...RANKS].reverse().find(rank => points >= rank.min)!.title
