import { LegalPage, Section, legalLinkClass } from "@/components/LegalPage";

/** Impressum nach § 5 DDG. */
export function ImprintPage() {
  return (
    <LegalPage title="Impressum">
      <Section title="Angaben nach § 5 DDG">
        <p>
          Ferdinand Sorg
          <br />
          Spittastr. 5b
          <br />
          04177 Leipzig
        </p>
      </Section>

      <Section title="Kontakt">
        <p>
          E-Mail:{" "}
          <a href="mailto:talk@ferdinands.org" className={legalLinkClass}>
            talk@ferdinands.org
          </a>
        </p>
      </Section>

      <Section title="Strava">
        <p>
          Route Painter ist ein privates Projekt und kein Angebot von Strava.
          Die App nutzt die Strava-Schnittstelle; Strava und das Strava-Logo
          sind Marken von Strava, Inc.
        </p>
      </Section>

      <Section title="Haftung für Links">
        <p>
          Die Seite verlinkt auf Angebote anderer, etwa Strava. Für deren
          Inhalte sind allein die jeweiligen Anbieter verantwortlich.
        </p>
      </Section>
    </LegalPage>
  );
}
