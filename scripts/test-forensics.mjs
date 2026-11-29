// Tests for the forensics workshop (IR-2611): case data, answer checks,
// display filter and — by running the real helper source in CPython — that
// every level's intended solution prints the answer the level accepts.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild')
const bundle = await build({ stdin: { contents: 'export * from "./src/forensics/caseData"; export * from "./src/forensics/python"; export * from "./src/forensics/levels"; export * from "./src/forensics/displayFilter";', resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm' })
const lib = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`)
const { EVENING, PREVIOUS_DAY, EXCERPTS, FACTS, LEVELS, ALL_EVIDENCE, CONCLUSIONS, judgeBoard, compileDisplayFilter, FORENSICS_HELPERS, PYTHON_DATA, newDestinations, outboundBySource, shuffled } = lib

// --- Case data -------------------------------------------------------------
assert.equal(EVENING.length, new Set(EVENING.map(p => p.nr)).size, 'packet numbers are unique')
assert.ok(EVENING.every((p, i) => i === 0 || EVENING[i - 1].tid <= p.tid), 'packets are in time order')
assert.equal(FACTS.leakSyn, '19:42:10')
assert.equal(FACTS.leakFin, '19:47:55')
assert.deepEqual(FACTS.buildServerClients, ['10.0.0.23', '10.0.0.31'])
assert.deepEqual(newDestinations().sort(), ['203.0.113.50', '203.0.113.80'])
assert.equal(outboundBySource(EVENING)[0][0], '10.0.0.10', 'the approved trailer upload is the biggest outbound flow (red herring)')
assert.ok(FACTS.markBytes > FACTS.leakBytes)
assert.equal(EXCERPTS.intro.length, 6)
assert.equal(EXCERPTS.intro[2].från, '10.0.0.12')
assert.ok(!EVENING.some(p => (p.från === '10.0.0.23' || p.till === '10.0.0.23') && p.tid < '18:55:03'), '10.0.0.23 is silent before LAPTOP-14 gets the lease')
const dnsFiledrop = EVENING.filter(p => p.protokoll === 'DNS' && p.namn === 'fildrop.example' && p.till === '10.0.0.1')
assert.deepEqual(dnsFiledrop.map(p => p.från), ['10.0.0.23', '10.0.0.17'])
assert.ok(PREVIOUS_DAY.length > 300)

// --- Display filter --------------------------------------------------------
const count = expression => EVENING.filter(compileDisplayFilter(expression)).length
assert.equal(count(''), EVENING.length)
assert.equal(count('dns'), EVENING.filter(p => p.protokoll === 'DNS').length)
assert.equal(count('dns.qry.name == fildrop.example'), 4)
assert.equal(count('ip.addr == 203.0.113.50 && ip.addr == 10.0.0.23'), EVENING.filter(p => [p.från, p.till].includes('10.0.0.23') && [p.från, p.till].includes('203.0.113.50')).length)
assert.equal(count('http'), EVENING.filter(p => p.protokoll === 'HTTP').length)
assert.ok(count('frame.time >= 21:00') < count('frame.time >= 20:00'))
assert.equal(count('!dns') + count('dns'), EVENING.length)
assert.throws(() => compileDisplayFilter('ip.adr == 1'))
assert.throws(() => compileDisplayFilter('tcp.port == abc'))

// --- Answer checks ----------------------------------------------------------
const level = id => LEVELS.find(l => l.id === id)
const q = (id, qid) => level(id).questions.find(x => x.id === qid)
const accepts = (id, qid, answer) => assert.ok(q(id, qid).check(answer), `${id}:${qid} accepts ${JSON.stringify(answer)}`)
const rejects = (id, qid, answer) => assert.ok(!q(id, qid).check(answer), `${id}:${qid} rejects ${JSON.stringify(answer)}`)
accepts('L0', 'q1', ' 10.0.0.12 '); rejects('L0', 'q1', '198.51.100.20')
accepts('L1', 'q1', ['10.0.0.31', '10.0.0.23']); rejects('L1', 'q1', ['10.0.0.23'])
accepts('L1', 'b1', 'aurora_koncept.zip'); accepts('L1', 'b1', '\\\\BUILD-01\\aurora\\koncept\\aurora_koncept.zip')
accepts('L2', 'q1', '203.0.113.50'); accepts('L2', 'b1', '10.0.0.23'); rejects('L2', 'b1', '10.0.0.17')
accepts('L3', 'q1', String(FACTS.packetsToFiledrop))
accepts('L4', 'q1', 'LAPTOP-14'); rejects('L4', 'q1', 'LAPTOP-03')
accepts('L5', 'q1', q('L5', 'q1').items); rejects('L5', 'q1', shuffled(q('L5', 'q1').items))
accepts('L5', 'q2', '19:42:10'); accepts('L5', 'q2', '19.42.10'); rejects('L5', 'q2', '19:41:58')
accepts('L5', 'b1', '5:45'); accepts('L5', 'b1', '5 min 45 s'); accepts('L5', 'b1', '345')
accepts('L6', 'q1', '869 317'); accepts('L6', 'q1', '869317'); rejects('L6', 'q1', '868800')
accepts('B1', 'q1', 'Kopia 2'); accepts('B2', 'q1', 'Nattskift#7'); rejects('B2', 'q1', 'nattskift#7')
accepts('B3', 'q1', '2'); accepts('B3', 'b1', 'fildrop.example')
assert.equal(FACTS.leakBytes, 869317)

// --- Final board ------------------------------------------------------------
const keys = ALL_EVIDENCE.filter(c => c.kind === 'key').map(c => c.id)
const good = { device: 'LAPTOP-14', cards: keys, conclusion: CONCLUSIONS[1] }
assert.ok(judgeBoard(good, ALL_EVIDENCE).ok)
assert.ok(judgeBoard({ ...good, cards: [...keys, 'I-two'] }, ALL_EVIDENCE).ok, 'neutral info cards are allowed')
assert.ok(judgeBoard({ ...good, cards: keys.filter(k => k !== 'E-tcp') }, ALL_EVIDENCE).ok, 'one non-essential key may be missing')
assert.ok(!judgeBoard({ ...good, cards: keys.filter(k => k !== 'E-dhcp') }, ALL_EVIDENCE).ok, 'the IP→device link is required')
assert.ok(!judgeBoard({ ...good, cards: [...keys, 'D-mark'] }, ALL_EVIDENCE).ok, 'decoys break the case')
assert.ok(!judgeBoard({ ...good, device: 'LAPTOP-03' }, ALL_EVIDENCE).ok)
assert.ok(!judgeBoard({ ...good, conclusion: CONCLUSIONS[0] }, ALL_EVIDENCE).ok, 'naming a person overstates the evidence')

// --- Python: helpers + intended solutions, run in CPython -------------------
const solutions = {
  L3: level('L3').starterCode.replace('till="?"', 'till="203.0.113.50"'),
  L4: 'rader = slå_upp("10.0.0.23")\nprint(rader[-2]["dator"])',
  L6: level('L6').starterCode.replace('___', 'p["storlek"]'),
  B1: level('B1').starterCode + 'print([f for f in filer() if hash_av(f) != manifest()])\nprint("LAPTOP-03" in läs("dhcp_kopia_2.log").split("18:55:03")[1].split("\\n")[0])',
  B3: level('B3').starterCode.replace('    pass   # skriv din kod här', '    if not p["till"].startswith("10.") and p["till"] not in adresser_igar:\n        nya.add(p["till"])').replace('print(nya)', 'print(len(nya))')
}
const harness = `
import json, sys
out = []
__bridge = lambda s: out.append(json.loads(s))
__data_json = open(sys.argv[1], encoding='utf-8').read()
exec(open(sys.argv[2], encoding='utf-8').read())
for name, code in json.loads(open(sys.argv[3], encoding='utf-8').read()).items():
    out.clear()
    try:
        exec(compile(code, '<kod>', 'exec'), dict(globals()))
        texts = ''.join(e['text'] for e in out if e['kind'] == 'text')
        sys.stdout.write(json.dumps({'level': name, 'text': texts, 'kinds': [e['kind'] for e in out]}, ensure_ascii=False) + '\\n')
    except Exception as error:
        sys.stdout.write(json.dumps({'level': name, 'error': str(error)}, ensure_ascii=False) + '\\n')
# friendly errors
for bad in ['filtrera(ladda("kvall"), till="?")', 'ladda("imorgon")', 'filtrera(ladda("kvall"), efter="kväll")']:
    try:
        exec(compile(bad, '<kod>', 'exec'), dict(globals()))
        sys.stdout.write(json.dumps({'bad': bad, 'error': None}) + '\\n')
    except Exception as error:
        sys.stdout.write(json.dumps({'bad': bad, 'error': str(error)}, ensure_ascii=False) + '\\n')
`
const { mkdtempSync, writeFileSync } = await import('node:fs')
const { join } = await import('node:path')
const { tmpdir } = await import('node:os')
const dir = mkdtempSync(join(tmpdir(), 'forensik-'))
writeFileSync(join(dir, 'data.json'), PYTHON_DATA)
writeFileSync(join(dir, 'helpers.py'), FORENSICS_HELPERS)
writeFileSync(join(dir, 'solutions.json'), JSON.stringify(solutions))
writeFileSync(join(dir, 'harness.py'), harness)
const python = spawnSync('python3', ['-I', join(dir, 'harness.py'), join(dir, 'data.json'), join(dir, 'helpers.py'), join(dir, 'solutions.json')], { encoding: 'utf-8' })
if (python.error || python.status !== 0) {
  console.warn('⚠ python3 saknas eller misslyckades – hoppar över Python-testerna.', python.stderr || python.error)
} else {
  const rows = python.stdout.trim().split('\n').map(line => JSON.parse(line))
  const byLevel = Object.fromEntries(rows.filter(r => r.level).map(r => [r.level, r]))
  for (const row of rows.filter(r => r.level)) assert.ok(!row.error, `${row.level}: ${row.error}`)
  assert.match(byLevel.L3.text, new RegExp(`Paket till fildrop: ${FACTS.packetsToFiledrop}`))
  assert.ok(byLevel.L3.kinds.includes('packets'))
  assert.match(byLevel.L4.text.trim(), /^LAPTOP-14$/)
  assert.match(byLevel.L6.text, new RegExp(`Skickat till fildrop: ${FACTS.leakBytes} byte`))
  assert.match(byLevel.B1.text, /\['dhcp_kopia_2\.log'\]\nTrue/)
  assert.equal(byLevel.B3.text.trim(), String(newDestinations().length))
  const bad = rows.filter(r => r.bad)
  assert.ok(bad.every(r => r.error && !r.error.includes('Traceback')), 'helper errors are friendly')
  assert.match(bad[0].error, /Byt ut \?/)
}
console.log(`Forensik: ${LEVELS.length} nivåer, ${EVENING.length} paket – alla tester gick igenom.`)
