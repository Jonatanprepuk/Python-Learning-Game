/**
 * Incident IR-2611 — Ljusfall Studios.
 *
 * All traffic is synthetic and generated deterministically, so every answer in
 * levels.ts can be derived from (and tested against) this data. Addresses use
 * the private 10.0.0.0/24 range internally and the documentation ranges
 * (RFC 5737) externally, so nothing here points at a real host.
 */

export type Protocol = 'TCP' | 'TLS' | 'DNS' | 'HTTP' | 'SMB'

export interface Packet {
  nr: number
  tid: string
  från: string
  till: string
  från_port: number
  till_port: number
  protokoll: Protocol
  storlek: number
  flaggor: string
  ström: number
  info: string
  namn?: string
  svar?: string
  data?: string
}

export interface DhcpRecord { tid: string; händelse: string; ip: string; dator: string }
export interface Capture { id: string; label: string; date: string; packets: Packet[] }

export const STUDIO = 'Ljusfall Studios'
export const CASE_ID = 'IR-2611'
export const INCIDENT_DATE = '16 november 2026'

export const LEAK_SITE = { name: 'leakbay.example', ip: '203.0.113.80' }
export const FILEDROP = { name: 'fildrop.example', ip: '203.0.113.50' }
export const VIDEO = { name: 'video.example', ip: '198.51.100.60' }
export const UPDATES = { name: 'updates.example', ip: '198.51.100.20' }
const NEWS = { name: 'nyheter.example', ip: '192.0.2.44' }
const MAIL = { name: 'mail.example', ip: '192.0.2.30' }
const CHAT = { name: 'chat.example', ip: '192.0.2.71' }
const EXTERNAL = [LEAK_SITE, FILEDROP, VIDEO, UPDATES, NEWS, MAIL, CHAT]

export const ROUTER = '10.0.0.1'
export const BUILD = '10.0.0.5'
export const WIKI = '10.0.0.8'
export const MARK = '10.0.0.10'
export const SUSPECT_IP = '10.0.0.23'
export const QA = '10.0.0.31'
export const READER_IP = '10.0.0.17'
export const UPDATER_IP = '10.0.0.12'

/** Static addresses, shown in the “network map” document. */
export const STATIC_HOSTS = [
  { ip: ROUTER, dator: 'ROUTER', roll: 'Router och DNS-server. Alla namnuppslag går hit.' },
  { ip: BUILD, dator: 'BUILD-01', roll: 'Byggserver. Lagrar allt material för det hemliga spelet Projekt Aurora.' },
  { ip: WIKI, dator: 'WIKI-01', roll: 'Gammal intern wiki. Ska ersättas.' },
  { ip: MARK, dator: 'MARK-01', roll: 'Marknadsavdelningens dator för trailers och sociala medier.' },
  { ip: QA, dator: 'QA-02', roll: 'Testdator för QA (kvalitetstestning).' }
]

/** Asset register: who a device is assigned to. Not the same as who used it. */
export const ASSETS = [
  { dator: 'LAPTOP-03', tilldelad: 'A. Lind', avdelning: 'Grafik' },
  { dator: 'LAPTOP-09', tilldelad: 'R. Nilsson', avdelning: 'Ljud' },
  { dator: 'LAPTOP-12', tilldelad: 'S. Berg', avdelning: 'Programmering' },
  { dator: 'LAPTOP-14', tilldelad: 'K. Holm', avdelning: 'QA (konsult)' },
  { dator: 'QA-02', tilldelad: 'QA-teamet', avdelning: 'QA' },
  { dator: 'MARK-01', tilldelad: 'Marknad', avdelning: 'Marknad' }
]

export const SCHEDULE = [
  { tid: '18:00–23:00', vad: 'QA-nattest. QA-02 hämtar kvällens build från BUILD-01 och kör automatiska tester.' },
  { tid: '19:00–19:30', vad: 'Marknad laddar upp den officiella teaser-trailern till video.example från MARK-01 (godkänd av ledningen).' },
  { tid: '18:00–22:00', vad: 'IT spelar in all nätverkstrafik (planerad felsökning av wifi). Inspelningen blev avgörande för utredningen.' }
]

export const INCIDENT_TIMELINE = [
  { tid: '21:05', vad: 'Konceptbilder och story-dokument från Projekt Aurora publiceras på forumet leakbay.example, med en länk till fildelningstjänsten fildrop.example.' },
  { tid: '21:40', vad: 'En anställd upptäcker inlägget och larmar IT.' },
  { tid: '22:00', vad: 'IT stoppar inspelningen och kontaktar incidentteamet.' }
]

export const DHCP_LOG: DhcpRecord[] = [
  { tid: '08:02:14', händelse: 'Tilldelad', ip: SUSPECT_IP, dator: 'LAPTOP-03' },
  { tid: '08:15:40', händelse: 'Tilldelad', ip: READER_IP, dator: 'LAPTOP-09' },
  { tid: '08:31:02', händelse: 'Tilldelad', ip: UPDATER_IP, dator: 'LAPTOP-12' },
  { tid: '09:12:55', händelse: 'Tilldelad', ip: '10.0.0.41', dator: 'LAPTOP-14' },
  { tid: '16:45:10', händelse: 'Släppt', ip: '10.0.0.41', dator: 'LAPTOP-14' },
  { tid: '17:31:27', händelse: 'Släppt', ip: SUSPECT_IP, dator: 'LAPTOP-03' },
  { tid: '18:55:03', händelse: 'Tilldelad', ip: SUSPECT_IP, dator: 'LAPTOP-14' },
  { tid: '22:14:48', händelse: 'Släppt', ip: SUSPECT_IP, dator: 'LAPTOP-14' }
]

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s
export function clock(seconds: number) {
  const whole = Math.floor(seconds)
  return [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60].map(n => String(n).padStart(2, '0')).join(':')
}

type Raw = Omit<Packet, 'nr' | 'tid'> & { t: number }

class Recorder {
  raw: Raw[] = []
  stream = 0
  random: () => number
  constructor(seed: number) { this.random = rng(seed) }

  push(t: number, p: Omit<Raw, 't' | 'ström' | 'flaggor'> & { ström?: number; flaggor?: string }) {
    this.raw.push({ ström: 0, flaggor: '', ...p, t })
  }

  dns(t: number, host: string, target: { name: string; ip: string }) {
    const port = 50000 + Math.floor(this.random() * 15000)
    this.push(t, { från: host, till: ROUTER, från_port: port, till_port: 53, protokoll: 'DNS', storlek: 17 + target.name.length, info: `Fråga: vilken adress har ${target.name}?`, namn: target.name })
    this.push(t + 0.012, { från: ROUTER, till: host, från_port: 53, till_port: port, protokoll: 'DNS', storlek: 33 + target.name.length, info: `Svar: ${target.name} har adressen ${target.ip}`, namn: target.name, svar: target.ip })
  }

  /**
   * One complete TCP conversation: handshake, optional TLS hello, data in
   * either direction (with ACKs from the receiver), and a FIN teardown.
   */
  session(o: {
    start: number; src: string; dst: string; dport: number; proto: 'TLS' | 'SMB' | 'HTTP'; duration: number
    sni?: string; up?: number; upSize?: number; down?: number; requestInfo?: string; responseInfo?: string; requestData?: string
  }) {
    const stream = ++this.stream
    const sport = 49152 + Math.floor(this.random() * 16000)
    const base = { ström: stream }
    const out = (t: number, protokoll: Protocol, storlek: number, flaggor: string, info: string, extra: Partial<Raw> = {}) =>
      this.push(t, { ...base, från: o.src, till: o.dst, från_port: sport, till_port: o.dport, protokoll, storlek, flaggor, info, ...extra })
    const back = (t: number, protokoll: Protocol, storlek: number, flaggor: string, info: string) =>
      this.push(t, { ...base, från: o.dst, till: o.src, från_port: o.dport, till_port: sport, protokoll, storlek, flaggor, info })

    out(o.start, 'TCP', 0, 'SYN', 'SYN – vill starta en anslutning')
    back(o.start + 0.021, 'TCP', 0, 'SYN, ACK', 'SYN, ACK – svarar ja')
    out(o.start + 0.043, 'TCP', 0, 'ACK', 'ACK – anslutningen är öppen')
    let t = o.start + 0.1
    if (o.proto === 'TLS') {
      out(t, 'TLS', 517, 'PSH, ACK', `Client Hello (servernamn: ${o.sni})`, { namn: o.sni })
      back(t + 0.03, 'TLS', 1362, 'PSH, ACK', 'Server Hello – krypteringen är igång')
      t += 0.2
    } else if (o.requestInfo) {
      out(t, o.proto, o.requestData ? o.requestData.length + 120 : 180, 'PSH, ACK', o.requestInfo, o.requestData ? { data: o.requestData } : {})
      t += 0.05
    }
    const up = o.up ?? 0
    const down = o.down ?? 0
    const total = up + down
    const end = o.start + o.duration
    const step = total ? (end - 0.5 - t) / total : 0
    let sentUp = 0
    let sentDown = 0
    const dataInfo = o.proto === 'TLS' ? 'Application Data (krypterat)' : o.proto === 'SMB' ? 'SMB2 Read Response – fildata' : 'HTTP-data'
    for (let i = 0; i < total; i++) {
      const goingUp = up && (!down || (sentUp / up <= sentDown / down))
      const tt = t + i * step
      if (goingUp) {
        sentUp++
        out(tt, o.proto, o.upSize ?? 1448, 'PSH, ACK', dataInfo)
        if (sentUp % 10 === 0) back(tt + step * 0.4, 'TCP', 0, 'ACK', 'ACK – tog emot data')
      } else {
        sentDown++
        back(tt, o.proto, 1448, 'PSH, ACK', o.responseInfo && sentDown === 1 ? o.responseInfo : dataInfo)
        if (sentDown % 10 === 0) out(tt + step * 0.4, 'TCP', 0, 'ACK', 'ACK – tog emot data')
      }
    }
    out(end, 'TCP', 0, 'FIN, ACK', 'FIN – vill avsluta anslutningen')
    back(end + 0.02, 'TCP', 0, 'FIN, ACK', 'FIN – avslutar också')
    out(end + 0.04, 'TCP', 0, 'ACK', 'ACK – anslutningen är stängd')
  }

  browse(start: number, host: string, target: { name: string; ip: string }, size = 6) {
    this.dns(start, host, target)
    this.session({ start: start + 0.4, src: host, dst: target.ip, dport: 443, proto: 'TLS', sni: target.name, duration: 2 + this.random() * 6, up: 2, upSize: 300 + Math.floor(this.random() * 200), down: size })
  }

  finish(): Packet[] {
    return this.raw
      .sort((a, b) => a.t - b.t)
      .map(({ t, från, till, protokoll, storlek, info, ...rest }, index) => ({ nr: index + 1, tid: clock(t), från, till, protokoll, storlek, info, ...rest }))
  }
}

function eveningCapture(): Packet[] {
  const r = new Recorder(2611)
  // Ordinary browsing throughout the evening, by everyone who is online.
  const everyday = [NEWS, MAIL, CHAT]
  const people = [UPDATER_IP, READER_IP, QA, MARK]
  for (let minute = 2; minute < 238; minute += 7) {
    const host = people[Math.floor(r.random() * people.length)]
    r.browse(at(18, 0) + minute * 60 + r.random() * 50, host, everyday[Math.floor(r.random() * everyday.length)], 3 + Math.floor(r.random() * 8))
  }
  // LAPTOP-14 joins at 18:55 and browses a little before and after.
  r.browse(at(19, 2, 11), SUSPECT_IP, MAIL, 5)
  r.browse(at(19, 11, 40), SUSPECT_IP, CHAT, 4)
  r.browse(at(20, 3, 18), SUSPECT_IP, NEWS, 7)

  // A large *download* of a game update — big, but inbound and harmless.
  r.dns(at(18, 9, 51), UPDATER_IP, UPDATES)
  r.session({ start: at(18, 10, 2), src: UPDATER_IP, dst: UPDATES.ip, dport: 443, proto: 'TLS', sni: UPDATES.name, duration: 420, up: 4, upSize: 410, down: 380 })

  // QA night test fetches the nightly build (scheduled).
  r.session({ start: at(18, 30, 4), src: QA, dst: BUILD, dport: 445, proto: 'SMB', duration: 70, requestInfo: 'SMB2 Read Request: \\\\BUILD-01\\aurora\\builds\\nightly_1116.zip', down: 90, responseInfo: 'SMB2 Read Response – början på nightly_1116.zip' })

  // Marketing uploads the approved teaser trailer (scheduled) — the largest outbound flow.
  r.dns(at(19, 0, 5), MARK, VIDEO)
  r.session({ start: at(19, 0, 31), src: MARK, dst: VIDEO.ip, dport: 443, proto: 'TLS', sni: VIDEO.name, duration: 1470, up: 1150, down: 3 })

  // The suspect device copies concept material from the build server …
  r.session({ start: at(19, 20, 4), src: SUSPECT_IP, dst: BUILD, dport: 445, proto: 'SMB', duration: 38, requestInfo: 'SMB2 Read Request: \\\\BUILD-01\\aurora\\koncept\\aurora_koncept.zip', down: 60, responseInfo: 'SMB2 Read Response – början på aurora_koncept.zip' })
  // … looks up the file sharing service …
  r.dns(at(19, 41, 58), SUSPECT_IP, FILEDROP)
  // … and uploads to it.
  r.session({ start: at(19, 42, 10), src: SUSPECT_IP, dst: FILEDROP.ip, dport: 443, proto: 'TLS', sni: FILEDROP.name, duration: 345, up: 600, down: 2 })

  // Plaintext login to the old wiki (bonus level).
  r.session({ start: at(20, 14, 30), src: QA, dst: WIKI, dport: 80, proto: 'HTTP', duration: 3, requestInfo: 'POST /login HTTP/1.1', requestData: 'anvandare=qa02&losenord=Nattskift#7', down: 3, responseInfo: 'HTTP/1.1 302 Found – inloggad' })

  // After the leak is published (21:05) a curious colleague reads the forum and downloads the files.
  r.dns(at(21, 31, 12), READER_IP, LEAK_SITE)
  r.session({ start: at(21, 31, 13), src: READER_IP, dst: LEAK_SITE.ip, dport: 443, proto: 'TLS', sni: LEAK_SITE.name, duration: 40, up: 4, upSize: 380, down: 30 })
  r.dns(at(21, 32, 20), READER_IP, FILEDROP)
  r.session({ start: at(21, 32, 21), src: READER_IP, dst: FILEDROP.ip, dport: 443, proto: 'TLS', sni: FILEDROP.name, duration: 50, up: 6, upSize: 420, down: 160 })
  return r.finish()
}

function previousDayCapture(): Packet[] {
  const r = new Recorder(1511)
  const everyday = [NEWS, MAIL, CHAT]
  const people = [UPDATER_IP, READER_IP, QA, MARK, '10.0.0.41']
  for (let minute = 3; minute < 238; minute += 9) {
    const host = people[Math.floor(r.random() * people.length)]
    r.browse(at(18, 0) + minute * 60 + r.random() * 50, host, everyday[Math.floor(r.random() * everyday.length)], 3 + Math.floor(r.random() * 8))
  }
  r.dns(at(18, 40, 2), UPDATER_IP, UPDATES)
  r.session({ start: at(18, 40, 9), src: UPDATER_IP, dst: UPDATES.ip, dport: 443, proto: 'TLS', sni: UPDATES.name, duration: 60, up: 3, upSize: 400, down: 40 })
  r.session({ start: at(18, 31, 0), src: QA, dst: BUILD, dport: 445, proto: 'SMB', duration: 60, requestInfo: 'SMB2 Read Request: \\\\BUILD-01\\aurora\\builds\\nightly_1115.zip', down: 80 })
  r.dns(at(19, 5, 0), MARK, VIDEO)
  r.session({ start: at(19, 5, 10), src: MARK, dst: VIDEO.ip, dport: 443, proto: 'TLS', sni: VIDEO.name, duration: 300, up: 150, down: 3 })
  return r.finish()
}

export const EVENING = eveningCapture()
export const PREVIOUS_DAY = previousDayCapture()

export const CAPTURES: Record<string, Capture> = {
  kvall: { id: 'kvall', label: 'kvall.pcap · 16 nov 18:00–22:00', date: '2026-11-16', packets: EVENING },
  igar: { id: 'igar', label: 'igar.pcap · 15 nov 18:00–22:00', date: '2026-11-15', packets: PREVIOUS_DAY }
}

/** Small, focused excerpts used by the early levels so beginners aren't flooded. */
export const EXCERPTS: Record<string, Packet[]> = {
  intro: renumber(introExcerpt()),
  byggserver: renumber(EVENING.filter(p => p.från === BUILD || p.till === BUILD))
}

function introExcerpt() {
  const dns = EVENING.filter(p => p.protokoll === 'DNS' && p.namn === UPDATES.name).slice(0, 2)
  const syn = EVENING.find(p => p.från === UPDATER_IP && p.till === UPDATES.ip && p.flaggor === 'SYN')!
  return [...dns, ...EVENING.filter(p => p.ström === syn.ström).slice(0, 4)]
}

function renumber(packets: Packet[]) { return packets.map((p, i) => ({ ...p, nr: i + 1 })) }

// ---------------------------------------------------------------------------
// Files for the integrity (hash) bonus level
// ---------------------------------------------------------------------------

const dhcpText = (rows: DhcpRecord[]) => rows.map(r => `${r.tid} ${r.händelse.padEnd(9)} ${r.ip.padEnd(10)} ${r.dator}`).join('\n') + '\n'
export const ORIGINAL_DHCP_FILE = dhcpText(DHCP_LOG)
const tampered = dhcpText(DHCP_LOG.map(r => (r.tid === '18:55:03' ? { ...r, dator: 'LAPTOP-03' } : r)))
export const LOG_FILES: Record<string, string> = {
  'dhcp_kopia_1.log': ORIGINAL_DHCP_FILE,
  'dhcp_kopia_2.log': tampered,
  'dhcp_kopia_3.log': ORIGINAL_DHCP_FILE
}

// ---------------------------------------------------------------------------
// Derived facts (used by levels.ts and the tests)
// ---------------------------------------------------------------------------

export const isInternal = (ip: string) => ip.startsWith('10.')
export const hostName = (ip: string) => EXTERNAL.find(e => e.ip === ip)?.name

export function bytesFrom(packets: Packet[], src: string, dst: string) {
  return packets.filter(p => p.från === src && p.till === dst).reduce((sum, p) => sum + p.storlek, 0)
}

export function outboundBySource(packets: Packet[]) {
  const totals = new Map<string, number>()
  for (const p of packets) if (isInternal(p.från) && !isInternal(p.till)) totals.set(p.från, (totals.get(p.från) ?? 0) + p.storlek)
  return [...totals.entries()].sort((a, b) => b[1] - a[1])
}

export function newDestinations() {
  const external = (packets: Packet[]) => new Set(packets.filter(p => isInternal(p.från) && !isInternal(p.till)).map(p => p.till))
  const before = external(PREVIOUS_DAY)
  return [...external(EVENING)].filter(ip => !before.has(ip))
}

export const FACTS = {
  leakSyn: EVENING.find(p => p.från === SUSPECT_IP && p.till === FILEDROP.ip && p.flaggor === 'SYN')!.tid,
  leakFin: EVENING.find(p => p.från === SUSPECT_IP && p.till === FILEDROP.ip && p.flaggor === 'FIN, ACK')!.tid,
  leakBytes: bytesFrom(EVENING, SUSPECT_IP, FILEDROP.ip),
  markBytes: bytesFrom(EVENING, MARK, VIDEO.ip),
  packetsToFiledrop: EVENING.filter(p => p.till === FILEDROP.ip).length,
  buildServerClients: [...new Set(EXCERPTS.byggserver.filter(p => p.till === BUILD).map(p => p.från))].sort(),
  password: 'Nattskift#7'
}
