import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild')
const bundle = await build({
  stdin: {
    contents: `export * from './src/levels/levels'
      export * from './src/engine/pyBootstrap'
      export * from './src/ui/ObjectWorkshopPanel'
      export { createElement } from 'react'
      export { renderToStaticMarkup } from 'react-dom/server'`,
    resolveDir: process.cwd()
  },
  loader: { '.css': 'empty' }, jsx: 'automatic', bundle: true, write: false,
  platform: 'node', format: 'cjs', define: { 'import.meta.url': '"file:///unused-worker"', 'process.env.NODE_ENV': '"production"' }
})
const api = {}
new Function('module', 'require', bundle.outputFiles[0].text)(api, require)
const { LEVELS, buildSource, buildTestSource, SNAPSHOT_SOURCE, ObjectWorkshopPanel, createElement, renderToStaticMarkup } = api.exports
const levels = LEVELS.filter(l => l.world === 'autonoma-system')
assert.equal(new Set(LEVELS.map(l => l.id)).size, LEVELS.length)
assert.equal(levels.length, 12)

const robot = 'class Robot:\n    def __init__(self, name):\n        self.name = name'
const solutions = [
  robot,
  robot + '\nbot = Robot("Åsa")\nlabel = bot.name',
  levels[2].starterCode.replace('pass', 'self.title = title\n        self.pages = pages') + 'book = Book("Sol", 42)',
  levels[3].starterCode.replace('pass','self.score += 1') + 'home.goal()\naway.goal()\nhome.goal()',
  levels[4].starterCode.replace('# Lägg till rundans poäng.', 'self.score += points') + 'player.add(14)\nplayer.add(11)',
  levels[5].starterCode.replace('pass','return self.capacity - self.sold'),
  levels[6].starterCode.replace('pass','if 0 < n <= self.remaining():\n            self.sold += n\n            return True\n        return False'),
  levels[7].starterCode.replace('pass','if self.energy > 0:\n            self.energy -= 1\n            self.position += 1') + 'for _ in range(4): vega.step()\nfor _ in range(2): mio.step()',
  levels[8].starterCode.replace('# Definiera __str__ här.', 'def __str__(self):\n        return f"{self.title} ({self.pages} sidor)"'),
  `class Bag:
    def __init__(self):
        self.items = []
    def pack(self, item):
        self.items.append(item)
red, blue = Bag(), Bag()
red.pack("karta")
red.pack("vatten")
blue.pack("äpple")`,
  levels[10].starterCode.replace('pass','for r in robots:\n        if r.energy < 3: r.charge()'),
  `class Robot:
    def __init__(self, name, energy):
        self.name, self.energy = name, energy
    def give(self, other, amount):
        if amount <= 0 or amount > self.energy:
            return False
        self.energy -= amount
        other.energy += amount
        return True
sol, mio = Robot("Sol", 8), Robot("Mio", 2)
sol.give(mio, 3)`
]
const cases = levels.flatMap((level, i) => [[level, solutions[i], true], [level, level.starterCode, false]])
cases.push(
  [levels[0], robot.replace('= name','= "Atlas"'), false],
  [levels[1], robot + '\nbot = Robot\nlabel = "Nova"', false],
  [levels[6], solutions[6].replace('<=','<'), false],
  [levels[7], solutions[7].replace('self.energy > 0','True'), false],
  [levels[9], solutions[9].replace('def __init__(self):\n        self.items', 'items'), false],
  [levels[11], solutions[11].replace('other.energy += amount','other.energy += 3'), false]
)
const payload = cases.map(([level, code]) => ({
  code: buildSource(code, true), setup: level.testSetup, snapshot: SNAPSHOT_SOURCE,
  tests: buildTestSource(level.testFunction, level.tests.map(t => t.args))
}))
const run = spawnSync('python3', ['-c', `import json, sys
def check(item):
    g = {'__step_'+name: lambda *args: None for name in ['call','return','state','print']}
    frames = []
    current = {'variables':{}, 'output':''}
    def state(line,raw):
        current['variables'] = json.loads(raw)
        frames.append(current.copy())
    def returned(line,name,raw):
        current['returned'] = {'name':name,'value':json.loads(raw)}
        frames.append(current.copy())
    def printed(line,text):
        current['output'] += text
        frames.append(current.copy())
    g.update(__step_state=state, __step_return=returned, __step_print=printed)
    try:
        exec(item['code'],g)
    except NameError as error:
        return {'error':str(error)}
    snapshot = json.loads(eval(item['snapshot'],g))
    exec(item['setup'],g)
    return {'frames':frames, 'output':current['output'], 'variables':snapshot, 'testResults':json.loads(eval(item['tests'],g))}
json.dump([check(i) for i in json.load(sys.stdin)],sys.stdout)`], { input: JSON.stringify(payload), encoding:'utf8' })
assert.equal(run.status, 0, run.stderr)
const outputs = JSON.parse(run.stdout)
cases.forEach(([level,, expected], i) => {
  const out = outputs[i]
  assert.equal(level.successCheck(out), expected, level.title + JSON.stringify(out))
  const html = renderToStaticMarkup(createElement(ObjectWorkshopPanel, {level,variables:out.variables,output:out.output,results:out.testResults}))
  if (expected) {
    assert.match(html, /workshop-scene/)
    assert.match(html, /object-card__name/)
    assert.doesNotMatch(html, /tests-panel__item--fail/)
    assert.equal((html.match(/tests-panel__item--pass/g) ?? []).length,level.tests.length)
  }
})
console.log('PASS: 12 solutions, 12 starters, 6 incorrect variants and workshop rendering')

// A final snapshot alone would hide intermediate actions inside service().
const frames = index => outputs[2 * index].frames.map(frame => frame.variables)
assert.ok(frames(10).some(v => v.fleet?.[0].energy === 10 && v.fleet[2].energy === 0))
assert.ok(frames(3).some(v => v.home?.score === 1 && v.away?.score === 0))
assert.deepEqual([...new Set(frames(7).map(v => v.vega?.position).filter(Number.isInteger))], [0,1,2,3,4])
assert.ok(frames(6).some(v => v.gig?.sold === 12))
console.log('PASS: intermediate match, race, booking and fleet states')

if (process.argv[2]) {
  const { writePreview } = await import('./workshop-preview.mjs')
  await writePreview(build, process.argv[2], levels.map((level,i) => {
    const {frames, variables, output, testResults} = outputs[i*2]
    const last = {...frames[frames.length-1], variables, output, results:testResults}
    const unique = frames.filter((f,j) => !j || JSON.stringify(f) !== JSON.stringify(frames[j-1]))
    return {level, frames:[...unique,last]}
  }))
}
