# Classeviva REST API — note per SchoolWeb

> API **non ufficiali**. Possono cambiare o essere bloccate senza preavviso.
> Stato per ogni informazione: **[CONFERMATO]** verificato con una chiamata reale (spike del 20/12/2026, account studente, fixture in `docs/fixtures/`), **[FONTE]** solo da documentazione pubblica della community, **[IPOTESI]** dedotto dai dati ma non certo, **[APERTO]** ancora da chiarire.
> Ultimo aggiornamento: 20 dicembre 2026.

## Fonti

- Gist community (header, lista endpoint, 2023): https://gist.github.com/Gabboxl/11011a49eeb0f699eba7b3efa091b0cb
- Wrapper Python `aiocvv`: https://aiocvv.readthedocs.io/en/latest/api/client.html, /modules.html
- Documentazione ufficiale Spaggiari (`/rest/v1/docs/html`, `/docs/plaintext`): **[CONFERMATO] non accessibile** (pagina vuota per Edoardo, 20/12/2026). Non disponibile come fonte.
- Spike reale: login + 8 endpoint, account studente, formato username `S12345678X` (lettera, 8 cifre, lettera). Fixture sanitizzate in `docs/fixtures/`.

## Base URL, header, login

| Info | Stato |
|---|---|
| Base `https://web.spaggiari.eu/rest/v1` | [CONFERMATO] |
| Header richiesta: `Content-Type: application/json`, `User-Agent: CVVS/std/4.2.3 Android/10`, `Z-Dev-Apikey: Tg1NWEwNGIgIC0K` | [CONFERMATO] — ancora validi nel 2026 nonostante risalgano al 2023 |
| `POST /auth/login`, body `{ ident: null, pass, uid }` | [CONFERMATO] — HTTP 200 |
| Risposta login: `ident`, `firstName`, `lastName`, `showPwdChangeReminder` (bool), `token`, `tokenAP` (scopo **[APERTO]**), `release`, `expire` | [CONFERMATO] (struttura) |
| Header per le chiamate dati: `Z-Auth-Token: <token>` | [CONFERMATO] — tutte le chiamate successive hanno risposto 200 |
| Durata token | [CONFERMATO] **≈ 90 minuti** |
| ID studente = sole cifre di `ident`/username (es. da `S12345678X` → `12345678`) | [CONFERMATO] — tutte le chiamate con questo ID hanno risposto 200 |
| Tipo utente studente: `usrType: "S"` in `cards` | [CONFERMATO] |

## Dati studente (sola lettura) — struttura confermata

### `cards` → `/students/{id}/cards`
Campi: `ident`, `usrType`, `usrId`, `miurSchoolCode`, `miurDivisionCode`, `firstName`, `lastName`, `birthDate`, `fiscalCode`, `schCode`, `schName`, `schDedication`, `schCity`, `schProv`. [CONFERMATO]
→ **Chiave scuola+classe (Fase 2):** `miurSchoolCode` + `miurDivisionCode` sembrano il codice MIUR di scuola e sezione/classe — candidati naturali per il `class_key` (sezione 8), più solidi del testo libero `classDesc`. [IPOTESI, da confermare con un secondo account della stessa classe]

### `grades` → `/students/{id}/grades`
Per voto: `subjectId`, `subjectDesc`, `evtId`, `evtCode` (es. `GRV0`), `evtDate` (`YYYY-MM-DD`), `decimalValue` (numero o `null`), `displayValue` (es. `"10-"`, `"9-"`, `"6+"`), `componentDesc` (**`"Scritto/Grafico"`, `"Orale"`, `"Pratico"`**), `weightFactor` (es. `1`, `0.75`), `noAverage` (bool — inverso del nostro `counts_in_average`), `periodPos`/`periodDesc`, `notesForFamily`, `canceled`, `teacherName`. [CONFERMATO]
- `decimalValue` può essere `null` anche con un `displayValue` presente: nella UI il simulatore deve gestire questo caso. [CONFERMATO, caso osservato]
- Nessun voto con `noAverage: true` nel campione: comportamento da gestire comunque in base allo schema. [APERTO — meccanismo visto ma non testato su un voto reale escluso]

### `subjects` → `/students/{id}/subjects`
`id`, `description`, `order`, `teachers[].{teacherId, teacherName}`. Una materia può avere più docenti. [CONFERMATO]

### `periods` → `/students/{id}/periods`
`periodCode`, `periodPos`, `periodDesc`, `periodLabel`, `isFinal` (bool), `dateStart`, `dateEnd`. **Nel campione reale: 2 periodi, "Primo Periodo" e "Secondo Periodo" (non "quadrimestre"), con `periodPos` 1 e 3** (manca 2: probabilmente riservato a una pagella intermedia non esposta da questo endpoint). [CONFERMATO] — **la nomenclatura dei periodi varia da scuola a scuola** (trimestre/pentamestre vs quadrimestre): PIANO.md e la UI non devono dare per scontato "quadrimestre", vanno usati i `periodDesc`/`periodLabel` restituiti dall'API.

### `absences/details` → `/students/{id}/absences/details`
`evtId`, `evtCode` (**`ABA0`** = assenza intera, **`ABR0`** = ritardo), `evtDate` (`YYYY-MM-DD`), `evtHPos` (posizione ora, solo sui ritardi), `evtValue` (ore coinvolte, solo sui ritardi), `evtTime`, `isJustified`, `justifReasonCode`/`Desc`, `hoursAbsence` (array, vuoto nel campione), `webJustifStatus`. [CONFERMATO] — `evtHPos`/`evtValue` sembrano "a che ora" e "per quante ore" del ritardo. [IPOTESI]
- **Nessun evento di uscita anticipata nel campione** (solo `ABA0`/`ABR0`): il codice per le uscite resta **[APERTO]**.

### `agenda/all/{begin}/{end}` → `/students/{id}/agenda/all/{yyyymmdd}/{yyyymmdd}`
Formato date nel path confermato: `YYYYMMDD`. [CONFERMATO]
Campi: `evtId`, `evtCode` (visti **`AGNT`**, **`AGCR`** — probabilmente nota/verifica vs colloquio/ricevimento, significato esatto **[APERTO]**), `evtDatetimeBegin`/`End` (ISO con timezone), `isFullDay`, `notes`, `authorName`, **`classDesc`** (testo libero, es. `"4CSIA SISTEMI INFORMATIVI AZIENDALI"`), `subjectId`/`subjectDesc` (risultati `null` nel campione — possibile differenza tra "evento" e "verifica legata a una materia"), `homeworkId`. [CONFERMATO]
- ⚠️ **`classDesc` contiene il nome leggibile della classe** (nelle fixture ora oscurato; lo script di spike lo oscura dalla versione aggiornata). Da trattare come dato da **non mostrare mai in chiaro nella vista di classe condivisa** e da non salvare in testo libero lato server (va solo nell'hash del `class_key`, sezione 8). Aggiornare il modulo `lib/classeviva/normalize.ts` per non esporlo a valle, se non per uso interno al calcolo dell'hash.

### `calendar/all` → `/students/{id}/calendar/all`
`dayDate`, `dayOfWeek` (numerico, convenzione **[APERTO]** — sembra 1 = domenica), `dayStatus` con tre valori osservati: **`SD`** (giorno di lezione), **`HD`** (vacanza/festivo), **`NW`** (non lavorativo, es. domenica). [IPOTESI, coerente con la distribuzione osservata ma non confermata da fonti]

### `lessons/today`
`{ "lessons": [] }` quando non ci sono lezioni (es. weekend). Struttura con lezioni non ancora osservata. [CONFERMATO lo scheletro, APERTO il contenuto]

## Endpoint da NON usare (scrivono o cambiano stato)
Invariato: scrittura su compiti, lettura/adesione bacheca (segna come letto), cambio password/email, minigame. Non testati in questo spike (sola lettura, come da piano).

## Domande ancora aperte

- [ ] Significato esatto di `tokenAP` nella risposta di login.
- [ ] Significato di `evtCode` `AGCR` vs `AGNT` in agenda (e altri codici non ancora visti, es. compiti).
- [ ] Codice evento per le uscite anticipate in `absences`.
- [ ] Convenzione di `dayOfWeek` nel calendario e significato esatto di `HD`/`NW`/`SD`.
- [ ] Conferma che `miurSchoolCode` + `miurDivisionCode` sono stabili e uguali per tutti gli studenti della stessa classe (richiede un secondo account di test).
- [ ] Comportamento quando un voto ha `noAverage: true`.
- [ ] Contenuto di `lessons/today` con lezioni presenti.

## Esempi sanitizzati

Note per scrivere i test: nelle fixture gli **id sono rimappati** (da 1000 in su) e le **date sono spostate di -364 giorni** (stesso giorno della settimana), quindi non corrispondono all'anno scolastico reale. I test non devono dipendere dalla data odierna: usare date fisse o un clock iniettato.

In `docs/fixtures/`: `cards.sample.json`, `grades.sample.json`, `subjects.sample.json`, `periods.sample.json`, `absences.sample.json`, `agenda.sample.json`, `calendar.sample.json`, `lessons_today.sample.json`, `_report.json`.
