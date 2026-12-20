# PIANO.md — SchoolWeb

> Documento operativo per lo sviluppo di SchoolWeb con un agente AI di coding (OpenCode).
> Leggi tutto il file prima di iniziare. Esegui **un solo step alla volta** (sezione 9) e non passare allo step successivo finché i criteri di accettazione non sono soddisfatti.

---

## 1. Visione

SchoolWeb è una web app (PWA) per studenti delle scuole superiori italiane. Si collega al registro elettronico **Classeviva** (Gruppo Spaggiari) e aggiunge ciò che il registro ufficiale non offre: simulazione della media, grafici, calendario intelligente, tracker assenze e, in Fase 2, strumenti collaborativi per l'intera classe.

**Utente target:** studente con account Classeviva di tipo studente.
**Fuori scope (per ora):** account genitore/docente, app native, qualsiasi scrittura su Classeviva (l'app è **sola lettura**).

---

## 2. Vincoli non negoziabili

1. **La password di Classeviva non viene mai salvata**: né nel database, né nei log, né nei cookie, né in analytics. Vive solo in memoria durante la singola richiesta di login.
2. **Sola lettura** verso Classeviva. Nessuna chiamata che modifichi dati.
3. **Privacy di default**: voti, medie, assenze sono visibili solo al proprietario. La vista di classe mostra solo dati aggregati e anonimi. I dati nominali si vedono solo con opt-in esplicito (disattivato di default).
4. **Minimizzazione dei dati**: si salva solo ciò che serve alle funzioni. Mai codice fiscale, data di nascita, indirizzo.
5. **Costo zero per iniziare**: solo tier gratuiti.
6. **Beta chiusa**: accesso solo su invito finché non c'è una revisione legale (sezione 6.6).
7. **Le API di Classeviva sono non ufficiali**: possono cambiare o essere bloccate senza preavviso. Tutto il codice che le tocca sta in un unico modulo isolato (sezione 5).

---

## 3. Funzionalità

### 3.1 MVP — Fase 1 (individuale)

| Funzione | Descrizione |
|---|---|
| **Dashboard voti** | Voti per materia e periodo, ordinati per data, con indicazione del peso. |
| **Grafici andamento** | Andamento della media nel tempo per materia e globale. Confronto tra materie. |
| **Simulatore media** | "Che voto mi serve alla prossima verifica per arrivare a X?". Per materia e per periodo, con voti ipotetici aggiungibili. |
| **Calendario intelligente** | Verifiche, compiti e agenda in un'unica vista. **Alert sovraccarico** (es. ≥3 verifiche in 5 giorni, soglia configurabile). |
| **Tracker assenze** | Assenze, ritardi, uscite anticipate. Percentuale rispetto al limite del 25% del monte ore, con monte ore impostabile dall'utente. |
| **Cache + sync manuale** | I dati vengono copiati in cache a ogni accesso; pulsante "Aggiorna" (richiede di reinserire la password). Indicatore "ultimo aggiornamento". |
| **PWA** | Installabile, mobile-first, consultazione offline dei dati in cache. |

### 3.2 Fase 2 (collaborativa)

- Raggruppamento automatico per classe (sezione 8).
- **Calendario verifiche condiviso**: gli eventi sincronizzati dagli studenti vengono uniti e deduplicati.
- **Bacheca compiti collaborativa**: compiti assegnati, con aggiunte manuali dei compagni.
- **Appunti e materiali condivisi** per materia.
- **Statistiche anonime di classe** (media per verifica, distribuzione voti) con soglia minima di partecipanti (k-anonymity, sezione 6.4).
- **Gruppi di studio**: creazione, partecipanti, data e materia.

### 3.3 Fase 3 (avanzate)

- Account SchoolWeb separato (email/Google) a cui collegare Classeviva.
- Notifiche push (solo per eventi condivisi di classe, vedi limite sync in 5.3).
- Previsione pagella.
- Export PDF di riepilogo.
- Moderazione e segnalazioni per contenuti condivisi.
- Apertura al pubblico (dopo revisione legale).

---

## 4. Architettura tecnica

### 4.1 Stack

| Livello | Scelta | Note |
|---|---|---|
| Framework | **Next.js** (App Router) + **TypeScript** strict | Route Handlers come backend. |
| UI | **Tailwind CSS** + **shadcn/ui** | Mobile-first. |
| Grafici | **Recharts** | |
| Database/Auth/Storage | **Supabase** (Postgres + RLS) | Tier gratuito. Il progetto va in pausa dopo inattività: va bene per la beta. |
| Validazione | **Zod** | Per env, input e risposte Classeviva. |
| Test | **Vitest** (unit) + **Playwright** (e2e) | |
| Rate limiting | Upstash Redis (free) o tabella Supabase | |
| Anti-bot | Cloudflare Turnstile (free) | Sul form di login. |
| Hosting | **Vercel** (Hobby) | Il piano Hobby è per uso non commerciale: ok per la beta. |
| PWA | Manifest + service worker (es. Serwist) | |
| CI | GitHub Actions | lint + typecheck + test a ogni push. |

### 4.2 Flusso generale

```
Browser (PWA)
   │  1. credenziali Classeviva (HTTPS)
   ▼
Next.js Route Handler  ──2. login──►  Classeviva REST
   │  (password solo in memoria,          │
   │   mai loggata né salvata)            │ 3. token Spaggiari (breve durata)
   │ ◄────────────────────────────────────┘
   │  4. fetch dati (voti, assenze, agenda…) con il token
   │  5. normalizza → upsert in cache su Supabase (RLS)
   │  6. emette sessione SchoolWeb (cookie httpOnly)
   ▼
Browser legge SOLO dalla cache Supabase
```

Il browser **non** chiama mai Classeviva direttamente (CORS e sicurezza): passa sempre dal server.

### 4.3 Struttura repository

```
schoolweb/
├─ PIANO.md
├─ AGENTS.md                  # regole per l'agente (sezione 10)
├─ scripts/
│  └─ spike-classeviva.mjs    # Step 0: spike locale, solo lettura
├─ docs/
│  ├─ classeviva-api.md       # endpoint, header, stato di verifica
│  ├─ fixtures/               # output sanitizzato dello spike (Step 0)
│  └─ decisions.md            # decisioni architetturali (ADR brevi)
├─ src/
│  ├─ app/                    # pagine e route handlers
│  ├─ components/
│  ├─ lib/
│  │  ├─ classeviva/          # UNICO modulo che parla con Classeviva
│  │  │  ├─ client.ts
│  │  │  ├─ types.ts          # schemi Zod
│  │  │  ├─ normalize.ts      # Classeviva → modello interno
│  │  │  └─ __fixtures__/     # risposte finte sanitizzate
│  │  ├─ domain/              # logica pura: media, soglie, alert (testabile)
│  │  ├─ supabase/
│  │  ├─ security/            # hash, rate limit, sessione
│  │  └─ env.ts
│  └─ ...
├─ supabase/
│  ├─ migrations/
│  └─ seed.sql
└─ tests/
```

### 4.4 Variabili d'ambiente (validate con Zod all'avvio)

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY      # solo server, mai esposta al client
SUPABASE_JWT_SECRET            # solo server
HASH_PEPPER                    # segreto per HMAC (user_hash, class_key)
SESSION_COOKIE_SECRET
TURNSTILE_SECRET_KEY
```

---

## 5. Integrazione Classeviva

> La fonte di verità per i dettagli è `docs/classeviva-api.md`, aggiornato dopo lo spike reale del 20/12/2026 (login, token, ID studente ed endpoint confermati; alcuni dettagli minori restano aperti). Se i due documenti divergono, vale `docs/classeviva-api.md`.

### 5.1 Endpoint confermati (dettaglio in `docs/classeviva-api.md`)

- Base: `https://web.spaggiari.eu/rest/v1`.
- **Login:** `POST /auth/login`, body `{ ident: null, pass, uid }`. Header: `Content-Type: application/json`, `User-Agent` e `Z-Dev-Apikey` (valori della community, ancora validi). Risposta con `token`, `expire`, nome e cognome. **Token valido ≈ 90 minuti.**
- **Header dati:** `Z-Auth-Token: <token>`.
- **ID studente:** sole cifre dello username (es. `S12345678X` → `12345678`). Confermato funzionante.
- **Dati studente (sola lettura):** `/students/{id}/cards`, `/grades`, `/subjects`, `/periods`, `/absences/details`, `/agenda/all/{YYYYMMDD}/{YYYYMMDD}`, `/calendar/all`, `/lessons/today`. Struttura di ciascuno confermata, vedi `docs/classeviva-api.md` per i campi.
- **Attenzione terminologia:** i periodi si chiamano "Primo/Secondo Periodo" in questa scuola, non "quadrimestre": la UI deve usare il `periodDesc` restituito dall'API, non un'etichetta fissa.
- **Vietati** (scrivono o cambiano stato): invio/upload/rimozione sui compiti, lettura/adesione in bacheca (segna come letto), cambio password/email.
- Ancora aperti (non bloccanti per l'MVP): significato di alcuni codici evento minori, convenzione esatta di `dayOfWeek` nel calendario — elenco completo in `docs/classeviva-api.md`.

### 5.2 Regole del modulo `lib/classeviva`

1. Unico punto di contatto con Classeviva. Nessun altro file fa `fetch` verso Spaggiari.
2. Ogni risposta passa da uno **schema Zod**. Se lo schema fallisce: errore esplicito `ClasseviviaSchemaError` (utile per accorgersi quando l'API cambia).
3. Normalizzazione in un modello interno stabile (`Grade`, `Absence`, `AgendaEvent`, `Subject`, `Period`). Il resto dell'app non conosce i formati Spaggiari.
4. Timeout, retry con backoff (max 2), gestione 401/403/429/5xx con errori tipizzati.
5. Nessun log di header, token o body di login.
6. Test solo su **fixture sanitizzate**: mai credenziali reali nel repo o nei prompt all'agente.
7. Accettare solo account di tipo **studente**; gli altri vengono rifiutati con messaggio chiaro.

### 5.3 Limite strutturale: sync solo ad accesso attivo

Il token Spaggiari ha vita breve e non si può rinnovare senza la password, che non salviamo. Conseguenze:

- La sincronizzazione avviene **solo quando l'utente fa login** o preme "Aggiorna".
- Non esistono job in background sui dati personali.
- Il token Spaggiari non viene salvato nel database: resta solo per la durata della richiesta (o in un cookie cifrato httpOnly a scadenza breve, se serve per più chiamate consecutive).
- L'interfaccia mostra sempre "Dati aggiornati al …".

---

## 6. Sicurezza e privacy

### 6.1 Gestione credenziali
- Il form di login invia a un Route Handler server-side via HTTPS.
- La password non entra in nessuna variabile persistente, nessun log, nessun error tracker (configurare lo scrubbing).
- Nessuno strumento di analytics sulla pagina di login.
- Password manager del browser supportato (attributi `autocomplete` corretti).

### 6.2 Il login è un proxy verso Classeviva: va protetto
Un endpoint di login può essere abusato per fare brute force su Classeviva. Misure obbligatorie:
- Rate limit per IP e per `user_hash` (es. 5 tentativi / 15 minuti).
- Turnstile sul form.
- Risposte generiche agli errori (niente enumerazione di utenti).
- Blocco temporaneo dopo ripetuti fallimenti.

### 6.3 Sessione SchoolWeb
- All'identità Classeviva si associa un utente interno con `user_hash = HMAC-SHA256(HASH_PEPPER, codice_scuola | identificativo_utente)`. L'identificativo Classeviva in chiaro non viene salvato.
- Sessione emessa dal server (JWT firmato compatibile con Supabase, `sub` = id utente interno) in cookie **httpOnly, Secure, SameSite=Lax**, durata limitata (es. 14 giorni).
- Con la sessione scaduta o attiva, i dati in cache restano leggibili; l'aggiornamento richiede nuovo login Classeviva.
- *Da verificare nello Step 4:* il modo più semplice per far funzionare `auth.uid()` nelle RLS con login custom (JWT firmato con il secret Supabase vs utente Supabase sintetico con sessione generata lato admin). Documentare la scelta in `docs/decisions.md`.

### 6.4 Row Level Security (RLS) — obbligatoria su ogni tabella
- Tabelle personali: `user_id = auth.uid()`.
- Tabelle di classe: accesso solo ai membri della classe (funzione SQL `is_class_member(class_id)`).
- **Statistiche di classe:** calcolate lato server/SQL, mostrate solo con almeno **5 contributori** (k-anonymity). Con meno di 5, la vista mostra "dati insufficienti".
- Opt-in nominale: i dettagli individuali sono visibili ai compagni solo se `share_names = true` per quel membro.
- La `service_role` key si usa solo in codice server, mai nel client.

### 6.5 Dati e retention
- Si salva: voti, materie, assenze, eventi agenda, periodi. Nome visualizzato solo se l'utente lo imposta.
- Non si salva: password, codice fiscale, data di nascita, indirizzo, contatti.
- Cancellazione account = eliminazione di tutti i dati dell'utente (hard delete) con un pulsante nelle impostazioni.
- Pulizia automatica: cache di utenti inattivi da oltre 90 giorni.
- Header di sicurezza: CSP, HSTS, X-Content-Type-Options, Referrer-Policy.

### 6.6 Aspetti legali (da affrontare prima dell'apertura pubblica)
- **Minori:** in Italia il consenso digitale autonomo si ha dai 14 anni; sotto i 14 serve il consenso del genitore. Decidere se bloccare l'accesso sotto i 14 o gestire il consenso.
- Informativa privacy e pagina "Come usiamo i tuoi dati" in italiano semplice, con consenso esplicito al primo accesso (versione e data salvate).
- **Termini di Spaggiari:** l'uso delle API non ufficiali può violarli e l'accesso può essere bloccato. Rischio da accettare consapevolmente, motivo in più per la beta ristretta.
- Prima di aprire al pubblico: parere di un legale o consulente privacy (valutare anche una DPIA).

---

## 7. Modello dati (allineato ai dati reali dello Step 0)

Tutte le tabelle hanno `id uuid pk`, `created_at`, e RLS attiva.

**Utenti e accesso**
- `profiles` — `id` (= auth uid), `user_hash` unique, `display_name` null, `consent_version`, `consent_at`, `share_names` bool default false, `monte_ore_annuo` null, `last_sync_at`, `deleted_at`.
- `invites` — `code_hash`, `used_by` null, `used_at` null, `expires_at`. (Whitelist beta: codici monouso.)

**Cache Classeviva (per utente)** — campi allineati ai dati reali dello spike (Step 0)
- `subjects` — `user_id`, `external_id`, `name`, `sort_order`. (I nomi dei docenti **non** si salvano: minimizzazione dei dati.)
- `periods` — `user_id`, `external_id`, `code`, `position`, `label` (da `periodLabel`, mai fisso nel codice), `is_final`, `start`, `end`.
- `grades` — `user_id`, `external_id` (`evtId`), `subject_id`, `period_id`, `value numeric null` (`decimalValue`, può essere null), `display text` (`displayValue`, es. "9-"), `weight numeric` (`weightFactor`), `counts_in_average bool` (inverso di `noAverage`), `canceled bool`, `component` (`componentDesc`: Scritto/Grafico, Orale, Pratico), `date`. Unique `(user_id, external_id)`.
- `absences` — `user_id`, `external_id`, `type` (da `evtCode`: `ABA0` assenza, `ABR0` ritardo; uscite anticipate da chiarire), `date`, `hour_position` null (`evtHPos`), `hours` null (`evtValue`), `justified bool`. (Il motivo della giustificazione, testo libero, **non** si salva.)
- `agenda_events` — `user_id`, `external_id`, `type` (da `evtCode`: `AGNT`, `AGCR`, altri da mappare), `starts_at`, `ends_at`, `full_day bool`, `subject_id` null, `notes` null. (`authorName` e `classDesc` **non** si salvano.)
- `sync_runs` — `user_id`, `started_at`, `finished_at`, `status`, `error_code` null.
- `school_days` — `user_id`, `date`, `status` (`SD` lezione, `HD` vacanza, `NW` non lavorativo — ipotesi da confermare), dalla `calendar/all`.

**Personali**
- `tasks` — checklist personale: `user_id`, `title`, `due_date`, `done`.
- `sim_scenarios` — voti ipotetici salvati dal simulatore.

**Fase 2 (classe)**
- `classes` — `class_key` unique (hash, sezione 8), `school_year`, `label` null.
- `class_members` — `class_id`, `user_id`, `role` (member/admin), `share_names`, `joined_at`.
- `class_events` — verifiche/compiti condivisi: `class_id`, `date`, `subject_name`, `type`, `title`, `source` (sync/manuale), `dedupe_key`.
- `class_homework` — `class_id`, `subject_name`, `due_date`, `text`, `created_by`.
- `class_notes` — `class_id`, `subject_name`, `title`, `storage_path`, `created_by`.
- `study_groups`, `study_group_members`.
- `reports` — segnalazioni contenuti.

---

## 8. Raggruppamento automatico per classe

**Obiettivo:** unire gli studenti della stessa classe senza codici da scambiarsi e senza esporre dati.

1. Dopo il login si leggono da `cards`: `miurSchoolCode` (scuola) e `miurDivisionCode` (sezione/classe), confermati dallo spike dello Step 0. *(Da verificare con un secondo account della stessa classe: che i due valori combacino tra compagni. Se `miurDivisionCode` risultasse assente o instabile per qualche scuola, usare come ripiego il `classDesc` testuale dell'agenda, solo dentro l'hash, mai in chiaro.)*
2. Si calcola `class_key = HMAC-SHA256(HASH_PEPPER, codice_scuola | id_classe | anno_scolastico)`. I valori in chiaro non vengono salvati.
3. Se esiste una classe con quel `class_key` l'utente viene aggiunto come membro, altrimenti la classe viene creata.
4. Il fatto di aver superato un login Classeviva valido prova l'appartenenza alla classe: nessuno può entrare in una classe senza esserne studente.
5. Cambio anno scolastico = nuovo `class_key` → nuova classe. L'utente può uscire dalla classe in qualsiasi momento.
6. **Difese:** un utente appartiene a una sola classe per anno; un ruolo admin (il primo membro) può rimuovere contenuti ma non vedere dati personali altrui.

---

## 9. Roadmap a step (per OpenCode)

> Per ogni step: **Obiettivo → Attività → Criteri di accettazione**. Un commit atomico (o pochi) per step. Nessuno step finisce con test rossi.

### FASE 1 — MVP individuale

**Step 0 — Spike API** ✅ **completato (20/12/2026)**
- *Obiettivo:* verificare come risponde davvero Classeviva e produrre fixture sanitizzate.
- *Risultato:* login, token (`Z-Auth-Token`, durata ≈ 90 minuti) e regola per l'ID studente **confermati** con una chiamata reale; struttura di tutti gli 8 endpoint dell'MVP confermata. Dettaglio completo in `docs/classeviva-api.md`. Fixture sanitizzate in `docs/fixtures/` (controllate a mano da Edoardo, nessun dato personale residuo tranne `classDesc`, segnalato e da trattare come sensibile nel modulo di normalizzazione).
- *Note per gli step successivi:*
  - I periodi scolastici si chiamano "Primo/Secondo Periodo" (non "quadrimestre"): usare sempre `periodDesc`/`periodLabel` dall'API, mai un'etichetta fissa nel codice o nella UI.
  - `miurSchoolCode` + `miurDivisionCode` (da `cards`) sono i candidati migliori per il `class_key` di Fase 2 (sezione 8), più solidi del testo libero `classDesc` dell'agenda.
  - Restano alcuni dettagli minori aperti (vedi `docs/classeviva-api.md`, sezione "Domande ancora aperte"): non bloccano l'MVP, da verificare quando emergono nei test reali (Step 3 e seguenti).
- *Accettazione:* ✅ fixture sanitizzate presenti per cards, grades, subjects, periods, absences, agenda, calendar, lessons_today. **L'agente non ha mai ricevuto credenziali reali, password o token.**

**Step 1 — Bootstrap progetto**
- *Attività:* Next.js + TypeScript strict + Tailwind + shadcn/ui; ESLint, Prettier; Vitest e Playwright; `lib/env.ts` con Zod; Supabase CLI in locale; GitHub Actions (lint, typecheck, test); `AGENTS.md`; layout mobile-first con tema chiaro/scuro.
- *Accettazione:* `pnpm dev` parte, la CI è verde, l'avvio fallisce con messaggio chiaro se mancano variabili d'ambiente.

**Step 2 — Database e RLS**
- *Attività:* migrazioni per le tabelle della sezione 7 (Fase 1); RLS su tutte; seed di sviluppo con dati finti; test SQL/integrazione che dimostrano che un utente non legge i dati di un altro.
- *Accettazione:* test RLS verdi (accesso negato tra utenti diversi, accesso anonimo negato).

**Step 3 — Modulo `lib/classeviva`**
- *Attività:* client, schemi Zod, normalizzazione, errori tipizzati, timeout/retry, parsing dei voti (`+`, `-`, `½`) in valore numerico; tutto testato su fixture.
- *Accettazione:* copertura test sul modulo; nessun `fetch` verso Spaggiari fuori da `lib/classeviva`; nessun log di dati sensibili (verificato da test o lint rule).

**Step 4 — Autenticazione e sessione**
- *Attività:* pagina di login, Route Handler, Turnstile, rate limit, creazione `profiles` con `user_hash`, sessione in cookie httpOnly, codice invito monouso, schermata di consenso, logout, **cancellazione account**. Rifiuto account non studente.
- *Accettazione:* test e2e con Classeviva simulato (mock); la password non compare in log, DB o cookie (test che lo verifica); rate limit funzionante.

**Step 5 — Motore di sync**
- *Attività:* dopo il login, sync idempotente verso la cache (upsert su `external_id`), `sync_runs`, gestione errori parziali, pulsante "Aggiorna" che richiede nuova password, indicatore "ultimo aggiornamento".
- *Accettazione:* due sync consecutive non creano duplicati; un errore a metà non corrompe la cache; test su fixture.

**Step 6 — Dashboard voti e grafici**
- *Attività:* elenco voti per materia/periodo, media per materia e globale (rispettando peso e `counts_in_average`), grafici di andamento con Recharts, stati vuoti e di caricamento.
- *Accettazione:* funzioni di calcolo in `lib/domain` con test unitari (casi limite: nessun voto, voti non numerici, pesi diversi).

**Step 7 — Simulatore media**
- *Attività:* UI e logica "voto necessario per raggiungere X" per materia e periodo; aggiunta di voti ipotetici con peso; salvataggio scenari.
- *Accettazione:* test unitari sulla formula, incluso il caso "obiettivo irraggiungibile" con messaggio chiaro.

**Step 8 — Calendario e alert sovraccarico**
- *Attività:* vista mese/settimana/lista unificata di verifiche, compiti, agenda; checklist compiti personale; regola alert configurabile (default ≥3 verifiche in 5 giorni); evidenziazione dei giorni critici.
- *Accettazione:* test unitari della regola di sovraccarico (finestre a cavallo di weekend e festività non gestite → documentato come limite noto).

**Step 9 — Tracker assenze**
- *Attività:* elenco assenze/ritardi/uscite, impostazione del monte ore annuo da parte dell'utente, calcolo percentuale rispetto al 25%, avviso al raggiungimento di soglie (es. 15%, 20%).
- *Accettazione:* test sul calcolo; messaggio esplicito che il valore è una stima basata sul monte ore inserito dall'utente.

**Step 10 — PWA**
- *Attività:* manifest, icone, service worker, lettura offline dei dati in cache, prompt di installazione, aspetto mobile curato.
- *Accettazione:* Lighthouse PWA ok; app installabile e consultabile offline (sola lettura).

**Step 11 — Hardening e beta chiusa**
- *Attività:* header di sicurezza (CSP, HSTS…), pagina privacy e termini in italiano semplice, scrubbing errori, backup/export dati utente, pulizia dati inattivi, revisione RLS finale, deploy su Vercel + Supabase, generazione inviti per la classe.
- *Accettazione:* checklist di sezione 11 completata; beta attiva con la tua classe.

### FASE 2 — Collaborativa

**Step 12 — Raggruppamento classi** (sezione 8): `class_key`, creazione/ingresso automatico, uscita dalla classe, pagina "La mia classe" con solo il numero di membri.
**Step 13 — Calendario verifiche condiviso:** unione e deduplica (`dedupe_key`) degli eventi dei membri, aggiunta manuale, conflitti evidenziati.
**Step 14 — Bacheca compiti collaborativa:** inserimento, modifica, spunta; storico.
**Step 15 — Appunti e materiali:** upload su Supabase Storage con limiti di dimensione e tipo, RLS sul bucket, segnalazione contenuti.
**Step 16 — Statistiche anonime:** media per verifica e distribuzione, solo con ≥5 contributori; opt-in per condividere i propri dati nelle statistiche; opt-in nominale separato.
**Step 17 — Gruppi di studio:** creazione, iscrizione, data/materia, promemoria nel calendario.
*Accettazione comune Fase 2:* test RLS che dimostrano che nessun dato personale di un membro è leggibile da altri senza opt-in.

### FASE 3 — Avanzate
- Account SchoolWeb separato (email/Google) con collegamento a Classeviva.
- Notifiche push per eventi condivisi di classe.
- Previsione pagella, export PDF, moderazione avanzata.
- Revisione legale e apertura al pubblico.

---

## 10. Regole per l'agente AI (copiare in `AGENTS.md`)

1. Esegui **uno step per volta**, nell'ordine di questo file. Prima di iniziare, riassumi lo step e i criteri di accettazione.
2. **Non chiedere né usare mai credenziali reali di Classeviva.** Usa solo fixture e mock.
3. Non salvare, loggare o stampare password, token o dati personali. Mai nel codice, nei test, nei commit.
4. Tutto il codice che parla con Classeviva sta in `src/lib/classeviva`. Non aggirare questa regola.
5. Ogni tabella ha RLS. Ogni nuova tabella arriva con test RLS.
6. La logica di dominio (medie, soglie, alert) è in funzioni pure in `src/lib/domain`, con test unitari.
7. Non modificare migrazioni già applicate: crea una nuova migrazione.
8. TypeScript strict, nessun `any` senza commento motivato. Input validati con Zod.
9. Non aggiungere dipendenze non necessarie; se serve una nuova libreria, spiega perché nel messaggio di commit.
10. Se un'assunzione di questo piano risulta falsa (es. un campo API non esiste), **fermati e segnalalo**: non inventare. Aggiorna `docs/classeviva-api.md` o `docs/decisions.md`.
11. Commit piccoli e descrittivi (Conventional Commits). Test, lint e typecheck verdi prima di chiudere uno step.
12. Cose fuori scope di questo piano (scrittura su Classeviva, account genitori, app native) non vanno implementate.

---

## 11. Checklist pre-lancio beta

- [ ] Nessuna password in DB, log, cookie, error tracker (verificato)
- [ ] RLS attiva su tutte le tabelle, test verdi
- [ ] Rate limit e Turnstile attivi sul login
- [ ] Consenso esplicito salvato con versione e data
- [ ] Pagina privacy in italiano semplice
- [ ] Cancellazione account funzionante (hard delete)
- [ ] Header di sicurezza attivi
- [ ] Accesso solo su invito
- [ ] Piano B documentato se Spaggiari blocca o cambia le API
- [ ] Decisione presa sugli utenti sotto i 14 anni

---

## 12. Rischi principali

| Rischio | Impatto | Mitigazione |
|---|---|---|
| API non ufficiali cambiano o vengono bloccate | Alto | Modulo isolato, schemi Zod, errore esplicito, beta ristretta, cache che resta consultabile |
| Violazione dei termini di Spaggiari | Alto | Solo lettura, beta chiusa, parere legale prima dell'apertura |
| Dati di minori | Alto | Minimizzazione, consenso, cancellazione, nessun dato non necessario |
| Login usato come proxy di brute force | Medio | Rate limit, Turnstile, blocchi temporanei |
| Ricostruzione dei voti altrui da statistiche | Medio | k-anonymity ≥5, nessun dato nominale senza opt-in |
| Limiti dei tier gratuiti (pausa Supabase, quote) | Basso | Accettabili in beta; monitorare prima della crescita |
| Impossibilità di sync in background | Medio | Chiaro nella UX: dati aggiornati all'accesso, indicatore di freschezza |
