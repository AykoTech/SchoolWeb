import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground transition-colors p-4">
      <main className="flex w-full max-w-md flex-col items-center justify-center text-center space-y-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          SchoolWeb — in costruzione
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground sm:text-base">
          App per studenti delle superiori, integrata in sola lettura con Classeviva.
          Bootstrap completato. Prossimi step: database e RLS.
        </p>
        <div className="flex flex-col gap-3 w-full sm:flex-row sm:w-auto">
          <Link
            href="/dashboard"
            className="flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
          >
            Vai alla dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
