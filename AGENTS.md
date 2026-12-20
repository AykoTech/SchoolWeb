# AGENTS.md — regole per l'agente AI (SchoolWeb)

Leggi `PIANO.md` (roadmap, sicurezza, modello dati) e `docs/classeviva-api.md` (API Classeviva confermate) prima di ogni lavoro.

## Progetto in breve
Web app (PWA) per studenti delle superiori italiane, integrata in **sola lettura** con Classeviva. Stack: Next.js (App Router) + TypeScript strict + Tailwind + shadcn/ui + Supabase (Postgres + RLS) + Zod + Vitest + Playwright. Hosting Vercel, solo tier gratuiti.

## Come lavorare
1. Esegui **uno step per volta**, nell'ordine di `PIANO.md` (sezione 9). Prima di iniziare riassumi lo step e i criteri di accettazione; alla fine verifica ciascun criterio.
2. Commit piccoli e descrittivi (Conventional Commits). Lint, typecheck e test verdi prima di chiudere uno step.
3. Se un'assunzione del piano risulta falsa, **fermati e segnalalo**: non inventare. Aggiorna `docs/classeviva-api.md` o `docs/decisions.md`.
4. Niente dipendenze non necessarie; se ne aggiungi una, spiega perché nel commit.

## Regole non negoziabili
- **Mai chiedere né usare credenziali reali di Classeviva, password o token.** Usa solo fixture (`docs/fixtures/`, `src/lib/classeviva/__fixtures__/`) e mock.
- **Mai salvare, loggare o stampare** password, token, dati personali. Nemmeno nei test o nei commit.
- Tutto il codice che parla con Classeviva sta in `src/lib/classeviva`. Nessun altro file fa `fetch` verso Spaggiari. Solo chiamate **GET di lettura**: vietati gli endpoint elencati in `docs/classeviva-api.md` come "da NON usare".
- Ogni risposta Classeviva passa da uno **schema Zod**. Se lo schema fallisce: errore esplicito, non fallback silenziosi.
- Ogni tabella ha **RLS**; ogni nuova tabella arriva con test RLS. La `service_role` key solo in codice server.
- Non salvare nel DB: nomi dei docenti, `authorName`, `classDesc`, motivi di giustificazione, codice fiscale, data di nascita (vedi sezione 7 di `PIANO.md`).
- Logica di dominio (medie, soglie, alert) in funzioni pure in `src/lib/domain`, con test unitari.
- Non modificare migrazioni già applicate: crea una nuova migrazione.
- TypeScript strict, niente `any` senza commento motivato. Input validati con Zod.
- UI: mai etichette fisse per i periodi ("quadrimestre"): usa `periodLabel`/`periodDesc` dall'API.
- Test indipendenti dalla data odierna (clock iniettato o date fisse): le fixture hanno date spostate e id rimappati.
- Fuori scope: scrittura su Classeviva, account genitori/docenti, app native.

## Comandi (da completare allo Step 1)
```
pnpm dev          # sviluppo
pnpm lint         # ESLint
pnpm typecheck    # tsc --noEmit
pnpm test         # Vitest
pnpm test:e2e     # Playwright
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
