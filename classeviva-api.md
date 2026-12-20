# Classeviva REST API — note per SchoolWeb

> API **non ufficiali** (usate dall'app Spaggiari e da client della community). Possono cambiare o essere bloccate senza preavviso.
> Ogni informazione ha uno stato: **[FONTE]** trovata in documentazione pubblica della community, **[DA VERIFICARE]** non confermata da fonti lette, da chiudere con lo spike (`scripts/spike-classeviva.mjs`).
> Ultimo aggiornamento: 16 dicembre 2026 (ricerca documentale, nessuna chiamata reale ancora eseguita).

## Fonti consultate

- Gist community con elenco endpoint e header (giugno 2023): https://gist.github.com/Gabboxl/11011a49eeb0f699eba7b3efa091b0cb
- Documentazione del wrapper Python `aiocvv` (client e moduli studenti): https://aiocvv.readthedocs.io/en/latest/api/client.html e https://aiocvv.readthedocs.io/en/latest/api/modules.html
- Il wrapper `aiocvv` rimanda a una documentazione REST pubblicata da Spaggiari, **non consultata** (non raggiungibile dal mio strumento): `https://web.spaggiari.eu/rest/v1/docs/html` e `/docs/plaintext`. Da aprire a mano (vedi Step 0, parte umana).

## Base URL

| Info | Stato |
|---|---|
| `https://web.spaggiari.eu/rest/v1` | [FONTE] gist + aiocvv |
| Anni scolastici passati: `https://webYY.spaggiari.eu/rest/v1` (YY = ultime due cifre dell'anno iniziale, es. `web24` per il 2024-2025) | [FONTE] aiocvv. Irrilevante per l'MVP (serve solo l'anno corrente) |

## Header

| Header | Valore | Stato |
|---|---|---|
| `Content-Type` | `application/json` | [FONTE] gist |
| `User-Agent` | `CVVS/std/4.2.3 Android/10` | [FONTE] gist (2023); versione possibilmente obsoleta |
| `Z-Dev-Apikey` | `Tg1NWEwNGIgIC0K` | [FONTE] gist (2023); chiave pubblica usata dalla community, possibilmente obsoleta |
| `Z-Auth-Token` (token di sessione sulle chiamate dati) | token ottenuto dal login | **[DA VERIFICARE]** non confermato dalle fonti lette |

## Login

| Info | Stato |
|---|---|
| Endpoint `POST /auth/login` | [FONTE] gist |
| Body JSON con campi `ident`, `pass`, `uid` (`ident` = null) | **[DA VERIFICARE]** |
| Risposta con `token`, `ident`, `firstName`, `lastName`, `release`, `expire` | **[DA VERIFICARE]** |
| Durata del token (stima: circa 1 ora) | **[DA VERIFICARE]** — lo spike la misura (`tokenLifetimeMinutes` nel report) |
| Esistono altri flussi (`/auth/ticket`, login SPID `/auth/spidlogin`) | [FONTE] gist. Fuori scope per l'MVP |

## Endpoint studente utili all'MVP (sola lettura)

`{id}` = identificativo studente. **Regola per ricavarlo dall'ident di login: [DA VERIFICARE]** (ipotesi: solo le cifre, senza lettera iniziale e finale; lo spike usa questa ipotesi).

| Funzione | Endpoint | Stato |
|---|---|---|
| Scheda utente (scuola, ecc.) | `/students/{id}/cards` | [FONTE] gist |
| Voti | `/students/{id}/grades` (opzionale filtro per materia) | [FONTE] aiocvv |
| Materie | `/students/{id}/subjects` | [FONTE] gist + aiocvv |
| Periodi | `/students/{id}/periods` | [FONTE] aiocvv |
| Assenze | `/students/{id}/absences/details/{begin}/{end}` (date opzionali nel wrapper) | [FONTE] gist + aiocvv. Formato data **[DA VERIFICARE]** (ipotesi `YYYYMMDD`) |
| Agenda (verifiche, compiti, eventi) | `/students/{id}/agenda/all/{begin}/{end}` (filtro per `event_code` nel wrapper) | [FONTE] gist + aiocvv. Formato data **[DA VERIFICARE]** |
| Calendario scolastico (giorni lavorativi, festivi) | `/students/{id}/calendar/all` | [FONTE] gist + aiocvv |
| Lezioni | `/students/{id}/lessons/today`, `/students/{id}/lessons/{start}/{end}` | [FONTE] gist |
| Panoramica in una chiamata (agenda, lezioni, eventi, voti, note di un periodo) | `overview` nel wrapper aiocvv | [FONTE] aiocvv. Percorso esatto **[DA VERIFICARE]** |
| Compiti | `/students/{id}/homeworks` | [FONTE] gist. Probabilmente ridondante con l'agenda |

## Endpoint da NON usare (scrivono o cambiano stato)

SchoolWeb è **sola lettura**. Vietati nel modulo `lib/classeviva`:

- `homeworks/insertStudentMsg`, `homeworks/uploadStudentFile`, `homeworks/removeStudentFile`, `homeworks/setTeacherMsgStatus` — modificano dati.
- Lettura/adesione di comunicazioni in bacheca (`noticeboard` read/join): secondo la documentazione di `aiocvv` **segna la comunicazione come letta** su Classeviva, quindi ha un effetto collaterale. Non necessario per l'MVP.
- `xauth/changepassword`, `xauth/requestemail`, `xauth/sendemail`, `auth/minigame`.

## Tipi di utente

Il wrapper distingue studente, genitore e docente; i genitori usano un modulo con endpoint diversi. **MVP: solo account studente** (gli altri vanno rifiutati con messaggio chiaro). [FONTE] aiocvv. Come riconoscere il tipo dall'ident: **[DA VERIFICARE]** (ipotesi: la lettera iniziale, `S` per studente).

## Domande aperte da chiudere con lo spike

- [ ] Header del token: è davvero `Z-Auth-Token`?
- [ ] Forma esatta di body e risposta del login; codici d'errore per credenziali sbagliate.
- [ ] Regola per ricavare `{id}` dall'ident.
- [ ] Durata effettiva del token.
- [ ] Formato delle date nei path (`YYYYMMDD`?) e nelle risposte.
- [ ] Campi dei voti: valore numerico, testo ("7+", "7½"), peso, flag di esclusione dalla media, periodo, tipo di prova, data.
- [ ] Come ricavare **scuola e classe**: quali campi di `cards`/altri endpoint contengono un codice scuola e un identificativo di classe affidabili (vedi `classHints` nel report). Serve per il `class_key` della Fase 2.
- [ ] Come ricavare il **monte ore** (probabilmente non disponibile: input manuale dell'utente).
- [ ] Gli endpoint funzionano ancora con la chiave/User-Agent della community (2023)?
- [ ] Le pagine `https://web.spaggiari.eu/rest/v1/docs/html` e `/docs/plaintext` sono accessibili? Se sì, salvarle in `docs/spaggiari-docs/`.

## Esempi sanitizzati

Generati da `scripts/spike-classeviva.mjs` in `docs/fixtures/` (`*.sample.json` + `_report.json`). **Non ancora generati.**
