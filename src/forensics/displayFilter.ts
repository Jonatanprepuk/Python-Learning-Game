import type { Packet } from './caseData'

type Predicate = (packet: Packet) => boolean

const FIELDS = 'ip.addr, ip.src, ip.dst, tcp.port, tcp.stream, tcp.len, frame.time och dns.qry.name'

function values(packet: Packet, field: string): (string | number)[] {
  switch (field) {
    case 'ip.addr': return [packet.från, packet.till]
    case 'ip.src': return [packet.från]
    case 'ip.dst': return [packet.till]
    case 'tcp.port': return packet.protokoll === 'DNS' ? [] : [packet.från_port, packet.till_port]
    case 'tcp.stream': return packet.protokoll === 'DNS' ? [] : [packet.ström]
    case 'tcp.len': return packet.protokoll === 'DNS' ? [] : [packet.storlek]
    case 'frame.time': return [packet.tid]
    case 'dns.qry.name': return packet.protokoll === 'DNS' && packet.namn ? [packet.namn] : []
    default: throw new Error(`Fältet ”${field}” finns inte här. Prova ${FIELDS}.`)
  }
}

/**
 * A small Wireshark-style display filter, e.g. `dns`, `ip.addr == 10.0.0.5`,
 * `tcp.stream == 4 && tcp.len > 0`. Parsed by hand — never eval.
 */
export function compileDisplayFilter(input: string): Predicate {
  if (!input.trim()) return () => true
  const tokens: string[] = []
  const lexer = /\s*(&&|\|\||==|!=|>=|<=|[()<>!]|"[^"\n]*"|'[^'\n]*'|[A-Za-z0-9_./:\-]+)/y
  const text = input.trimEnd()
  let offset = 0
  while (offset < text.length) {
    lexer.lastIndex = offset
    const match = lexer.exec(text)
    if (!match) throw new Error(`Filtret går inte att läsa nära ”${text.slice(offset, offset + 12)}”.`)
    tokens.push(match[1]); offset = lexer.lastIndex
  }
  let cursor = 0
  const take = () => tokens[cursor++]

  const atom = (): Predicate => {
    if (tokens[cursor] === '!' || tokens[cursor] === 'not') { take(); const inner = atom(); return p => !inner(p) }
    if (tokens[cursor] === '(') {
      take(); const test = or()
      if (take() !== ')') throw new Error('En avslutande parentes ) saknas.')
      return test
    }
    const field = take()
    if (!field) throw new Error('Filtret slutar för tidigt. Saknas ett villkor?')
    const word = field.toLowerCase()
    if (['tcp', 'tls', 'dns', 'http', 'smb', 'ip', 'udp'].includes(word)) {
      return p => word === 'ip' || (word === 'tcp' ? p.protokoll !== 'DNS' : word === 'udp' ? p.protokoll === 'DNS' : p.protokoll.toLowerCase() === word)
    }
    values({ från: '', till: '', protokoll: 'TCP' } as Packet, field)
    const op = take()
    if (!['==', '!=', '>', '>=', '<', '<='].includes(op)) throw new Error('Använd en jämförelse, till exempel ip.addr == 10.0.0.5')
    const raw = take()
    if (raw === undefined || ['&&', '||', ')'].includes(raw)) throw new Error('Jämförelsen saknar ett värde efter ' + op)
    const value = raw.replace(/^['"]|['"]$/g, '')
    const numeric = ['tcp.port', 'tcp.stream', 'tcp.len'].includes(field)
    if (numeric && !/^\d+$/.test(value)) throw new Error(`${field} jämförs med ett heltal.`)
    const right: string | number = numeric ? Number(value) : field === 'frame.time' && /^\d\d:\d\d$/.test(value) ? `${value}:00` : value
    const test = (item: string | number) => {
      if (op === '==' || op === '!=') return item === right
      if (op === '>') return item > right
      if (op === '>=') return item >= right
      if (op === '<') return item < right
      return item <= right
    }
    return p => {
      const list = values(p, field)
      return op === '!=' ? list.length > 0 && !list.some(test) : list.some(test)
    }
  }
  const and = (): Predicate => {
    let left = atom()
    while (['&&', 'and'].includes(tokens[cursor])) { take(); const right = atom(); const previous = left; left = p => previous(p) && right(p) }
    return left
  }
  const or = (): Predicate => {
    let left = and()
    while (['||', 'or'].includes(tokens[cursor])) { take(); const right = and(); const previous = left; left = p => previous(p) || right(p) }
    return left
  }
  const predicate = or()
  if (cursor !== tokens.length) throw new Error('Koppla ihop flera villkor med && (och) eller || (eller).')
  return predicate
}
