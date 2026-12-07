import { LegalPage, legalLinkClass, Section } from "@/components/LegalPage";
import { Icon } from "@/components/ui/icon";

/**
 * Datenschutzerklärung. Strava verlangt für die Freigabe über 10 Athleten
 * hinaus eine öffentlich erreichbare Datenschutzseite.
 */
export function PrivacyPage() {
  return (
    <LegalPage
      title="Datenschutz"
      intro="Diese App zeichnet deine Strava-Aktivitäten auf einer Karte. Sie speichert dafür nichts dauerhaft."
    >
      <Section title="Verantwortlich">
        <p>
          Ferdinand Sorg
          <br />
          Spittastr. 5b
          <br />
          04177 Leipzig
          <br />
          <a href="mailto:talk@ferdinands.org" className={legalLinkClass}>
            talk@ferdinands.org
          </a>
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
          Für die Anmeldung legt die App ein Sitzungs-Cookie an. Es enthält die
          Zugangsschlüssel, die Strava für deine Sitzung ausstellt, und deine
          ID, deinen Namen und dein Profilbild von Strava. Das Cookie ist
          verschlüsselt, für Skripte auf der Seite nicht lesbar und läuft nach
          24 Stunden ab. Mit „Logout“ löschst du es sofort. Es gibt keine
          Tracking- oder Analyse-Cookies.
        </p>
        <p>
          Rechtsgrundlage ist deine Einwilligung beim Verbinden mit Strava (Art.
          6 Abs. 1 lit. a DSGVO) und die Bereitstellung der von dir gewünschten
          Funktion (Art. 6 Abs. 1 lit. b DSGVO).
        </p>
      </Section>

      <Section title="Hosting">
        <p>
          Die Seite liegt bei der IONOS SE, Elgendorfer Str. 57, 56410
          Montabaur. Bei jedem Aufruf speichert der Server, wie bei jeder
          Webseite, Protokolldaten: IP-Adresse, Zeitpunkt, aufgerufene Adresse,
          Browser und die Seite, von der du kamst. Sie dienen nur dem sicheren
          Betrieb und der Fehlersuche. Mit IONOS besteht ein Vertrag zur
          Auftragsverarbeitung.
        </p>
        <p>
          Rechtsgrundlage ist das berechtigte Interesse an einem sicheren
          Betrieb der Seite (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
      </Section>

      <Section title="Kartendienste">
        <p>
          Die Kartenbilder lädt dein Browser direkt von OpenFreeMap (helle und
          dunkle Karte) und Esri (Satellit). Dabei erhalten diese Anbieter wie
          bei jedem Abruf einer Webseite deine IP-Adresse, aber keine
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
          Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung
          der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie auf
          Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Da die App keine
          Daten speichert, genügt es in der Regel, dich abzumelden und den
          Zugriff bei Strava zu widerrufen. Bei Fragen schreib an{" "}
          <a href="mailto:talk@ferdinands.org" className={legalLinkClass}>
            talk@ferdinands.org
          </a>
          .
        </p>
      </Section>

      <p className="text-muted-foreground text-sm">Stand: Dezember 2026</p>
    </LegalPage>
  );
}
