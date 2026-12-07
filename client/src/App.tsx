import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ControlCard } from "@/components/ControlCard";
import { LoadingHud } from "@/components/LoadingHud";
import { RouteMap, type RouteMapHandle } from "@/components/RouteMap";
import {
  defaultDateRange,
  fetchActivityPages,
  fetchMe,
  logout,
} from "@/lib/api";
import { DEMO_ACTIVITIES } from "@/lib/demoRoutes";
import { isDarkMapStyle } from "@/lib/mapStyles";
import type { Activity, AnimationProgress, MapStyle } from "@/types";

const MAP_STYLES: MapStyle[] = ["dark", "positron", "satellite"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const prefersDark = () =>
  window.matchMedia("(prefers-color-scheme: dark)").matches;

/** Ohne eigene Wahl folgt die Karte dem Gerät: dunkel oder hell. */
const systemMapStyle = (): MapStyle => (prefersDark() ? "dark" : "positron");

/** Ansicht aus der URL lesen (?from=…&to=…&sport=…&style=…). */
function readUrlState(defaults: { from: string; to: string }) {
  const params = new URLSearchParams(window.location.search);
  const from = params.get("from");
  const to = params.get("to");
  const style = params.get("style") as MapStyle | null;
  return {
    from: from && DATE_RE.test(from) ? from : defaults.from,
    to: to && DATE_RE.test(to) ? to : defaults.to,
    sport: params.get("sport") || "all",
    mapStyle: style && MAP_STYLES.includes(style) ? style : systemMapStyle(),
    styleChosen: !!style && MAP_STYLES.includes(style),
  };
}

const IDLE_PROGRESS: AnimationProgress = {
  drawn: 0,
  total: 0,
  current: null,
  animating: false,
  radiusKm: 0,
};

function App() {
  const mapRef = useRef<RouteMapHandle>(null);
  const defaults = useMemo(() => defaultDateRange(), []);
  const initial = useMemo(() => readUrlState(defaults), [defaults]);

  const [authenticated, setAuthenticated] = useState(false);
  // Erst nach der Antwort von /api/me wissen wir, ob die Beispielrouten
  // laufen sollen; sonst blitzen sie vor dem echten Laden kurz auf.
  const [authChecked, setAuthChecked] = useState(false);
  const [athleteName, setAthleteName] = useState<string | null>(null);
  const [athleteAvatar, setAthleteAvatar] = useState<string | null>(null);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [sport, setSport] = useState(initial.sport);
  const [mapStyle, setMapStyle] = useState<MapStyle>(initial.mapStyle);
  // Hat die Person die Karte selbst gewählt? Dann gilt ihre Wahl, sonst das Gerät.
  const styleChosen = useRef(initial.styleChosen);
  const [loading, setLoading] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loadId, setLoadId] = useState(0);
  const [dataProgress, setDataProgress] = useState(0);
  const [skipToken, setSkipToken] = useState(0);
  const [animProgress, setAnimProgress] =
    useState<AnimationProgress>(IDLE_PROGRESS);
  const abortRef = useRef<AbortController | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Routen je Sportart; gezählt wird nur, was eine Strecke hat und damit
  // auf der Karte landet. Sportarten ganz ohne Strecke tauchen nicht auf.
  const sportCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const activity of activities) {
      const type = activity.sport_type?.trim();
      if (!type || !activity.polyline) continue;
      counts[type] = (counts[type] ?? 0) + 1;
    }
    return counts;
  }, [activities]);
  const sportOptions = useMemo(
    () => Object.keys(sportCounts).sort(),
    [sportCounts],
  );

  // Optional mit Zeitraum: Schnellwahl-Chips laden sofort, bevor der neue
  // State von from/to hier angekommen ist.
  const loadRoutes = useCallback(
    async (range?: { from: string; to: string }) => {
      const { from: rangeFrom, to: rangeTo } = range ?? { from, to };
      if (!rangeFrom || !rangeTo || rangeFrom > rangeTo) {
        setLoadError("Bitte wähle einen gültigen Zeitraum.");
        return;
      }

      setLoadError(null);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setActivities([]);
      setDataProgress(0);
      setAnimProgress(IDLE_PROGRESS);
      setLoadId((id) => id + 1);
      setLoading(true);

      try {
        const seen = new Set<number>();
        for await (const page of fetchActivityPages(
          rangeFrom,
          rangeTo,
          controller.signal,
        )) {
          const fresh = page.activities.filter((activity) => {
            if (seen.has(activity.id)) return false;
            seen.add(activity.id);
            return true;
          });
          if (fresh.length) setActivities((prev) => prev.concat(fresh));
          setDataProgress(page.progress);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof Error && error.message === "not_authenticated") {
          // Das Bedienfeld zeigt danach wieder den Login.
          setAuthenticated(false);
          return;
        }
        if (error instanceof Error && error.message === "rate_limited") {
          setLoadError(
            "Strava-Limit erreicht. In ein paar Minuten erneut versuchen.",
          );
          return;
        }
        console.error(error);
        setLoadError("Strava hat nicht geantwortet. Details in der Konsole.");
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
          abortRef.current = null;
        }
      }
    },
    [from, to],
  );

  useEffect(() => {
    fetchMe()
      .then((me) => {
        setAuthenticated(me.authenticated);
        setAthleteName(me.athleteName);
        setAthleteAvatar(me.athleteAvatar ?? null);
      })
      .catch(console.error)
      .finally(() => setAuthChecked(true));
  }, []);

  // Ohne Login zeichnet die Karte Beispielrouten, damit man sofort sieht,
  // was nach dem Verbinden passiert.
  const demo = authChecked && !authenticated;
  useEffect(() => {
    if (!demo) return;
    abortRef.current?.abort();
    setActivities(DEMO_ACTIVITIES);
    setLoading(false);
    setLoadId((id) => id + 1);
  }, [demo]);

  // Nur einmal nach dem Login automatisch laden — nicht bei jeder
  // Datumsänderung (vorher löste jede Eingabe einen Strava-Request aus).
  const loadRoutesRef = useRef(loadRoutes);
  loadRoutesRef.current = loadRoutes;
  useEffect(() => {
    if (authenticated) loadRoutesRef.current();
  }, [authenticated]);

  // Unbekannte Sportart erst nach dem Laden zurücksetzen (sonst ginge ein
  // Filter aus der URL verloren, bevor die Aktivitäten da sind).
  useEffect(() => {
    if (loading || !activities.length) return;
    if (sport !== "all" && !sportOptions.includes(sport)) {
      setSport("all");
    }
  }, [sport, sportOptions, loading, activities.length]);

  // Ansicht in die URL schreiben, damit sie teil- und neu ladbar ist.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Ohne Login laufen nur Beispielrouten: Zeitraum und Sportart gehören
    // dann nicht in die Adresse.
    if (authenticated) {
      params.set("from", from);
      params.set("to", to);
    } else {
      params.delete("from");
      params.delete("to");
    }
    if (sport === "all" || !authenticated) params.delete("sport");
    else params.set("sport", sport);
    if (styleChosen.current) params.set("style", mapStyle);
    else params.delete("style");
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
  }, [from, to, sport, mapStyle, authenticated]);

  // Oberfläche und Fav-Icon folgen der Karte.
  useEffect(() => {
    const theme = isDarkMapStyle(mapStyle) ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    const icon = document.getElementById("favicon");
    if (icon) icon.setAttribute("href", `/favicon-${theme}.svg`);
  }, [mapStyle]);

  // Stellt das Gerät um und wurde nichts gewählt, zieht die Karte mit.
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (!styleChosen.current) setMapStyle(systemMapStyle());
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  function handleMapStyleChange(style: MapStyle) {
    styleChosen.current = true;
    setMapStyle(style);
  }

  async function handleLogout() {
    abortRef.current?.abort();
    await logout();
    setAuthenticated(false);
    setAthleteName(null);
    setActivities([]);
  }

  function saveMapAsImage() {
    const cardEl = document.querySelector("[data-slot='card']");
    const fabEl = document.querySelector("[data-slot='save-fab']");
    const controls = document.querySelector("[data-slot='map-controls']");

    const previous = {
      card: cardEl instanceof HTMLElement ? cardEl.style.visibility : "",
      fab: fabEl instanceof HTMLElement ? fabEl.style.visibility : "",
      controls:
        controls instanceof HTMLElement ? controls.style.visibility : "",
    };

    if (cardEl instanceof HTMLElement) cardEl.style.visibility = "hidden";
    if (fabEl instanceof HTMLElement) fabEl.style.visibility = "hidden";
    if (controls instanceof HTMLElement) controls.style.visibility = "hidden";

    const dataUrl = mapRef.current?.exportImage();

    if (cardEl instanceof HTMLElement) cardEl.style.visibility = previous.card;
    if (fabEl instanceof HTMLElement) fabEl.style.visibility = previous.fab;
    if (controls instanceof HTMLElement) {
      controls.style.visibility = previous.controls;
    }

    if (!dataUrl) {
      window.alert("Konnte die Karte nicht als Bild speichern.");
      return;
    }

    const timestamp = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    const filename = `strava-map-${timestamp.getFullYear()}${pad(timestamp.getMonth() + 1)}${pad(timestamp.getDate())}-${pad(timestamp.getHours())}${pad(timestamp.getMinutes())}${pad(timestamp.getSeconds())}.png`;

    const link = document.createElement("a");
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="h-dvh overflow-hidden">
      <RouteMap
        ref={mapRef}
        activities={activities}
        loadId={loadId}
        loadingData={loading}
        skipToken={skipToken}
        sportFilter={demo ? "all" : sport}
        demo={demo}
        onSportSelect={setSport}
        mapStyle={mapStyle}
        onProgress={setAnimProgress}
      />

      {authenticated && (loadId > 0 || loadError) ? (
        <LoadingHud
          loadingData={loading}
          dataProgress={dataProgress}
          progress={animProgress}
          error={loadError}
          onSkip={() => setSkipToken((token) => token + 1)}
          onRetry={() => loadRoutes()}
        />
      ) : null}

      <ControlCard
        authenticated={authenticated}
        athleteName={athleteName}
        athleteAvatar={athleteAvatar}
        from={from}
        to={to}
        sport={sport}
        sportOptions={sportOptions}
        sportCounts={sportCounts}
        loading={loading}
        mapStyle={mapStyle}
        onSportChange={setSport}
        onMapStyleChange={handleMapStyleChange}
        onLoadRange={(range) => {
          setFrom(range.from);
          setTo(range.to);
          void loadRoutes(range);
        }}
        onLogout={handleLogout}
        onSaveImage={saveMapAsImage}
      />
    </div>
  );
}

export default App;
