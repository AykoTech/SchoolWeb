import { validateServerEnv } from "@/lib/env";

/**
 * Variabili d'ambiente solo server, validate con Zod all'avvio.
 * Importare questo modulo solo in codice server (Route Handler, middleware, Server Component).
 * Mai esportare queste variabili al client.
 */
export const env = validateServerEnv(process.env);
