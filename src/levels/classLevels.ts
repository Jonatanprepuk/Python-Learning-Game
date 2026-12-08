import type { LevelDefinition, SnapshotValue } from '../types'
import { snapshotEqual } from '../engine/snapshotEqual'

type Check = [description: string, python: string, expected: SnapshotValue]
interface Exercise {
  title: string
  concept: string
  objective: string
  starter: string
  hints: string[]
  tip: string
  checks: Check[]
}

const robot = `class Robot:
    def __init__(self, name):
        self.name = name`

const race = `${robot}
        self.position = 0
        self.energy = 4`

const concert = `class Concert:
    def __init__(self, capacity):
        self.capacity = capacity
        self.sold = 0`

const exercises: Exercise[] = [
  {
    title: 'Ge roboten ett namn', concept: 'class, __init__ och self',
    objective: 'Definiera klassen Robot. När någon skapar en robot ska __init__ ta emot name och spara det i self.name. Verkstaden skapar två testrobotar åt dig.',
    starter: `# 1. Definiera klassen Robot.
# 2. Skriv __init__(self, name) inuti klassen.
# 3. Spara namnet på roboten.

`,
    hints: ['Börja med class Robot: och skriv def __init__(self, name): på nästa rad med fyra mellanslag framför.', 'Inuti __init__, ett indrag till, skriver du self.name = name.'],
    tip: 'Nu finns ritningen. I nästa uppdrag får du använda din egen klass.',
    checks: [
      ['Robot är en klass med en egen __init__', 'return isinstance(Robot, type) and "__init__" in vars(Robot)', true],
      ['Robot("Atlas") minns sitt namn', 'a = Robot("Atlas")\nb = Robot("Nova")\nreturn a.name', 'Atlas'],
      ['Robot("Nova") minns sitt namn', 'return Robot("Nova").name', 'Nova']
    ]
  },
  {
    title: 'Din första instans', concept: 'Skapa och använda objekt',
    objective: 'Använd Robot i editorn. Skapa en robot med valfritt namn i variabeln bot. Läs sedan bot.name och spara värdet i label. Prova att skriva ut label.',
    starter: robot + '\n\n# Skriv din kod här, utan indrag.\n',
    hints: ['Anropa Robot på samma sätt som en funktion. Skicka med ett namn inom citattecken.', 'Prova bot = Robot("Vega") och sedan label = bot.name på nästa rad.'],
    tip: 'Robot är klassen. bot är en variabel som refererar till en instans av klassen.',
    checks: [
      ['bot är en instans av Robot', 'return isinstance(bot, Robot)', true],
      ['Roboten har ett namn', 'return isinstance(bot.name, str) and bool(bot.name.strip())', true],
      ['label innehåller robotens namn', 'return label == bot.name', true]
    ]
  },
  {
    title: 'Bokhyllan', concept: 'Flera attribut',
    objective: 'Skriv klart Book så att varje bok minns sin titel i title och sitt sidantal i pages. Skapa sedan en egen bok i variabeln book med valfri titel och ett positivt heltal som sidantal.',
    starter: `class Book:
    def __init__(self, title, pages):
        pass

# Skapa din bok här.
`,
    hints: ['Spara varje parameter i ett eget attribut på self.', 'Exempel på ett anrop är book = Book("Mysteriet", 120).'],
    tip: 'En instans kan samla flera uppgifter som hör ihop, även om de har olika datatyper.',
    checks: [
      ['Book sparar den titel och det sidantal som anges när en bok skapas', 'b = Book("Is", 84)\nreturn [b.title, b.pages]', ['Is',84]],
      ['Klassen fungerar även med en annan titel och ett annat sidantal', 'b = Book("Havet", 310)\nreturn [b.title, b.pages]', ['Havet',310]],
      ['Du har skapat book med en egen titel och ett valfritt positivt heltal som sidantal', 'return isinstance(book, Book) and isinstance(book.title,str) and bool(book.title.strip()) and type(book.pages) is int and book.pages > 0', true]
    ]
  },
  {
    title: 'Derbyt', concept: 'Metoder och egna poäng',
    objective: 'Varje lag börjar på noll. Skriv metoden goal() som ökar lagets score med ett. Spela sedan matchen genom att anropa metoden tills home leder med 2–1 över away.',
    starter: `class Team:
    def __init__(self, name):
        self.name = name
        self.score = 0

    def goal(self):
        pass

home = Team("Lodjuren")
away = Team("Rävarna")
# Spela matchen här.
`,
    hints: ['Uppdatera self.score inuti goal. Vilket lag är self när du anropar home.goal()?', 'Anropa home.goal() två gånger och away.goal() en gång.'],
    tip: 'Båda lagen använder samma metod. self pekar på laget som gjorde mål.',
    checks: [
      ['Ett nytt lag börjar på noll', 'return Team("Blå").score', 0],
      ['Tre mål för ett lag lämnar det andra på noll', 'a, b = Team("A"), Team("B")\nfor _ in range(3): a.goal()\nreturn [a.score,b.score]', [3,0]],
      ['Slutresultatet är 2–1', 'return [home.score,away.score]', [2,1]]
    ]
  },
  {
    title: 'Spelkvällen', concept: 'Metoder med parametrar',
    objective: 'En spelare kan få olika många poäng per runda. Skriv metoden add(points) som lägger till poängen i score. Ge player totalt 25 poäng genom minst två rundor. rounds räknas redan åt dig.',
    starter: `class Player:
    def __init__(self):
        self.score = 0
        self.rounds = 0

    def add(self, points):
        self.rounds += 1
        # Lägg till rundans poäng.

player = Player()
`,
    hints: ['Behåll tidigare poäng när du lägger till points.', 'Prova player.add(10) och player.add(15).'],
    tip: 'self väljer spelare och points anger hur mycket poängen ska ändras.',
    checks: [
      ['7 och 4 poäng ger 11', 'p = Player()\np.add(7)\np.add(4)\nreturn p.score', 11],
      ['En runda med noll poäng behåller tidigare poäng', 'p = Player()\np.add(8)\np.add(0)\nreturn p.score', 8],
      ['Din spelare har 25 poäng efter minst två rundor', 'return player.score == 25 and player.rounds >= 2', true]
    ]
  },
  {
    title: 'Biljettsläpp', concept: 'Returnera ett värde',
    objective: 'Skriv metoden remaining() som returnerar antalet lediga platser på en konsert. Använd capacity och sold. Testa att ändra antalet sålda biljetter och titta på salongen.',
    starter: `${concert}

    def remaining(self):
        pass

gig = Concert(20)
gig.sold = 13
print(gig.remaining())
`,
    hints: ['Hur många platser finns kvar om 13 av 20 är sålda?', 'Använd return med skillnaden mellan self.capacity och self.sold.'],
    tip: 'Med return kan resten av programmet använda svaret i en beräkning eller ett villkor.',
    checks: [
      ['En tom sal med 30 platser', 'return Concert(30).remaining()',30],
      ['7 av 12 biljetter är sålda', 'c = Concert(12)\nc.sold = 7\nreturn c.remaining()',5],
      ['En full sal', 'c = Concert(8)\nc.sold = 8\nreturn c.remaining()',0]
    ]
  },
  {
    title: 'Slutsålt!', concept: 'Villkor och metodanrop',
    objective: 'Skriv book(n). Om n är positivt och hela gruppen får plats ska sold öka med n och metoden returnera True. Annars ska den returnera False och lämna sold oförändrat. Använd gärna remaining().',
    starter: `${concert}

    def remaining(self):
        return self.capacity - self.sold

    def book(self, n):
        pass

gig = Concert(16)
print(gig.book(12))
print(gig.book(5))
print(gig.book(4))
`,
    hints: ['Du kan fråga samma objekt hur många platser som finns kvar med self.remaining().', 'Testa 0 < n <= self.remaining(). Uppdatera self.sold innan du returnerar True.'],
    tip: 'Metoden håller ihop kontrollen och bokningen. Nu kan flera delar av programmet boka på samma sätt.',
    checks: [
      ['Två bokningar fyller salen precis', 'c = Concert(9)\nreturn [c.book(4),c.book(5),c.sold]',[true,true,9]],
      ['En för stor grupp nekas utan delbokning', 'c = Concert(6)\nc.book(4)\nreturn [c.book(3),c.sold]',[false,4]],
      ['Noll och negativa antal nekas', 'c = Concert(5)\nreturn [c.book(0),c.book(-2),c.sold]',[false,false,0]]
    ]
  },
  {
    title: 'Robotloppet', concept: 'Ändra två attribut samtidigt',
    objective: 'Skriv step(). Varje steg ökar position med ett och kostar en energi. När energin är slut ska roboten stå kvar. Kör Vega till ruta 4 och Mio till ruta 2 med metoden.',
    starter: `${race}

    def step(self):
        pass

vega = Robot("Vega")
mio = Robot("Mio")
# Starta loppet!
`,
    hints: ['Kontrollera self.energy innan du ändrar båda attributen.', 'Anropa vega.step() i en for-loop med range(4). Gör sedan motsvarande för Mio.'],
    tip: 'Du har själv byggt en rörelsemetod och bestämt när roboten får röra sig.',
    checks: [
      ['Ett steg ger position 1 och energi 3', 'r = Robot("A")\nr.step()\nreturn [r.position,r.energy]',[1,3]],
      ['Sex försök med fyra energi', 'r = Robot("B")\nfor _ in range(6): r.step()\nreturn [r.position,r.energy]',[4,0]],
      ['Vega och Mio når sina rutor med rätt energi kvar', 'return [vega.position,vega.energy,mio.position,mio.energy]',[4,0,2,2]]
    ]
  },
  {
    title: 'Bokens etikett', concept: 'Dunder-metoden __str__',
    objective: 'Kör först koden och se vad print visar. Skriv sedan __str__ i Book så att str(book) blir exakt "Havet (128 sidor)" för exempelboken. Andra böcker ska få sin egen titel och sitt eget sidantal.',
    starter: `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    # Definiera __str__ här.

book = Book("Havet", 128)
print(book)
`,
    hints: ['def __str__(self): ska returnera en sträng. Python anropar metoden när du skriver print(book).', 'En f-sträng kan se ut så här: f"{self.title} ({self.pages} sidor)".'],
    tip: 'Med __str__ bestämmer du hur ett objekt presenteras som text.',
    checks: [
      ['Exempelboken', 'return str(Book("Havet",128))','Havet (128 sidor)'],
      ['En annan titel och längd', 'return str(Book("Den sista ön",72))','Den sista ön (72 sidor)']
    ]
  },
  {
    title: 'Packa för utflykten', concept: 'En egen lista per instans',
    objective: 'Skriv klassen Bag från grunden. Bag() ska få en egen tom lista items. Metoden pack(item) ska lägga till saken sist. Skapa två väskor, red och blue. Packa "karta" och "vatten" i red och bara "äpple" i blue.',
    starter: '# Börja med class Bag och en __init__ som bara tar self.\n',
    hints: ['Skapa self.items = [] inuti __init__ så att varje väska får en egen lista.', 'Använd self.items.append(item) i pack. Skapa sedan red = Bag() och anropa red.pack("karta").'],
    tip: 'En ny lista inuti __init__ gör att väskorna kan packas oberoende av varandra.',
    checks: [
      ['En ny väska är tom', 'return Bag().items',[]],
      ['Två väskor har egna listor och kan innehålla dubletter', 'a,b = Bag(),Bag()\na.pack("rep")\na.pack("rep")\nreturn [a.items,b.items]',[['rep','rep'],[]]],
      ['Båda väskorna är rätt packade', 'return [red.items,blue.items]',[['karta','vatten'],['äpple']]]
    ]
  },
  {
    title: 'Laddningsrundan', concept: 'En lista med objekt',
    objective: 'Skriv funktionen service(robots) utanför klassen. Gå igenom listan och anropa charge() på varje robot som har mindre än 3 energi. Övriga ska behålla sin energi. Prova att lägga till en fjärde robot.',
    starter: `class Robot:
    def __init__(self, name, energy):
        self.name = name
        self.energy = energy

    def charge(self):
        self.energy = 10

def service(robots):
    pass

fleet = [Robot("Sol", 1), Robot("Mio", 3), Robot("Lo", 0)]
service(fleet)
`,
    hints: ['I for robot in robots är robot ett objekt. Läs dess energi med robot.energy.', 'Anropa robot.charge() inuti villkoret robot.energy < 3.'],
    tip: 'Samma funktion kan nu sköta en hel lista med robotar, oavsett hur många de är.',
    checks: [
      ['Gränsen går precis under 3', 'rs = [Robot("A",2),Robot("B",3)]\nservice(rs)\nreturn [r.energy for r in rs]',[10,3]],
      ['En längre lista med blandad energi', 'rs = [Robot("X",e) for e in [7,0,1,9]]\nservice(rs)\nreturn [r.energy for r in rs]',[7,10,10,9]],
      ['service använder robotens egen charge-metod', 'r = Robot("Test",1)\ncalls = []\nr.charge = lambda: calls.append(True)\nservice([r])\nreturn bool(calls)',true],
      ['En tom lista fungerar också', 'rs = []\nservice(rs)\nreturn rs',[]]
    ]
  },
  {
    title: 'Sista skiftet', concept: 'Slutuppdrag · två objekt samarbetar',
    objective: 'Bygg Robot(name, energy) med attributen name och energy. Metoden give(other, amount) ska flytta energi till den andra roboten och returnera True om amount är positivt och givaren har tillräckligt. Annars ska den returnera False utan att ändra något. Låt sedan Sol dela lika med Mio genom att anropa give.',
    starter: `# Skriv klassen Robot här.

sol = Robot("Sol", 8)
mio = Robot("Mio", 2)
# Anropa give så att båda får 5 energi.
`,
    hints: ['Börja med __init__. I give är self givaren och other mottagaren. Båda har attributet energy.', 'Om 0 < amount <= self.energy kan du minska self.energy och öka other.energy med samma belopp.', 'Returnera True efter överföringen och False om den nekas. Prova sedan sol.give(mio, 3).'],
    tip: 'Du har byggt en egen klass och fått två instanser att samarbeta. Prova gärna att lägga till __str__ och skriva ut båda robotarna.',
    checks: [
      ['En överföring ändrar båda batterierna', 'a,b = Robot("A",7),Robot("B",1)\nreturn [a.give(b,2),a.energy,b.energy]',[true,5,3]],
      ['All energi får överföras', 'a,b = Robot("A",2),Robot("B",1)\nreturn [a.give(b,2),a.energy,b.energy]',[true,0,3]],
      ['För mycket, noll och negativa belopp nekas', 'a,b = Robot("A",2),Robot("B",4)\nreturn [a.give(b,3),a.give(b,0),a.give(b,-1),a.energy,b.energy]',[false,false,false,2,4]],
      ['Sol och Mio avslutar med lika mycket energi', 'return [sol.name,sol.energy,mio.name,mio.energy]',['Sol',5,'Mio',5]]
    ]
  },
  {
    title: 'Drönaren lyfter', concept: 'Arv · super().__init__',
    objective: 'Skriv klassen Drone som ärver från Robot. __init__ ska låta Robot spara name och energy med super() och sedan sätta height till 0. Metoden climb(meters) kostar 1 energi per påbörjade 10 meter: 25 meter kostar alltså 3. Om meters är positivt och energin räcker ökar height, energin minskar och metoden returnerar True. Annars returnerar den False och ändrar ingenting. Flyg sedan sky upp till 40 meter. Energin räcker inte hela vägen, men Drone har ärvt recharge() från Robot.',
    starter: `class Robot:
    def __init__(self, name, energy):
        self.name = name
        self.energy = energy

    def recharge(self):
        self.energy = 10

# Skriv klassen Drone(Robot) här.


sky = Drone("Sky", 3)
# Flyg till 40 meter.
`,
    hints: ['Börja med class Drone(Robot): och låt __init__ anropa super().__init__(name, energy) innan du skriver self.height = 0.', 'Kostnaden för påbörjade tiotal kan räknas med heltalsdivision: (meters + 9) // 10.', 'Med 3 energi kommer sky upp till 30 meter. Anropa sky.recharge() och klättra sedan de sista 10 metrarna. Drone behöver ingen egen recharge.'],
    tip: 'Drone skrev bara det som var nytt. name, energy och recharge() fick den gratis från Robot.',
    checks: [
      ['Drone ärver från Robot och har ingen egen recharge', 'return issubclass(Drone, Robot) and "recharge" not in vars(Drone)', true],
      ['En ny drönare har namn, energi och höjden 0', 'd = Drone("Test", 5)\nreturn [d.name, d.energy, d.height]', ['Test', 5, 0]],
      ['25 meter kostar 3 energi', 'd = Drone("A", 5)\nreturn [d.climb(25), d.height, d.energy]', [true, 25, 2]],
      ['För långt, noll och negativa meter nekas', 'd = Drone("B", 2)\nreturn [d.climb(30), d.climb(0), d.climb(-10), d.height, d.energy]', [false, false, false, 0, 2]],
      ['sky har nått 40 meter', 'return [sky.height, sky.energy < 10]', [40, true]]
    ]
  },
  {
    title: 'Lyftkranen', concept: 'Överskugga en metod · polymorfism',
    objective: 'En vanlig Robot flyttar 1 låda när work() anropas. Skriv Lifter(Robot) där work() flyttar 3 lådor och returnerar 3. Skriv sedan funktionen shift(team, rounds). Den ska låta varje robot i laget arbeta en gång per runda och returnera hur många lådor laget flyttade totalt. Kör skiftet så att lagret får exakt 15 lådor.',
    starter: `class Robot:
    def __init__(self, name):
        self.name = name
        self.crates = 0

    def work(self):
        self.crates += 1
        return 1

# 1. Skriv klassen Lifter(Robot).


# 2. Skriv funktionen shift(team, rounds).


team = [Robot("Bo"), Lifter("Lyft"), Robot("Mo")]
# 3. Kör skiftet.
`,
    hints: ['Lifter behöver ingen egen __init__. Skriv bara en ny work som ökar self.crates med 3 och returnerar 3.', 'I shift behövs två loopar: en yttre för rundorna och en inre för robotarna. Lägg ihop det som robot.work() returnerar.', 'Laget flyttar 1 + 3 + 1 = 5 lådor per runda. Hur många rundor behövs för 15?'],
    tip: 'shift anropar bara robot.work(). Varje objekt bestämmer själv vad det betyder. Det kallas polymorfism.',
    checks: [
      ['Lifter ärver från Robot och har en egen work', 'return issubclass(Lifter, Robot) and "work" in vars(Lifter)', true],
      ['Ett arbetspass med Lifter flyttar 3 lådor', 'l = Lifter("L")\nreturn [l.work(), l.crates, l.name]', [3, 3, 'L']],
      ['shift räknar ihop ett blandat lag', 'rs = [Lifter("A"), Robot("B")]\nreturn [shift(rs, 2), rs[0].crates, rs[1].crates]', [8, 6, 2]],
      ['Noll rundor ger noll lådor', 'return shift([Robot("C")], 0)', 0],
      ['Lagret har exakt 15 lådor', 'return [r.crates for r in team]', [3, 9, 3]]
    ]
  },
  {
    title: 'Vilopausen', concept: 'Eget tillstånd i en subklass',
    objective: 'Sorter flyttar 2 lådor, men måste sedan vila en runda. Skriv Sorter(Robot) med en __init__ som använder super() och sätter resting till False. work() ska växla: om roboten vilar slutar den vila och returnerar 0. Annars flyttar den 2 lådor, börjar vila och returnerar 2. Kör skiftet så att lagret får exakt 20 lådor.',
    starter: `class Robot:
    def __init__(self, name):
        self.name = name
        self.crates = 0

    def work(self):
        self.crates += 1
        return 1

class Lifter(Robot):
    def work(self):
        self.crates += 3
        return 3

def shift(team, rounds):
    total = 0
    for _ in range(rounds):
        for robot in team:
            total += robot.work()
    return total

# Skriv klassen Sorter(Robot) här.


team = [Robot("Bo"), Sorter("Sortis"), Lifter("Lyft")]
# Kör skiftet.
`,
    hints: ['Sorter behöver en egen __init__(self, name). Anropa super().__init__(name) först så att name och crates finns.', 'I work: if self.resting: sätt self.resting = False och returnera 0. Annars öka self.crates med 2, sätt self.resting = True och returnera 2.', 'Bo ger 1 och Lyft 3 varje runda. Sortis ger 2, 0, 2, 0… Räkna rundorna tills totalen blir 20.'],
    tip: 'Sorter minns om den vilade förra gången. Ett objekt kan alltså bära sitt eget tillstånd mellan metodanropen.',
    checks: [
      ['Sorter ärver från Robot och börjar utvilad', 's = Sorter("S")\nreturn [issubclass(Sorter, Robot), s.name, s.crates, s.resting]', [true, 'S', 0, false]],
      ['work växlar mellan 2 och 0', 's = Sorter("S")\nreturn [s.work(), s.work(), s.work(), s.work(), s.crates]', [2, 0, 2, 0, 4]],
      ['Efter ett pass vilar roboten', 's = Sorter("S")\ns.work()\nreturn s.resting', true],
      ['Lagret har exakt 20 lådor', 'return [r.crates for r in team]', [4, 4, 12]]
    ]
  },
  {
    title: 'Valvdörren', concept: 'Utöka en metod med super()',
    objective: 'Door öppnas med rätt kod. Skriv SecureDoor(Door) som dessutom räknar felaktiga försök i failed. Efter 3 fel blir locked True, och sedan returnerar open alltid False, även med rätt kod. Själva kodkontrollen ska du inte skriva igen. Låt super().open(code) sköta den. Öppna sedan valvet: prova först koden "1234" och sedan rätt kod.',
    starter: `class Door:
    def __init__(self, code):
        self.code = code
        self.is_open = False

    def open(self, code):
        if code == self.code:
            self.is_open = True
        return self.is_open

# Skriv klassen SecureDoor(Door) här.


vault = SecureDoor("4071")
# Öppna valvet.
`,
    hints: ['SecureDoor behöver en __init__ som anropar super().__init__(code) och sätter failed = 0 och locked = False.', 'Börja open med att returnera False om self.locked. Anropa sedan super().open(code) och spara svaret i en variabel.', 'Om svaret är False ökar du self.failed. Blir den 3 sätter du self.locked = True. Returnera svaret sist.'],
    tip: 'SecureDoor lade till ett eget skydd men återanvände kodkontrollen från Door. Det är så super() används oftast.',
    checks: [
      ['SecureDoor ärver från Door och har en egen open', 'return issubclass(SecureDoor, Door) and "open" in vars(SecureDoor)', true],
      ['Rätt kod direkt öppnar dörren', 'd = SecureDoor("11")\nreturn [d.open("11"), d.is_open, d.failed]', [true, true, 0]],
      ['Två fel och sedan rätt kod', 'd = SecureDoor("11")\nreturn [d.open("1"), d.open("2"), d.open("11"), d.failed, d.locked]', [false, false, true, 2, false]],
      ['Efter tre fel är dörren låst för gott', 'd = SecureDoor("11")\nreturn [d.open("1"), d.open("2"), d.open("3"), d.open("11"), d.locked, d.is_open]', [false, false, false, false, true, false]],
      ['Kodkontrollen sker med super().open', 'calls = []\noriginal = Door.open\nDoor.open = lambda self, code: calls.append(code) or original(self, code)\ntry:\n    SecureDoor("7").open("7")\nfinally:\n    Door.open = original\nreturn calls', ['7']],
      ['Valvet är öppet efter ett felförsök', 'return [vault.failed, vault.is_open, vault.locked]', [1, true, false]]
    ]
  },
  {
    title: 'Stresstestet', concept: 'Slutuppdrag · en egen klasshierarki',
    objective: 'Unit har hp och max_hp. Skriv två subklasser. Shielded(name, hp, shield) har en sköld som tar skadan först. Bara det som blir över går vidare till Unit.take_hit via super(). Medic(Unit) får metoden heal(other, amount). Den ökar other.hp men aldrig över other.max_hp och returnerar True. En enhet med 0 hp kan inte lagas: då returnerar heal False. Låt sedan tank ta en träff på 7 och laga den tillbaka till full hp med medic.',
    starter: `class Unit:
    def __init__(self, name, hp):
        self.name = name
        self.hp = hp
        self.max_hp = hp

    def take_hit(self, damage):
        self.hp = max(0, self.hp - damage)

    def alive(self):
        return self.hp > 0

# Skriv Shielded(Unit) och Medic(Unit) här.


tank = Shielded("Titan", 10, 4)
medic = Medic("Vårda", 6)
# Kör stresstestet.
`,
    hints: ['Shielded.__init__ anropar super().__init__(name, hp) och sparar sedan self.shield. Medic behöver ingen egen __init__.', 'I take_hit: blocked = min(self.shield, damage). Minska skölden med blocked och skicka resten vidare med super().take_hit(damage - blocked).', 'I heal: kontrollera other.alive() först. Använd min(other.max_hp, other.hp + amount) så att hp aldrig går över max.'],
    tip: 'Du har byggt en hel klasshierarki. Unit äger reglerna för hp, och varje subklass lägger bara till det som gör den speciell.',
    checks: [
      ['Båda klasserna ärver från Unit', 'return [issubclass(Shielded, Unit), issubclass(Medic, Unit), "take_hit" in vars(Shielded), "heal" in vars(Medic)]', [true, true, true, true]],
      ['Skölden tar skadan först', 's = Shielded("S", 10, 4)\ns.take_hit(3)\nreturn [s.shield, s.hp]', [1, 10]],
      ['Skada som går igenom skölden når hp', 's = Shielded("S", 10, 4)\ns.take_hit(7)\ns.take_hit(20)\nreturn [s.shield, s.hp, s.alive()]', [0, 0, false]],
      ['heal går aldrig över max_hp', 'u = Unit("U", 8)\nu.take_hit(5)\nm = Medic("M", 5)\nreturn [m.heal(u, 2), u.hp, m.heal(u, 50), u.hp]', [true, 5, true, 8]],
      ['En trasig enhet kan inte lagas', 'u = Unit("U", 3)\nu.take_hit(3)\nreturn [Medic("M", 5).heal(u, 2), u.hp]', [false, 0]],
      ['Titan har tagit träffen och är lagad till full hp', 'return [tank.shield, tank.hp, tank.max_hp, medic.hp]', [0, 10, 10, 6]]
    ]
  }
]

// Each check gets its own local variables. Only the learner's code is animated.
export const CLASS_LEVELS: LevelDefinition[] = exercises.map((exercise, index) => {
  const tests = exercise.checks.map(([description, , expected], i) => ({ description, args: [i], expected }))
  const functions = exercise.checks.map(([, body], i) =>
    `def _case_${i}():\n    ${body.replace(/\n/g, '\n    ')}`)
  return {
    id: 101 + index, world: 'autonoma-system', type: 'class',
    title: exercise.title, concept: exercise.concept, objective: exercise.objective,
    starterCode: exercise.starter, hints: exercise.hints, successTip: exercise.tip,
    width: 1, height: 1, tileGrid: [['empty']], playerStart: { x: 0, y: 0, direction: 'right' },
    availableCommands: [], showConsole: true, tests, testFunction: '_check',
    testSetup: [...functions, 'def _check(i):\n    return globals()["_case_" + str(i)]()'].join('\n'),
    successCheck: ({ testResults }) => tests.every((test, i) =>
      testResults?.[i]?.ok && snapshotEqual(testResults[i].value, test.expected))
  }
})
