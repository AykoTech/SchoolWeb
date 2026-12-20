import { z } from "zod";

/**
 * Schema per le variabili d'ambiente esposte al client (NEXT_PUBLIC_*).
 * Queste vengono sostituite da Next.js al build e sono leggibili anche nel browser.
 */
const clientEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL deve essere un URL valido"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY è obbligatoria"),
});

/**
 * Schema per le variabili d'ambiente solo server.
 * Mai esposte al client: servono per Supabase admin, sessione, hash, Turnstile.
 */
const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY è obbligatoria"),
  SUPABASE_JWT_SECRET: z.string().min(1, "SUPABASE_JWT_SECRET è obbligatoria"),
  HASH_PEPPER: z.string().min(1, "HASH_PEPPER è obbligatorio"),
  SESSION_COOKIE_SECRET: z.string().min(1, "SESSION_COOKIE_SECRET è obbligatorio"),
  TURNSTILE_SECRET_KEY: z.string().min(1, "TURNSTILE_SECRET_KEY è obbligatorio"),
});

type ClientEnv = z.infer<typeof clientEnvSchema>;
type ServerEnv = z.infer<typeof serverEnvSchema>;

function fail(missing: string, context: string): never {
  throw new Error(
    `Variabili d'ambiente ${context} mancanti o non valide: ${missing}.\n` +
      "Impostale in .env (non committare valori reali). Vedi .env.example.",
  );
}

export function validateClientEnv(
  rawEnv: Record<string, string | undefined>,
): ClientEnv {
  const result = clientEnvSchema.safeParse(rawEnv);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    fail(missing, "client");
  }
  return result.data;
}

export function validateServerEnv(rawEnv: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(rawEnv);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    fail(missing, "server");
  }
  return result.data;
}
