import { CAPTURES, DHCP_LOG, LOG_FILES, ORIGINAL_DHCP_FILE } from './caseData'

/**
 * Python tools available to the analyst. Deliberately few, with Swedish names
 * and friendly error messages: the learner should be thinking about the
 * investigation, not about API details.
 */
export const FORENSICS_HELPERS = String.raw`import json as __json
import sys as __sys
import hashlib as __hashlib

__D = __json.loads(__data_json)

def __event(kind, **payload):
    frame = __sys._getframe(1)
    while frame and frame.f_code.co_filename != '<kod>':
        frame = frame.f_back
    __bridge(__json.dumps(dict(kind=kind, line=frame.f_lineno if frame else 1, **payload), ensure_ascii=False))

def print(*args, sep=' ', end='\n'):
    __event('text', text=sep.join(str(a) for a in args) + end)

def __need_list(paket, verktyg):
    if not isinstance(paket, list):
        raise TypeError(verktyg + '() behöver en lista med paket, till exempel från ladda("kvall").')

def __need_ip(value, namn):
    if value is None:
        return None
    if not isinstance(value, str):
        raise TypeError(namn + '= ska vara en text inom citattecken, till exempel "10.0.0.5".')
    value = value.strip()
    if value in ('', '?') or '?' in value:
        raise ValueError('Byt ut ? mot en riktig IP-adress inom citattecken, till exempel "10.0.0.5".')
    return value

def __need_time(value, namn):
    if value is None:
        return None
    value = str(value).strip().replace('.', ':')
    parts = value.split(':')
    if len(parts) == 2:
        parts.append('00')
    if len(parts) != 3 or not all(p.isdigit() for p in parts):
        raise ValueError(namn + '= ska vara en tid som "19:40" eller "19:40:00".')
    return ':'.join(p.zfill(2) for p in parts)

def ladda(namn):
    """Läser in en nätverksinspelning: "kvall" eller "igar"."""
    if namn not in __D['captures']:
        raise ValueError('Det finns ingen inspelning som heter "' + str(namn) + '". Välj "kvall" eller "igar".')
    return [dict(p) for p in __D['captures'][namn]]

def filtrera(paket, från=None, till=None, adress=None, protokoll=None, efter=None, före=None):
    """Behåller bara paket som matchar alla villkor du anger."""
    __need_list(paket, 'filtrera')
    från = __need_ip(från, 'från')
    till = __need_ip(till, 'till')
    adress = __need_ip(adress, 'adress')
    efter = __need_time(efter, 'efter')
    före = __need_time(före, 'före')
    if protokoll is not None:
        protokoll = str(protokoll).upper()
    resultat = []
    for p in paket:
        if från and p['från'] != från: continue
        if till and p['till'] != till: continue
        if adress and adress not in (p['från'], p['till']): continue
        if protokoll and p['protokoll'] != protokoll: continue
        if efter and p['tid'] < efter: continue
        if före and p['tid'] > före: continue
        resultat.append(p)
    return resultat

def visa(paket):
    """Visar paketen som en tabell under koden."""
    __need_list(paket, 'visa')
    __event('packets', packets=paket[:300], total=len(paket))

def slå_upp(ip):
    """Söker i DHCP-loggen: vilka datorer har haft den här IP-adressen?"""
    ip = __need_ip(ip, 'ip')
    rader = [dict(r) for r in __D['dhcp'] if r['ip'] == ip]
    __event('dhcp', rows=rader, ip=ip)
    return rader

def filer():
    """Listar loggfilerna som säkrats från servern."""
    return sorted(__D['files'].keys())

def läs(filnamn):
    """Returnerar innehållet i en loggfil som text."""
    if filnamn not in __D['files']:
        raise ValueError('Filen "' + str(filnamn) + '" finns inte. Använd filer() för att se vilka som finns.')
    return __D['files'][filnamn]

def hash_av(filnamn):
    """Räknar ut filens SHA-256-hash, ett slags fingeravtryck."""
    return __hashlib.sha256(läs(filnamn).encode('utf-8')).hexdigest()

def manifest():
    """Hashen som IT antecknade när originalloggen säkrades."""
    return __hashlib.sha256(__D['original'].encode('utf-8')).hexdigest()
`

export const PYTHON_DATA = JSON.stringify({
  captures: Object.fromEntries(Object.entries(CAPTURES).map(([id, capture]) => [id, capture.packets])),
  dhcp: DHCP_LOG,
  files: LOG_FILES,
  original: ORIGINAL_DHCP_FILE
})

export const TOOL_REFERENCE: { name: string; text: string }[] = [
  { name: 'ladda("kvall")', text: 'Läser in inspelningen från incidentkvällen som en lista med paket. "igar" ger kvällen innan.' },
  { name: 'filtrera(paket, till="…")', text: 'Behåller paketen som matchar. Villkor: från=, till=, adress= (åt båda hållen), protokoll=, efter="19:40", före="20:00".' },
  { name: 'visa(paket)', text: 'Visar paketen i en tabell.' },
  { name: 'len(lista)', text: 'Inbyggt i Python: räknar hur många saker en lista innehåller.' },
  { name: 'p["storlek"]', text: 'Ett paket är en dictionary. Hämta ett fält med hakparenteser: "nr", "tid", "från", "till", "protokoll", "storlek", "info".' },
  { name: 'slå_upp("10.0.0.23")', text: 'Söker i DHCP-loggen efter vilka datorer som haft adressen.' },
  { name: 'hash_av("fil.log")', text: 'Ger filens SHA-256-fingeravtryck. manifest() ger originalets.' },
  { name: 'läs("fil.log")', text: 'Ger filens innehåll som text.' }
]

/** Turn a raw Python error into something a beginner can act on. */
export function friendlyError(raw: string): string {
  const last = raw.trim().split('\n').filter(Boolean).slice(-1)[0] ?? raw
  const name = /NameError: name '([^']+)' is not defined/.exec(last)
  if (name) return `Python känner inte till namnet ”${name[1]}”. Kontrollera stavningen, eller om du glömt citattecken runt en text.`
  const key = /KeyError: '([^']+)'/.exec(last)
  if (key) return `Paketen har inget fält som heter ”${key[1]}”. Fälten heter: nr, tid, från, till, protokoll, storlek, info.`
  if (last.startsWith('SyntaxError') || last.includes('SyntaxError')) return 'Python förstår inte hur raden är skriven (syntaxfel). Kontrollera parenteser, citattecken och kolon.'
  if (last.startsWith('IndentationError')) return 'Indraget stämmer inte. Raderna inuti en for-loop ska ha fyra mellanslag i början.'
  if (last.includes("unsupported operand type(s) for +")) return 'Du försöker lägga ihop saker som inte går att lägga ihop, till exempel ett tal och ett helt paket. Vilket fält i paketet är ett tal?'
  const message = /^(?:ValueError|TypeError): (.*)$/.exec(last)
  if (message) return message[1]
  return last
}
