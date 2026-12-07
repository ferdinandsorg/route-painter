import { Icon } from "@/components/ui/icon";

/** Gemeinsamer Rahmen für Datenschutz und Impressum. */
export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    // html und body scrollen nie (die Karte ist die Seite); hier scrollt main.
    <main className="bg-background text-foreground h-dvh overflow-y-auto px-5 py-10 md:py-16">
      <article className="mx-auto flex max-w-[65ch] flex-col gap-8 text-base leading-relaxed">
        <a
          href="/"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex w-fit items-center gap-1 rounded-sm text-sm transition-colors outline-none focus-visible:ring-2"
        >
          <Icon name="arrow-down" className="size-4 rotate-90" />
          Zur Karte
        </a>

        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold text-balance">{title}</h1>
          {intro ? <p className="text-muted-foreground">{intro}</p> : null}
        </header>

        {children}
      </article>
    </main>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-balance">{title}</h2>
      {children}
    </section>
  );
}

export const legalLinkClass =
  "text-strava underline-offset-4 outline-none hover:underline focus-visible:ring-ring/50 rounded-sm focus-visible:ring-2";
