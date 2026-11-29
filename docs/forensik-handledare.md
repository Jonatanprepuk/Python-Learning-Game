# Handledarstöd: IR-2611, facit

Visa inte för deltagarna. Hjälp hellre med en fråga än med svaret.

## Fallet i korthet

1. **19:20:** LAPTOP-14 (`10.0.0.23`) hämtar `aurora_koncept.zip` från byggservern `10.0.0.5`.
2. **19:41:58:** LAPTOP-14 slår upp `fildrop.example` och får svaret `203.0.113.50`.
3. **19:42:10–19:47:55:** LAPTOP-14 laddar upp 869 317 byte (≈ 0,87 MB) till fildrop.
4. **21:05:** Läckan publiceras på `leakbay.example`.

**Rimlig slutsats:** LAPTOP-14 hämtade materialet och laddade upp ungefär 0,87 MB till fildrop knappt 1,5 timme före läckan. *Vem* som satt vid datorn och *exakt vilka* filer som skickades går inte att bevisa med nätverkstrafik. Datorn är tilldelad K. Holm, men det bevisar inte vem som använde den.

## Svar per nivå

| Nivå | Svar | Bonus |
|---|---|---|
| 0 | `10.0.0.12` | `198.51.100.20` |
| 1 | `10.0.0.23` och `10.0.0.31` | `aurora_koncept.zip`; schemat förklarar `10.0.0.31` (QA-nattest) |
| 2 | `203.0.113.50` | `10.0.0.23` frågade först (19:41). `10.0.0.17` frågade 21:32, efter publiceringen |
| 3 | `632` paket | `10.0.0.17` och `10.0.0.23` |
| 4 | `LAPTOP-14` | K. Holm (men tilldelad ≠ användare) |
| 5 | DNS-fråga → DNS-svar → SYN → SYN, ACK → ACK → Client Hello → data → FIN; `19:42:10` | `5:45` |
| 6 | `869317` byte | MARK-01 laddade upp den godkända trailern enligt schemat |
| 7 | LAPTOP-14 + E-build, E-dns, E-dhcp, E-tcp, E-bytes (E-dhcp krävs, ett av de andra får saknas), inga D-kort; slutsats 2 | – |
| B1 | Kopia 2 | LAPTOP-14 bytt mot LAPTOP-03 kl. 18:55 |
| B2 | `Nattskift#7` | Byta till HTTPS och byta lösenordet |
| B3 | `2` (`203.0.113.50`, `203.0.113.80`) | `203.0.113.50` kontaktades först |

## Lockbeten (det är bra om deltagarna går i fällorna)

- **MARK-01** skickar mest data av alla, men det är den godkända trailer-uppladdningen. Lärdom: stort betyder inte misstänkt.
- **10.0.0.17** slår upp och laddar *ner* från fildrop, men först 21:32, efter att läckan publicerats. En nyfiken kollega.
- **LAPTOP-03** hade `10.0.0.23` i morse (08:02–17:31). Lärdom: kontrollera alltid tiden.
- **10.0.0.31** hämtar från byggservern 18:30, enligt QA-schemat.
- **10.0.0.12** laddar ner en stor speluppdatering. Den är stor, men inkommande och ofarlig.

## Bra frågor att ställa i stället för att ge svaret

- "Vad står i Från-kolumnen och vad står i Till?"
- "Vad behöver en dator veta innan den kan kontakta fildrop.example?"
- "Vilken tid hände det? Vem hade adressen just då?"
- "Finns det en vanlig förklaring till den trafiken? Titta i Dokument."
- "Kan nätverkstrafik visa vem som satt vid tangentbordet?"

## Tips för genomförandet

- **Arbeta gärna i par:** en styr och en antecknar. Byt efter några nivåer.
- **Visa startskärmen** på storbild när föreläsningen är slut, som "fallet öppnas".
- **Avsluta med en gemensam genomgång av slutnivån.** Vad vet vi, vad vet vi inte, och vad skulle nästa steg i en riktig utredning vara (undersöka datorn, intervjuer)?
- **Börja om från början:** finns längst ner i nivålistan. Framstegen sparas per webbläsare.
