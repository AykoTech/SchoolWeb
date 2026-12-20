import { validateClientEnv } from "@/lib/env";

/**
 * Variabili d'ambiente client, validate con Zod all'avvio.
 * Se manca una variabile NEXT_PUBLIC_*, l'avvio fallisce con un messaggio chiaro.
 */
export const env = validateClientEnv(process.env);
