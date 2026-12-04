import { Icon } from "@/components/ui/icon";

/**
 * Datenschutzerklärung. Strava verlangt für die Freigabe über 10 Athleten
 * hinaus eine öffentlich erreichbare Datenschutzseite. Angaben in eckigen
 * Klammern sind Platzhalter und müssen vor der Veröffentlichung ersetzt
 * werden.
 */
export function PrivacyPage() {
  return (
    // html und body scrollen nie (die Karte ist die Seite); hier scrollt main.
    <main className="bg-background text-foreground h-dvh overflow-y-auto px-5 py-10 md:py-16">
      <article className="mx-auto flex max-w-[42rem] flex-col gap-8 text-base leading-relaxed">
        <a
          href="/"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex w-fit items-center gap-1 rounded-sm text-sm transition-colors outline-none focus-visible:ring-2"
        >
          <Icon name="arrow-down" className="size-4 rotate-90" />
          Zur Karte
        </a>

        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">Datenschutz</h1>
          <p className="text-muted-foreground">
            Diese App zeichnet deine Strava-Aktivitäten auf einer Karte. Sie
            speichert dafür nichts dauerhaft.
          </p>
        </header>

        <Section title="Verantwortlich">
          <p>
            [Vor- und Nachname]
            <br />
            [Straße und Hausnummer]
            <br />
            [PLZ und Ort]
            <br />
            [E-Mail-Adresse]
          </p>
        </Section>

        <Section title="Welche Daten die App verwendet">
          <p>
            Wenn du dich mit Strava verbindest, erhält die App mit deiner
            Zustimmung Lesezugriff auf deine Aktivitäten (Berechtigungen
            „activity:read“ und „activity:read_all“, also auch private
            Aktivitäten). Verwendet werden:
          </p>
          <ul className="list-disc pl-5">
            <li>dein Name und dein Profilbild, für das Kontomenü,</li>
            <li>
              Name, Datum, Sportart und Streckenverlauf deiner Aktivitäten im
              gewählten Zeitraum, um sie auf der Karte zu zeichnen.
            </li>
          </ul>
          <p>
            Die Aktivitäten werden nur für die Dauer des Ladens vom Server an
            deinen Browser durchgereicht und dort angezeigt. Es gibt keine
            Datenbank; nichts davon wird auf dem Server gespeichert, ausgewertet
            oder an Dritte weitergegeben.
          </p>
        </Section>

        <Section title="Anmeldung und Cookie">
          <p>
            Für die Anmeldung legt die App ein Sitzungs-Cookie an. Es enthält
            die Zugangsschlüssel, die Strava für deine Sitzung ausstellt, und
            die Profilangaben, die Strava bei der Anmeldung mitschickt (unter
            anderem ID, Name und Profilbild). Das Cookie ist signiert, für
            Skripte auf der Seite nicht lesbar und läuft nach 24 Stunden ab. Mit „Logout“
            löschst du es sofort. Es gibt keine Tracking- oder
            Analyse-Cookies.
          </p>
          <p>
            Rechtsgrundlage ist deine Einwilligung beim Verbinden mit Strava
            (Art. 6 Abs. 1 lit. a DSGVO) und die Bereitstellung der von dir
            gewünschten Funktion (Art. 6 Abs. 1 lit. b DSGVO).
          </p>
        </Section>

        <Section title="Kartendienste">
          <p>
            Die Kartenbilder lädt dein Browser direkt von CARTO (helle und
            dunkle Karte) und Esri (Satellit). Dabei erhalten diese Anbieter
            wie bei jedem Abruf einer Webseite deine IP-Adresse, aber keine
            Aktivitätsdaten.
          </p>
        </Section>

        <Section title="Zugriff widerrufen">
          <p>
            Du kannst der App den Zugriff jederzeit in deinen Strava-Einstellungen
            unter „Meine Apps“ entziehen. Danach kann sie keine Daten mehr
            abrufen.
          </p>
          <a
            href="https://www.strava.com/settings/apps"
            target="_blank"
            rel="noopener noreferrer"
            className="text-strava focus-visible:ring-ring/50 inline-flex w-fit items-center gap-1.5 rounded-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-2"
          >
            Strava-Einstellungen öffnen
            <Icon name="open-in-new" className="size-4" />
          </a>
        </Section>

        <Section title="Deine Rechte">
          <p>
            Du hast das Recht auf Auskunft, Berichtigung, Löschung,
            Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch
            sowie auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Da die
            App keine Daten speichert, genügt es in der Regel, dich abzumelden
            und den Zugriff bei Strava zu widerrufen. Bei Fragen schreib an
            [E-Mail-Adresse].
          </p>
        </Section>

        <p className="text-muted-foreground text-sm">Stand: Dezember 2026</p>
      </article>
    </main>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
