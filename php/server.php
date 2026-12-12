<?php
/**
 * Route Painter: API-Server in PHP (läuft auf jedem Webspace mit PHP 8.1+).
 *
 * Ein Einstieg für alle Server-Routen; die .htaccess leitet dorthin:
 *   GET  /auth             → Weiterleitung zu Strava
 *   GET  /oauth/callback   → Code gegen Tokens tauschen, Login-Cookie setzen
 *   GET  /api/me           → Login-Status, Name und Bild
 *   GET  /api/activities   → eine Seite Aktivitäten, schlank aufbereitet
 *   POST /api/logout       → abmelden (JSON)
 *   POST /logout           → abmelden (Weiterleitung)
 *
 * Konfiguration aus Umgebungsvariablen oder einer .env, gesucht zuerst
 * eine Ebene über diesem Ordner (außerhalb des Webroots), dann hier:
 *   STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET
 *   BASE_URL       z. B. https://routen.example.de (ohne / am Ende)
 *   FRONTEND_URL   Ziel nach dem Login; Standard: BASE_URL
 *   SESSION_SECRET langer Zufallswert; verschlüsselt das Login-Cookie
 *
 * Lokal: php -S 127.0.0.1:3001 php/server.php (siehe npm run dev).
 */

declare(strict_types=1);

// Fehler ins Log, nie in die Antwort (sonst ist das JSON kaputt).
ini_set('display_errors', '0');
ini_set('log_errors', '1');

const STRAVA_AUTHORIZE_URL = 'https://www.strava.com/oauth/authorize';
const STRAVA_TOKEN_URL = 'https://www.strava.com/api/v3/oauth/token';
const STRAVA_API_BASE = 'https://www.strava.com/api/v3';
const COOKIE_NAME = 'strava-demo';
const COOKIE_MAX_AGE = 24 * 60 * 60;

/* ---------- Konfiguration ---------- */

function load_env_file(string $file): void
{
    if (!is_readable($file)) return;
    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) continue;
        [$key, $value] = array_map('trim', explode('=', $line, 2));
        $value = trim($value, "\"'");
        // Echte Umgebungsvariablen haben Vorrang (z. B. BASE_URL im Dev-Skript).
        if (getenv($key) === false) putenv("$key=$value");
    }
}

load_env_file(dirname(__DIR__) . '/.env');
load_env_file(__DIR__ . '/.env');

function env(string $key, ?string $default = null): ?string
{
    $value = getenv($key);
    return ($value === false || $value === '') ? $default : $value;
}

function base_url(): string
{
    $configured = env('BASE_URL');
    if ($configured) return rtrim($configured, '/');
    $https = ($_SERVER['HTTPS'] ?? '') === 'on'
        || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');
}

function frontend_url(): string
{
    return rtrim(env('FRONTEND_URL', base_url()), '/');
}

/* ---------- Antworten ---------- */

function send_json($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function redirect(string $url): void
{
    header('Location: ' . $url, true, 302);
    exit;
}

function send_text(string $text, int $status): void
{
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    echo $text;
    exit;
}

/* ---------- Login-Cookie: verschlüsselt und signiert (AES-256-GCM) ---------- */

function session_key(): string
{
    $secret = env('SESSION_SECRET');
    if (!$secret) {
        error_log('SESSION_SECRET fehlt: Logins sind ohne festen Schlüssel nicht möglich.');
        send_json(['error' => 'server_not_configured'], 503);
    }
    return hash('sha256', $secret, true);
}

function session_read(): array
{
    $raw = $_COOKIE[COOKIE_NAME] ?? '';
    if ($raw === '') return [];
    $bin = base64_decode(strtr($raw, '-_', '+/'), true);
    if ($bin === false || strlen($bin) < 29) return [];
    $iv = substr($bin, 0, 12);
    $tag = substr($bin, 12, 16);
    $cipher = substr($bin, 28);
    $json = openssl_decrypt($cipher, 'aes-256-gcm', session_key(), OPENSSL_RAW_DATA, $iv, $tag);
    if ($json === false) return [];
    $data = json_decode($json, true);
    if (!is_array($data) || ($data['exp'] ?? 0) < time()) return [];
    return $data;
}

function session_write(array $data): void
{
    $data['exp'] = $data['exp'] ?? time() + COOKIE_MAX_AGE;
    $iv = random_bytes(12);
    $tag = '';
    $cipher = openssl_encrypt(
        json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        'aes-256-gcm',
        session_key(),
        OPENSSL_RAW_DATA,
        $iv,
        $tag
    );
    $value = rtrim(strtr(base64_encode($iv . $tag . $cipher), '+/', '-_'), '=');
    set_session_cookie($value, (int) $data['exp']);
}

function session_clear(): void
{
    set_session_cookie('', time() - 3600);
}

function set_session_cookie(string $value, int $expires): void
{
    setcookie(COOKIE_NAME, $value, [
        'expires' => $expires,
        'path' => '/',
        'secure' => str_starts_with(base_url(), 'https://'),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

/* ---------- Strava ---------- */

/** Nur was die App braucht, damit das Cookie klein bleibt. */
function slim_athlete($athlete): ?array
{
    if (!is_array($athlete)) return null;
    return [
        'id' => $athlete['id'] ?? null,
        'firstname' => $athlete['firstname'] ?? null,
        'lastname' => $athlete['lastname'] ?? null,
        'profile' => $athlete['profile'] ?? null,
        'profile_medium' => $athlete['profile_medium'] ?? null,
    ];
}

/** @return array{0:int,1:string} Status und Antworttext */
function http_request(string $method, string $url, array $headers = [], ?array $form = null): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTPHEADER => $headers,
    ]);
    if ($form !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($form));
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $error = curl_error($ch);
    if ($body === false) throw new RuntimeException("Verbindung zu Strava fehlgeschlagen: $error");
    return [$status, (string) $body];
}

function strava_token(array $form): array
{
    [$status, $body] = http_request('POST', STRAVA_TOKEN_URL, [], $form + [
        'client_id' => env('STRAVA_CLIENT_ID'),
        'client_secret' => env('STRAVA_CLIENT_SECRET'),
    ]);
    if ($status !== 200) throw new RuntimeException("Token-Anfrage fehlgeschlagen: $status $body");
    return json_decode($body, true) ?: [];
}

/** Erneuert das Token kurz vor Ablauf und schreibt das Cookie neu. */
function refresh_if_needed(array &$session): void
{
    $strava = $session['strava'] ?? null;
    if (!$strava || ($strava['expires_at'] ?? 0) - time() > 300) return;
    try {
        $json = strava_token([
            'grant_type' => 'refresh_token',
            'refresh_token' => $strava['refresh_token'] ?? '',
        ]);
        $session['strava'] = [
            'access_token' => $json['access_token'],
            'refresh_token' => $json['refresh_token'],
            'expires_at' => $json['expires_at'],
            'athlete' => slim_athlete($json['athlete'] ?? null) ?? ($strava['athlete'] ?? null),
        ];
        session_write($session);
    } catch (Throwable $e) {
        error_log('Token refresh failed: ' . $e->getMessage());
    }
}

function strava_get(array &$session, string $path, array $params): array
{
    refresh_if_needed($session);
    $query = http_build_query(array_filter($params, fn($v) => $v !== null));
    [$status, $body] = http_request('GET', STRAVA_API_BASE . $path . ($query ? "?$query" : ''), [
        'Authorization: Bearer ' . ($session['strava']['access_token'] ?? ''),
    ]);
    if ($status !== 200) {
        $e = new RuntimeException("Strava API error $status: $body", $status);
        throw $e;
    }
    return json_decode($body, true) ?: [];
}

/* ---------- Routen ---------- */

function route_auth(): void
{
    $clientId = env('STRAVA_CLIENT_ID');
    if (!$clientId || !env('STRAVA_CLIENT_SECRET')) {
        http_response_code(503);
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><html lang="de"><body style="font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px">'
            . '<h1>Strava API nicht konfiguriert</h1>'
            . '<p>Es fehlt eine <code>.env</code> mit <code>STRAVA_CLIENT_ID</code> und <code>STRAVA_CLIENT_SECRET</code> '
            . '(von <a href="https://www.strava.com/settings/api">strava.com/settings/api</a>).</p></body></html>';
        exit;
    }

    $session = session_read();
    $state = bin2hex(random_bytes(8));
    $session['oauth_state'] = $state;
    session_write($session);

    redirect(STRAVA_AUTHORIZE_URL . '?' . http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => base_url() . '/oauth/callback',
        'response_type' => 'code',
        'scope' => 'activity:read,activity:read_all',
        'approval_prompt' => 'auto',
        'state' => $state,
    ]));
}

function route_callback(): void
{
    $code = (string) ($_GET['code'] ?? '');
    $state = (string) ($_GET['state'] ?? '');
    if ($code === '') send_text('Missing code', 400);

    $session = session_read();
    if ($state === '' || !hash_equals((string) ($session['oauth_state'] ?? ''), $state)) {
        send_text('Invalid state', 400);
    }

    try {
        $token = strava_token(['code' => $code, 'grant_type' => 'authorization_code']);
    } catch (Throwable $e) {
        error_log($e->getMessage());
        send_text('OAuth Fehler. Details im Server-Log.', 500);
    }

    // Neues Cookie: Login gilt 24 Stunden ab jetzt.
    session_write([
        'strava' => [
            'access_token' => $token['access_token'],
            'refresh_token' => $token['refresh_token'],
            'expires_at' => $token['expires_at'],
            'athlete' => slim_athlete($token['athlete'] ?? null),
        ],
    ]);
    redirect(frontend_url());
}

function route_me(): void
{
    $session = session_read();
    $athlete = $session['strava']['athlete'] ?? null;
    $authed = !empty($session['strava']['access_token']);

    $name = null;
    $avatar = null;
    if ($authed && is_array($athlete)) {
        if (!empty($athlete['firstname'])) {
            $name = trim($athlete['firstname'] . ' ' . ($athlete['lastname'] ?? ''));
        }
        // Ohne eigenes Bild liefert Strava einen relativen Platzhalterpfad.
        $url = $athlete['profile_medium'] ?? $athlete['profile'] ?? null;
        if (is_string($url) && str_starts_with($url, 'https://')) $avatar = $url;
    }

    send_json([
        'authenticated' => $authed,
        'athlete' => $authed ? $athlete : null,
        'athleteName' => $name,
        'athleteAvatar' => $avatar,
    ]);
}

function route_activities(): void
{
    $session = session_read();
    if (empty($session['strava']['access_token'])) send_json(['error' => 'not_authenticated'], 401);

    $after = isset($_GET['after']) && $_GET['after'] !== '' ? (int) $_GET['after'] : null;
    $before = isset($_GET['before']) && $_GET['before'] !== '' ? (int) $_GET['before'] : null;
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $perPage = min(200, max(1, (int) ($_GET['per_page'] ?? 100)));

    try {
        // Eine Seite pro Anfrage, damit der Client Fortschritt zeigen kann.
        // Strava sortiert nur mit `after` allein aufsteigend, deshalb wird
        // `before` hier angewendet.
        $batch = strava_get($session, '/athlete/activities', [
            'after' => $after,
            'per_page' => $perPage,
            'page' => $page,
        ]);
    } catch (Throwable $e) {
        error_log($e->getMessage());
        $code = $e->getCode();
        if ($code === 401) send_json(['error' => 'not_authenticated'], 401);
        if ($code === 429) send_json(['error' => 'rate_limited'], 429);
        send_json(['error' => 'server_error', 'message' => $e->getMessage()], 500);
    }

    $inRange = array_values(array_filter($batch, function ($activity) use ($before) {
        return $before === null || strtotime((string) ($activity['start_date'] ?? '')) <= $before;
    }));
    $passedEnd = count($inRange) < count($batch);

    $cleaned = [];
    foreach ($inRange as $activity) {
        $polyline = $activity['map']['summary_polyline'] ?? '';
        if ($polyline === '' || $polyline === null) continue;
        $cleaned[] = [
            'id' => $activity['id'],
            'name' => $activity['name'],
            'sport_type' => $activity['sport_type'] ?? $activity['type'] ?? '',
            'start_date' => $activity['start_date'],
            'distance' => $activity['distance'],
            'elevation' => $activity['total_elevation_gain'] ?? null,
            'polyline' => $polyline,
        ];
    }

    send_json([
        'activities' => $cleaned,
        'hasMore' => count($batch) === $perPage && !$passedEnd,
        'lastStartDate' => $inRange ? end($inRange)['start_date'] : null,
    ]);
}

/* ---------- Verteiler ---------- */

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = rtrim(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/', '/') ?: '/';

match (true) {
    $method === 'GET' && $path === '/auth' => route_auth(),
    $method === 'GET' && $path === '/oauth/callback' => route_callback(),
    $method === 'GET' && $path === '/api/me' => route_me(),
    $method === 'GET' && $path === '/api/activities' => route_activities(),
    $method === 'POST' && $path === '/api/logout' => (function () {
        session_clear();
        send_json(['ok' => true]);
    })(),
    $method === 'POST' && $path === '/logout' => (function () {
        session_clear();
        redirect(frontend_url());
    })(),
    default => send_json(['error' => 'not_found'], 404),
};
