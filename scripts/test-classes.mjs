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
assert.equal(levels.length, 17)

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
sol.give(mio, 3)`,
  levels[12].starterCode.replace('# Skriv klassen Drone(Robot) här.', `class Drone(Robot):
    def __init__(self, name, energy):
        super().__init__(name, energy)
        self.height = 0

    def climb(self, meters):
        cost = (meters + 9) // 10
        if meters <= 0 or cost > self.energy:
            return False
        self.energy -= cost
        self.height += meters
        return True`) + 'sky.climb(30)\nsky.climb(10)\nsky.recharge()\nsky.climb(10)',
  levels[13].starterCode.replace('# 1. Skriv klassen Lifter(Robot).', `class Lifter(Robot):
    def work(self):
        self.crates += 3
        return 3`).replace('# 2. Skriv funktionen shift(team, rounds).', `def shift(team, rounds):
    total = 0
    for _ in range(rounds):
        for robot in team:
            total += robot.work()
    return total`) + 'print(shift(team, 3))',
  levels[14].starterCode.replace('# Skriv klassen Sorter(Robot) här.', `class Sorter(Robot):
    def __init__(self, name):
        super().__init__(name)
        self.resting = False

    def work(self):
        if self.resting:
            self.resting = False
            return 0
        self.crates += 2
        self.resting = True
        return 2`) + 'shift(team, 4)',
  levels[15].starterCode.replace('# Skriv klassen SecureDoor(Door) här.', `class SecureDoor(Door):
    def __init__(self, code):
        super().__init__(code)
        self.failed = 0
        self.locked = False

    def open(self, code):
        if self.locked:
            return False
        ok = super().open(code)
        if not ok:
            self.failed += 1
            if self.failed >= 3:
                self.locked = True
        return ok`) + 'vault.open("1234")\nvault.open("4071")',
  levels[16].starterCode.replace('# Skriv Shielded(Unit) och Medic(Unit) här.', `class Shielded(Unit):
    def __init__(self, name, hp, shield):
        super().__init__(name, hp)
        self.shield = shield

    def take_hit(self, damage):
        blocked = min(self.shield, damage)
        self.shield -= blocked
        super().take_hit(damage - blocked)

class Medic(Unit):
    def heal(self, other, amount):
        if not other.alive():
            return False
        other.hp = min(other.max_hp, other.hp + amount)
        return True`) + 'tank.take_hit(7)\nmedic.heal(tank, 5)'
]
const cases = levels.flatMap((level, i) => [[level, solutions[i], true], [level, level.starterCode, false]])
cases.push(
  [levels[0], robot.replace('= name','= "Atlas"'), false],
  [levels[1], robot + '\nbot = Robot\nlabel = "Nova"', false],
  [levels[6], solutions[6].replace('<=','<'), false],
  [levels[7], solutions[7].replace('self.energy > 0','True'), false],
  [levels[9], solutions[9].replace('def __init__(self):\n        self.items', 'items'), false],
  [levels[11], solutions[11].replace('other.energy += amount','other.energy += 3'), false],
  // Rounding down, defining recharge again or skipping recharge must all fail.
  [levels[12], solutions[12].replace('(meters + 9) // 10', 'meters // 10'), false],
  [levels[12], solutions[12].replace('self.height += meters\n        return True', 'self.height += meters\n        return True\n\n    def recharge(self):\n        self.energy = 10'), false],
  [levels[12], solutions[12].replace('\nsky.recharge()', ''), false],
  [levels[13], solutions[13].replace('total += robot.work()', 'robot.work()\n            total += 1'), false],
  [levels[14], solutions[14].replace('            self.resting = False\n            return 0', '            return 0'), false],
  [levels[15], solutions[15].replace('ok = super().open(code)', 'ok = code == self.code\n        self.is_open = self.is_open or ok'), false],
  [levels[15], solutions[15].replace('        if self.locked:\n            return False\n', ''), false],
  [levels[16], solutions[16].replace('min(other.max_hp, other.hp + amount)', 'other.hp + amount'), false],
  [levels[16], solutions[16].replace('        if not other.alive():\n            return False\n', ''), false]
)
// A replace() that matches nothing would silently test the solution again.
cases.forEach(([level, code, expected]) => assert.ok(expected || code !== solutions[levels.indexOf(level)], level.title))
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
console.log(`PASS: ${levels.length} solutions, ${levels.length} starters, ${cases.length - 2*levels.length} incorrect variants and workshop rendering`)

// A final snapshot alone would hide intermediate actions inside service().
const frames = index => outputs[2 * index].frames.map(frame => frame.variables)
assert.ok(frames(10).some(v => v.fleet?.[0].energy === 10 && v.fleet[2].energy === 0))
assert.ok(frames(3).some(v => v.home?.score === 1 && v.away?.score === 0))
assert.deepEqual([...new Set(frames(7).map(v => v.vega?.position).filter(Number.isInteger))], [0,1,2,3,4])
assert.ok(frames(6).some(v => v.gig?.sold === 12))
console.log('PASS: intermediate match, race, booking and fleet states')

// Each work() call must be visible, and the drone must pass the hangar ceiling of its first charge.
assert.ok(frames(13).some(v => v.team?.[1].crates === 3 && v.team[0].crates === 1 && v.team[2].crates === 0))
assert.deepEqual([...new Set(frames(12).map(v => v.sky?.height).filter(Number.isInteger))], [0,30,40])
assert.ok(frames(15).some(v => v.vault?.failed === 1 && v.vault.is_open === false))
assert.ok(frames(16).some(v => v.tank?.hp === 7 && v.tank.shield === 0))
console.log('PASS: intermediate packing, drone, vault and stress-test states')

if (process.argv[2]) {
  const { writePreview } = await import('./workshop-preview.mjs')
  await writePreview(build, process.argv[2], levels.map((level,i) => {
    const {frames, variables, output, testResults} = outputs[i*2]
    const last = {...frames[frames.length-1], variables, output, results:testResults}
    const unique = frames.filter((f,j) => !j || JSON.stringify(f) !== JSON.stringify(frames[j-1]))
    return {level, frames:[...unique,last]}
  }))
}
