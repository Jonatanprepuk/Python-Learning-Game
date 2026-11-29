# Forensikworkshop: Läckan av Projekt Aurora (IR-2611)

Ingång: `/Python-Learning-Game/forensik`, eller länken under **Fler övningar** på kursens startsida.

## Upplägg

Workshopen är för högstadiet och tar ungefär 60–80 minuter efter en föreläsning på cirka en timme. Ingen förkunskap i Python krävs.

Deltagarna ingår i ett incidentteam som utreder ett seriöst, påhittat fall. Hemligt material från spelstudion Ljusfall Studios kommande spel har läckt ut på ett forum. Incidentledaren Sara Ek briefar inför varje nivå. Tonen är professionell men lättläst.

**Spelkänsla:**

- **Nivåer som låses upp** en i taget. Varje nivå avslutas med en svarskontroll, som en flagga i en CTF.
- **Poäng:** 100 per nivå, minus 25 per ledtråd (minst 25). Bonusfrågor ger +50.
- **Titel efter poäng:** från Analytiker under utbildning till Incidentansvarig.
- **Bevisregister:** fylls på för varje klarad nivå och används på slutnivån.
- **Riktad återkoppling** på vanliga fel, till exempel gårdagens dator eller mottagaren i stället för avsändaren.
- **Framsteg sparas** i webbläsaren (`localStorage`). Nivå 0–4 bör alla hinna, och nivå 5–7 avslutar fallet. Extrauppdragen är till för de snabba.

## Nivåer

| # | Nivå | Begrepp | Verktyg | Svar |
|---|---|---|---|---|
| 0 | Läs ett paket | Paket, IP-adress, från/till | Paketvisare (6 paket) | Avsändare för paket 3 |
| 1 | Byggservern | Anslutning i två riktningar, SMB | Paketvisare + dokument | Vilka datorer som hämtade från 10.0.0.5 |
| 2 | Telefonkatalogen | DNS, visningsfilter | Hela inspelningen (3 497 paket) | fildrop.example → IP |
| 3 | För många paket | Python: variabel, funktion, `len()` | Python | Antal paket till fildrop |
| 4 | Vem satt där? | DHCP, IP ≠ dator ≠ person, tid | Python `slå_upp()` + dokument | Dator vid 19:42 (fälla: morgonens dator) |
| 5 | Följ anslutningen | TCP-handskakning, tidslinje | Paketvisare + ordningspussel | Handskakningens ordning + SYN-tid |
| 6 | Hur mycket? | Python: `for`-loop, summa | Python + dokument | Byte till fildrop; lockbete: större legitim uppladdning |
| 7 | Fallrapporten | Bevis kontra gissning, rimlig slutsats | Bevistavla | Dator, bärande bevis, slutsats |
| B1 | Manipulerat bevis? | SHA-256, bevisintegritet | Python | Vilken loggkopia som har ändrats |
| B2 | Lösenord i klartext | HTTP kontra HTTPS | Paketvisare | Lösenordet i klartext |
| B3 | Nya kontakter | Egen kod: mängder, villkor, jämföra med normalläget | Python | Antal nya externa adresser |

B2 låses upp efter nivå 2, B1 efter nivå 4 och B3 efter nivå 6.

## Python

- Nivå 0–2 är helt utan kod.
- Nivå 3 motiverar kod: det finns för många paket att klicka igenom. Eleven byter bara `?` mot en adress.
- Nivå 4 kör en färdig funktion. Nivå 6 är första loopen, där eleven fyller i `___`.
- Startkoden innehåller aldrig syntax som inte har introducerats ännu.
- Verktygen har svenska namn och felmeddelanden skrivna för nybörjare: `ladda`, `filtrera`, `visa`, `slå_upp`, `filer`, `läs`, `hash_av`, `manifest`.
- Paket är dictionaries med fälten `nr`, `tid`, `från`, `till`, `protokoll`, `storlek` och `info`.

## Koppling till föreläsningen

Föreläsningen kan följa nivåernas ordning:

1. Vad är ett paket?
2. IP-adresser och portar
3. DNS
4. DHCP
5. TCP-handskakning
6. Kryptering (TLS kontra HTTP)
7. Hashvärden och bevisintegritet
8. Vad nätverkstrafik kan och inte kan bevisa

## Kod

- Fall och syntetisk trafik: `src/forensics/caseData.ts`. Trafiken genereras deterministiskt, och svaren räknas ut ur datan.
- Nivåer, svarskontroller, ledtrådar, bevis och slutbedömning: `src/forensics/levels.ts`.
- Python-verktyg och felöversättning: `src/forensics/python.ts`. Pyodide körs i `worker.ts` och `useForensicsRunner.ts`.
- Visningsfilter i Wireshark-stil: `displayFilter.ts`.
- UI: `ForensicsLab.tsx`, `Workspaces.tsx`, `forensics.css`.

Kör `npm run test:forensics`. Testet kör även varje nivås tänkta Python-lösning i CPython om `python3` finns. Kör också `npm run build`.
