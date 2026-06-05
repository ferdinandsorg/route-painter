import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ControlCard } from "@/components/ControlCard";
import { RouteMap, type RouteMapHandle } from "@/components/RouteMap";
import { Button } from "@/components/ui/button";
import {
  defaultDateRange,
  fetchActivities,
  fetchMe,
  logout,
} from "@/lib/api";
import { isDarkMapStyle } from "@/lib/mapStyles";
import type { Activity, MapStyle } from "@/types";

function App() {
  const mapRef = useRef<RouteMapHandle>(null);
  const defaults = useMemo(() => defaultDateRange(), []);

  const [authenticated, setAuthenticated] = useState(false);
  const [athleteName, setAthleteName] = useState<string | null>(null);
  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const [sport, setSport] = useState("all");
  const [mapStyle, setMapStyle] = useState<MapStyle>("dark");
  const [loading, setLoading] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);

  const sportOptions = useMemo(
    () =>
      Array.from(
        new Set(
          activities
            .map((activity) => activity.sport_type?.trim())
            .filter(Boolean) as string[]
        )
      ).sort(),
    [activities]
  );

  const loadRoutes = useCallback(async () => {
    if (!from || !to) {
      window.alert("Bitte wähle einen gültigen Zeitraum.");
      return;
    }

    setLoading(true);
    try {
      const nextActivities = await fetchActivities(from, to);
      setActivities(nextActivities);
    } catch (error) {
      if (error instanceof Error && error.message === "not_authenticated") {
        window.alert("Nicht eingeloggt. Bitte mit Strava einloggen.");
        setAuthenticated(false);
        return;
      }
      console.error(error);
      window.alert("Fehler beim Laden der Routen. Details in der Konsole.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchMe()
      .then((me) => {
        setAuthenticated(me.authenticated);
        setAthleteName(me.athleteName);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadRoutes();
    }
  }, [authenticated, loadRoutes]);

  useEffect(() => {
    if (sport !== "all" && !sportOptions.includes(sport)) {
      setSport("all");
    }
  }, [sport, sportOptions]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMapStyle(mapStyle));
  }, [mapStyle]);

  async function handleLogout() {
    await logout();
    setAuthenticated(false);
    setAthleteName(null);
    setActivities([]);
  }

  function saveMapAsImage() {
    const cardEl = document.querySelector("[data-slot='card']");
    const fabEl = document.querySelector("[data-slot='save-fab']");
    const controls = document.querySelector(".maplibregl-ctrl-top-left");

    const previous = {
      card: cardEl instanceof HTMLElement ? cardEl.style.visibility : "",
      fab: fabEl instanceof HTMLElement ? fabEl.style.visibility : "",
      controls: controls instanceof HTMLElement ? controls.style.visibility : "",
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
        sportFilter={sport}
        mapStyle={mapStyle}
      />

      <ControlCard
        authenticated={authenticated}
        athleteName={athleteName}
        from={from}
        to={to}
        sport={sport}
        sportOptions={sportOptions}
        mapStyle={mapStyle}
        loading={loading}
        timezone={Intl.DateTimeFormat().resolvedOptions().timeZone}
        onFromChange={setFrom}
        onToChange={setTo}
        onSportChange={setSport}
        onMapStyleChange={setMapStyle}
        onLoad={loadRoutes}
        onLogout={handleLogout}
      />

      {authenticated ? (
        <Button
          data-slot="save-fab"
          className="fixed right-4 bottom-44 z-[1000] rounded-full shadow-lg"
          onClick={saveMapAsImage}
        >
          Als Bild speichern
        </Button>
      ) : null}
    </div>
  );
}

export default App;
