# Route Painter

Visualisiere deine Strava-Aktivitäten als überlagerte Routen auf einer interaktiven Karte. Häufig gefahrene oder gelaufene Strecken werden dicker dargestellt — so erkennst du auf einen Blick deine Lieblingswege.

## Features

- **Strava OAuth** — Anmeldung über dein Strava-Konto, keine manuelle Token-Eingabe
- **Routen-Heatmap** — Alle Aktivitäten im gewählten Zeitraum werden als Linien gezeichnet; Linienbreite basiert auf der Häufigkeit identischer Streckenabschnitte
- **Sport-Filter** — Nach Sportart filtern (Run, Ride, Swim, …) mit passenden Icons
- **Kartenstile** — Dark Matter, Positron, OSM Voyager und Satellit (Esri)
- **Adaptives UI-Theme** — Helle Oberfläche bei hellen Karten, dunkle Oberfläche bei Dark/Satellit
- **Aktivitäts-Popup** — Klick auf eine Route zeigt Name, Sportart, Datum und Distanz
- **PNG-Export** — Aktuelle Kartenansicht als Bild speichern

## Tech Stack

| Bereich | Technologie |
|---------|-------------|
| Backend | PHP 8.1+ (ein Skript, verschlüsseltes Login-Cookie) |
| Frontend | React 19, TypeScript, Vite |
| Karte | MapLibre GL JS, react-map-gl |
| UI | Tailwind CSS, shadcn/ui, Radix UI |
| Icons | [Activeicons Sports Icons](https://www.figma.com/design/aYraFP6uqRWPhl3F9udnIG/) (Line Icons, Community) |

## Projektstruktur

```
route-painter/
├── php/
│   ├── server.php            # API: OAuth, Strava-Proxy, Login-Cookie
│   └── .htaccess             # Apache: HTTPS, Routing, Caching
├── client/                   # Vite/React Frontend
│   └── src/
│       ├── App.tsx           # Haupt-Layout, Auth-State, Filter
│       ├── components/
│       │   ├── RouteMap.tsx      # MapLibre-Karte mit Routen-Layern
│       │   ├── ControlCard.tsx   # Datum, Sport, Kartenstil, Export
│       │   └── RoutePopupCard.tsx
│       ├── lib/
│       │   ├── api.ts            # API-Client
│       │   ├── geojson.ts        # Polyline → GeoJSON, Frequenz-Segmente
│       │   ├── sportIcons.tsx    # Strava sport_type → Activeicons SVG
│       │   └── mapStyles.ts      # Karten-Basemaps
│       └── assets/activeicons/   # 39 Line-Icon SVGs aus Figma
├── scripts/
│   ├── check-node.js         # Node ≥ 20.19 Prüfung
│   └── download-activeicons.mjs  # Icons aus Figma neu laden
└── .env.example
```

## Voraussetzungen

- **Node.js ≥ 20.19** (Frontend-Build mit Vite 8)
- **PHP ≥ 8.1** mit `curl` und `openssl` (macOS: `brew install php`)
- Strava API Application ([strava.com/settings/api](https://www.strava.com/settings/api))

### Strava App einrichten

1. Neue Application anlegen
2. **Authorization Callback Domain:** `localhost` (Entwicklung)
3. Scopes: `activity:read`, `activity:read_all`

## Installation & Start

```bash
# Repository klonen
git clone https://github.com/<user>/route-painter.git
cd route-painter

# Abhängigkeiten installieren
npm install
cd client && npm install && cd ..

# Umgebungsvariablen
cp .env.example .env
# STRAVA_CLIENT_ID und STRAVA_CLIENT_SECRET eintragen

# Entwicklung (PHP-API :3001 + Vite :5173)
npm run dev
```

Öffne [http://localhost:5173](http://localhost:5173) und melde dich mit Strava an.

## Skripte

| Befehl | Beschreibung |
|--------|--------------|
| `npm run dev` | API + Frontend parallel starten |
| `npm run dev:server` | Nur PHP-API (`php -S`) |
| `npm run dev:client` | Nur Vite Dev-Server |
| `npm run build` | Frontend für Produktion bauen |

### Produktion (Webspace mit PHP, z. B. IONOS)

Ein Push auf `main` baut das Frontend und lädt es zusammen mit `php/server.php` und `php/.htaccess` per SFTP hoch (`.github/workflows/deploy.yml`, Secrets siehe dort). Von Hand:

```bash
npm run build
# Inhalt von client/dist sowie php/server.php und php/.htaccess
# ins Wurzelverzeichnis der (Sub-)Domain hochladen
```

Auf dem Server:

- PHP 8.1 oder neuer einstellen, HTTPS aktivieren.
- Eine `.env` mit `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `BASE_URL` (öffentliche Adresse, z. B. `https://routen.example.de`) und `SESSION_SECRET` anlegen, am besten eine Ebene über dem Webroot. Liegt sie im Webroot, sperrt die `.htaccess` den Zugriff.
- In den Strava-Einstellungen die Domain als Authorization Callback Domain eintragen.

Die App muss im Wurzelverzeichnis einer Domain oder Subdomain liegen, nicht in einem Unterordner.

## Umgebungsvariablen

| Variable | Beschreibung |
|----------|--------------|
| `STRAVA_CLIENT_ID` | Strava App Client ID |
| `STRAVA_CLIENT_SECRET` | Strava App Client Secret |
| `BASE_URL` | OAuth Callback-Basis (Dev: `http://localhost:5173`, läuft über den Vite-Proxy) |
| `FRONTEND_URL` | Redirect nach Login (Dev: `http://localhost:5173`, Prod: weglassen) |
| `SESSION_SECRET` | Schlüssel für das verschlüsselte Login-Cookie (Pflicht) |

## Sport-Icons

Sportarten werden über `client/src/lib/sportIcons.tsx` auf [Activeicons Line Icons](https://www.figma.com/design/aYraFP6uqRWPhl3F9udnIG/) gemappt (z. B. `Run` → `run`, `Ride` → `biking`, `EBikeRide` → `bicycle`). Icons erben die Textfarbe (`currentColor`).

Icons neu von Figma laden (Asset-URLs verfallen nach ca. 7 Tagen):

```bash
node scripts/download-activeicons.mjs
```

## API Endpunkte

| Methode | Pfad | Beschreibung |
|---------|------|--------------|
| GET | `/auth` | Strava OAuth starten |
| GET | `/oauth/callback` | OAuth Callback |
| GET | `/api/me` | Auth-Status + Athlet |
| GET | `/api/activities?after=&before=` | Aktivitäten mit Polyline |
| POST | `/api/logout` | Session beenden |

## Lizenz

ISC
