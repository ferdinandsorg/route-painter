/**
 * Strava Routen-Map — API Server
 *
 * Env Variablen (in .env Datei, siehe .env.example):
 *  - STRAVA_CLIENT_ID
 *  - STRAVA_CLIENT_SECRET
 *  - BASE_URL=http://localhost:3001          (OAuth callback, muss in Strava-App eingetragen sein)
 *  - FRONTEND_URL=http://localhost:5173      (Redirect nach Login; Prod: gleiche URL wie BASE_URL)
 *  - SESSION_SECRET=...                      (fest setzen, sonst werden Sessions bei Neustart ungültig)
 *  - NODE_ENV=production                     (serviert gebautes Frontend aus client/dist)
 */

require("dotenv").config();

const express = require("express");
const crypto = require("crypto");
const path = require("path");
const session = require("cookie-session");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === "production";

const STRAVA_CLIENT_ID = process.env.STRAVA_CLIENT_ID;
const STRAVA_CLIENT_SECRET = process.env.STRAVA_CLIENT_SECRET;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const FRONTEND_URL = process.env.FRONTEND_URL || (isProd ? BASE_URL : "http://localhost:5173");
const STRAVA_AUTHORIZE_URL = "https://www.strava.com/oauth/authorize";
const STRAVA_TOKEN_URL = "https://www.strava.com/api/v3/oauth/token";
const STRAVA_API_BASE = "https://www.strava.com/api/v3";

if (!STRAVA_CLIENT_ID || !STRAVA_CLIENT_SECRET) {
  console.warn("⚠️  Bitte STRAVA_CLIENT_ID und STRAVA_CLIENT_SECRET als Umgebungsvariablen setzen.");
}

if (!process.env.SESSION_SECRET) {
  console.warn("⚠️  SESSION_SECRET nicht gesetzt — Sessions werden bei jedem Server-Neustart ungültig.");
}

app.use(express.json());
app.use(
  cors({
    origin: [FRONTEND_URL, BASE_URL],
    credentials: true,
  })
);
app.use(
  session({
    name: "strava-demo",
    keys: [process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex")],
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: "lax",
  })
);

function isAuthed(req) {
  return Boolean(req.session?.strava?.access_token);
}

/** Strava liefert ohne eigenes Bild einen relativen Platzhalterpfad. */
function getAthleteAvatar(req) {
  const athlete = req.session?.strava?.athlete;
  const url = athlete?.profile_medium || athlete?.profile;
  return typeof url === "string" && /^https:\/\//.test(url) ? url : null;
}

function getAthleteName(req) {
  const athlete = req.session?.strava?.athlete;
  if (!athlete?.firstname) return null;
  return `${athlete.firstname} ${athlete.lastname || ""}`.trim();
}

async function tokenExchange(code) {
  const res = await fetch(STRAVA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: STRAVA_CLIENT_ID,
      client_secret: STRAVA_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`);
  return res.json();
}

async function refreshIfNeeded(req) {
  const data = req.session?.strava;
  if (!data) return;

  const now = Math.floor(Date.now() / 1000);
  if (data.expires_at && data.expires_at - now <= 300) {
    const res = await fetch(STRAVA_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: STRAVA_CLIENT_ID,
        client_secret: STRAVA_CLIENT_SECRET,
        grant_type: "refresh_token",
        refresh_token: data.refresh_token,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      req.session.strava = {
        access_token: json.access_token,
        refresh_token: json.refresh_token,
        expires_at: json.expires_at,
        athlete: json.athlete || data.athlete,
      };
    } else {
      console.error("Token refresh failed", await res.text());
    }
  }
}

async function stravaFetch(req, apiPath, params = {}) {
  await refreshIfNeeded(req);
  const url = new URL(`${STRAVA_API_BASE}${apiPath}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  });

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${req.session.strava.access_token}` },
  });

  if (!res.ok) {
    const text = await res.text();
    const error = new Error(`Strava API error ${res.status}: ${text}`);
    error.status = res.status;
    throw error;
  }

  return res.json();
}

app.get("/auth", (req, res) => {
  if (!STRAVA_CLIENT_ID || !STRAVA_CLIENT_SECRET) {
    return res.status(503).send(`
      <html lang="de"><body style="font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px">
        <h1>Strava API nicht konfiguriert</h1>
        <p>Es fehlt eine <code>.env</code> Datei mit gültigen Strava-Credentials.</p>
        <ol>
          <li>Kopiere <code>.env.example</code> nach <code>.env</code></li>
          <li>Trage <code>STRAVA_CLIENT_ID</code> und <code>STRAVA_CLIENT_SECRET</code> ein<br>
              (von <a href="https://www.strava.com/settings/api">strava.com/settings/api</a>)</li>
          <li>Starte den Server neu: <code>npm run dev</code></li>
        </ol>
      </body></html>
    `);
  }

  const state = crypto.randomBytes(8).toString("hex");
  req.session.oauth_state = state;

  const redirectUri = `${BASE_URL}/oauth/callback`;
  const url = new URL(STRAVA_AUTHORIZE_URL);
  url.searchParams.set("client_id", STRAVA_CLIENT_ID);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "activity:read,activity:read_all");
  url.searchParams.set("approval_prompt", "auto");
  url.searchParams.set("state", state);

  res.redirect(url.toString());
});

app.get("/oauth/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code) return res.status(400).send("Missing code");
    if (!state || state !== req.session.oauth_state) return res.status(400).send("Invalid state");
    req.session.oauth_state = null;

    const token = await tokenExchange(String(code));
    req.session.strava = {
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expires_at: token.expires_at,
      athlete: token.athlete,
    };

    res.redirect(FRONTEND_URL);
  } catch (error) {
    console.error(error);
    res.status(500).send("OAuth Fehler. Details in Server-Logs.");
  }
});

app.get("/api/me", (req, res) => {
  const authed = isAuthed(req);
  res.json({
    authenticated: authed,
    athlete: authed ? req.session.strava.athlete : null,
    athleteName: authed ? getAthleteName(req) : null,
    athleteAvatar: authed ? getAthleteAvatar(req) : null,
  });
});

app.post("/api/logout", (req, res) => {
  req.session = null;
  res.json({ ok: true });
});

app.post("/logout", (req, res) => {
  req.session = null;
  res.redirect(FRONTEND_URL);
});

app.get("/api/activities", async (req, res) => {
  try {
    if (!isAuthed(req)) return res.status(401).json({ error: "not_authenticated" });

    const after = req.query.after ? Number(req.query.after) : undefined;
    const before = req.query.before ? Number(req.query.before) : undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const perPage = Math.min(200, Math.max(1, Number(req.query.per_page) || 100));

    // Eine Seite pro Request: der Client lädt seitenweise und kann so
    // Fortschritt anzeigen und Routen sofort animieren. Strava sortiert nur
    // dann aufsteigend (alt → neu), wenn ausschließlich `after` gesetzt ist —
    // deshalb `before` hier selbst anwenden.
    const batch = await stravaFetch(req, "/athlete/activities", {
      after,
      per_page: perPage,
      page,
    });

    const beforeMs = before ? before * 1000 : Infinity;
    const inRange = batch.filter((activity) => Date.parse(activity.start_date) <= beforeMs);
    const passedEnd = inRange.length < batch.length;

    const cleaned = inRange
      .filter((activity) => activity?.map?.summary_polyline)
      .map((activity) => ({
        id: activity.id,
        name: activity.name,
        sport_type: activity.sport_type || activity.type,
        start_date: activity.start_date,
        distance: activity.distance,
        polyline: activity.map.summary_polyline,
      }));

    res.json({
      activities: cleaned,
      hasMore: batch.length === perPage && !passedEnd,
      lastStartDate: inRange.length ? inRange[inRange.length - 1].start_date : null,
    });
  } catch (error) {
    console.error(error);
    if (error.status === 401) return res.status(401).json({ error: "not_authenticated" });
    if (error.status === 429) return res.status(429).json({ error: "rate_limited" });
    res.status(500).json({ error: "server_error", message: String(error.message || error) });
  }
});

if (isProd) {
  const distPath = path.join(__dirname, "client", "dist");
  app.use(express.static(distPath));
  // Express 5 braucht einen benannten Platzhalter ("*" allein stürzt ab).
  // SPA-Pfade wie /datenschutz bekommen die index.html.
  app.get("/{*path}", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

const server = app.listen(PORT, () => {
  console.log(`🚴 Strava API läuft auf ${BASE_URL}`);
  console.log(`   Frontend: ${FRONTEND_URL}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`❌ Port ${PORT} ist bereits belegt.`);
    console.error(`   Freigeben mit: lsof -ti:${PORT} | xargs kill -9`);
  } else {
    console.error("❌ Server konnte nicht starten:", error.message);
  }
  process.exit(1);
});
