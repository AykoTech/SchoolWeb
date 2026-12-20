# Decisioni architetturali (ADR brevi)

## Supabase CLI in locale

Il Supabase CLI non è ancora installato su questa workstation (il binario per Windows pesa ~67 MB e la connessione è limitata). In attesa di installarlo, la cartella `supabase/` contiene già i file che `supabase init` genererebbe:

- `supabase/config.toml` — configurazione dei servizi locali (database, auth, storage, realtime, edge functions, ecc.) sulle porte standard di Supabase CLI.
- `supabase/seed.sql` — seed di sviluppo (vuoto allo Step 1, popolato allo Step 2).

### Come installare il Supabase CLI (Windows)

1. Scaricare l'ultima release da https://github.com/supabase/cli/releases
   - Per Windows x64: `supabase_<version>_windows_amd64.zip`
2. Estrarre `supabase.exe` in una cartella del PATH (es. `C:\Users\edoar\bin\`).
3. Verificare l'installazione:
   ```powershell
   supabase --version
   ```
4. Inizializzare il progetto locale (dalla root del repo):
   ```powershell
   supabase init
   ```
   Questo sovrascriverà (o confermerà) `supabase/config.toml` e creerà la struttura `supabase/`.

### Come avviare lo stack locale

```powershell
supabase start
```

Richiede Docker Desktop in esecuzione. Lo stack include Postgres, Auth (Gotrue), Realtime, Storage, Kong, PostgREST, Edge Functions.

### Come fermare lo stack

```powershell
supabase stop
```

### Variabili d'ambiente per lo sviluppo locale

Dopo `supabase start`, il CLI stampa le variabili da usare (URL e anon key del progetto locale). Copiarle in `.env` (non committare) insieme alle variabili non-Supabase elencate in `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL` (es. `http://127.0.0.1:54321`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (fornita da `supabase start`)
- `SUPABASE_SERVICE_ROLE_KEY` (fornita da `supabase start`)
- `SUPABASE_JWT_SECRET` (fornita da `supabase start`)
- `HASH_PEPPER` — segreto arbitrario per HMAC (generare con `openssl rand -hex 32`)
- `SESSION_COOKIE_SECRET` — segreto arbitrario per la sessione (generare con `openssl rand -hex 32`)
- `TURNSTILE_SECRET_KEY` — chiave segreta di Cloudflare Turnstile (free tier)

### Note

- Non creare tabelle qui: le migrazioni arrivano allo Step 2 (PIANO.md §7).
- Non committare mai `.env` (già in `.gitignore`).
- La `service_role` key si usa solo in codice server, mai nel client.
