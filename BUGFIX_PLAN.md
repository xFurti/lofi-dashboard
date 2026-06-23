# Lo-Fi Dev Dashboard — Bug Fix e Migliorie

3 bug segnalati dall'utente + un'idea di configurazione.

## Bug 1 — Chat non funzionante: "L'AI ha bisogno di un caffè"

**Diagnosi**: Due problemi paralleli:
- (A) L'handler `useInput` nel `CompanionPanel` confligge con quello del `Timer`. Ink ha un solo handler `useInput` attivo per volta — quando due componenti ne registrano, l'ultimo vince o si sovrappongono in modo imprevedibile. Risultato: i tasti non arrivano dove devono.
- (B) Il `catch` in `useChat` sopprime l'errore — non sappiamo perché Gemini restituisca "ha bisogno di un caffè" (potrebbe essere un errore di rete, quota, chiave, o anche solo che l'handler non cattura i tasti e quindi l'utente non riesce a scrivere).

**Soluzione**: Un solo `useInput` a livello di `App` che smista i tasti:
- Spazio (input="") o "r" → invoca callback del Pomodoro
- Enter con testo → invia messaggio alla chat
- Backspace → cancella l'ultimo carattere dell'input
- Escape → pulisce l'input
- Caratteri normali → aggiunge all'input buffer

```mermaid
graph TD
  App["useInput globale in App"] --> Timer["Timer: Spazio=pausa, R=reset"]
  App --> Chat["CompanionPanel: caratteri+Enter"]
  App --> Statistiche["Nessun input"]
```

**Commit**: `fix: move single useInput handler to App to fix key conflicts`

## Bug 2 — Git stats: quale repo?

**Fix**: Configurazione via `.env`. Aggiungere a `.env.example`:
```
# Path del repo o cartella da cui leggere le statistiche git
# Lasciare vuoto per usare il repo corrente
# Esempio: C:\Users\bassa\Desktop\Lavoro
STATS_PATH=
```

Se `STATS_PATH` è vuoto → usa il repo corrente (`.`).
Se è una cartella → raccoglie stats da tutti i repo `.git` figli.
Se è un repo specifico → raccoglie solo da quel repo.

L'hook `useGitStats` legge `process.env.STATS_PATH` e usa `cwd` nei comandi `execSync`.

**Commit**: `feat: add STATS_PATH env config for git statistics scope`

## Bug 3 — Doppio "Buonasera - data - ora"

**Diagnosi**: Il `ClockHeader` nel codice appare una volta sola. Il problema è quasi certamente nel rendering Ink: quando Ink non riesce a fare il clear del frame correttamente, l'output si accumula riga per riga. Il `ClockHeader` ha `justifyContent="center"` ma è in un `Box` senza constraints di larghezza, e il `gap={1}` nel Box principale potrebbe creare spazi che Ink non pulisce.

**Fix**:
1. Il `Box` principale di `App` dovrebbe avere `flexDirection="column"` e occupare tutta l'altezza disponibile
2. `ClockHeader` dovrebbe avere `flexShrink: 0` per non essere compresso
3. Rimuovere eventuali spazi/gap superflui che causano rendering duplicato
4. Verificare che non ci siano doppi render (es. `React.StrictMode` che monta due volte)

**Commit**: `fix: fix clock header rendering to prevent duplication`

## Bug 4 — Error logging in useChat

**Fix**: Aggiungere `console.error` nel `catch` di `useChat` per loggare l'errore vero. Scrivere su stderr così non inquina il terminale ma si vede nei log di debug.

**Commit**: `fix: add error logging in useChat for debugging`

## Ordine di esecuzione

1. FASE 1 (critico — risolve la chat, il problema più grave)
2. FASE 4 (capire perché Gemini fallisce)
3. FASE 3 (fix visuale del clock)
4. FASE 2 (feature aggiuntiva per le stats)

## Verifica finale

- `npx tsc --noEmit` pulito
- `npm run dev` nel terminale interattivo: chat funzionante, stats con path configurabile, clock non duplicato
