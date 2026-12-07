import {
  forwardRef,
  memo,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import Map, {
  AttributionControl,
  Layer,
  Popup,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import type { GeoJSONSource, Map as MaplibreMap } from "maplibre-gl";

import { MapControls } from "@/components/MapControls";
import type { Feature, FeatureCollection, LineString } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";

import { RoutePopupCard } from "@/components/RoutePopupCard";
import {
  ROUTE_COLOR,
  ROUTE_DIM_COLOR_DARK,
  ROUTE_DIM_COLOR_LIGHT,
  ROUTE_GLOW_DARK,
  ROUTE_GLOW_LIGHT,
  ROUTE_HEAD_COLOR,
  ROUTE_HEAD_COLOR_LIGHT,
  ROUTE_MAX_LINE_WIDTH,
  ROUTE_MIN_LINE_WIDTH,
} from "@/lib/constants";
import {
  activitiesToFrequencySegmentGeoJSON,
  createFrequencyAccumulator,
  type FrequencyAccumulator,
} from "@/lib/geojson";
import { MAP_STYLES } from "@/lib/mapStyles";
import {
  boundsContain,
  getRoutePath,
  orderFromHotspot,
  sliceRange,
  unionBounds,
  type Bounds,
  type RoutePath,
  type RouteProperties,
} from "@/lib/routePath";
import type { Activity, AnimationProgress, MapStyle } from "@/types";

type RouteMapProps = {
  /** Alle geladenen Aktivitäten (Reihenfolge egal – sortiert wird intern). */
  activities: Activity[];
  /** Ändert sich bei jedem neuen Ladevorgang → Animation startet neu. */
  loadId: number;
  /** Es kommen noch weitere Seiten. */
  loadingData: boolean;
  /** Ändert sich, wenn der Nutzer die Animation überspringt. */
  skipToken: number;
  sportFilter: string;
  mapStyle: MapStyle;
  onProgress: (progress: AnimationProgress) => void;
  /** Beispielrouten ohne Login: kein Popup, kein Link zu Strava. */
  demo?: boolean;
  /** Klick auf die Sportart im Popup: nach dieser Sportart filtern. */
  onSportSelect?: (sport: string) => void;
};

export type RouteMapHandle = {
  exportImage: () => string | null;
};

type PopupInfo = RouteProperties & {
  longitude: number;
  latitude: number;
};

type ActiveRoute = {
  path: RoutePath;
  start: number;
  duration: number;
};

const EMPTY_FC: FeatureCollection = { type: "FeatureCollection", features: [] };

/** Gesamtdauer der Zeitachse, auf der die Routen starten. */
const TIMELINE_MS = 12000;
/** Mischung der Zeitachse: Anteil nach Rang (Rest nach log. Entfernung). */
const RANK_WEIGHT = 0.5;
const MIN_DRAW_MS = 700;
const MAX_DRAW_MS = 1500;
/** Weniger Routen → kürzere Zeitachse (ca. so viel pro Route, max. TIMELINE_MS). */
const PER_ROUTE_MS = 250;
// Häufigkeits-Ansicht nur einmal pro Sekunde neu aufbereiten: sie besteht
// aus zehntausenden Segmenten, häufigeres setData lässt die Karte flackern.
const COMMIT_FLUSH_MS = 1000;
// So lange bleibt eine fertige Route zusätzlich in der Zeichen-Ebene, bis die
// Häufigkeits-Ebene sie sicher übernommen hat (sonst blitzt eine Lücke auf).
const LINGER_MS = 2500;
/** Länge des leuchtenden Schweifs als Anteil der Route. */
const TAIL_FRACTION = 0.18;
const PROGRESS_REPORT_MS = 100;
/** Kamera passt sich höchstens so oft an den wachsenden Ausschnitt an. */
const CAMERA_MIN_GAP_MS = 600;
const CAMERA_MOVE_MS = 1000;
const FIRST_CAMERA_MS = 1400;
const FINAL_FIT_MS = 1200;
/**
 * Beispielansicht: nach der Animation so weit rauszoomen, dass die Spinne
 * gut die Hälfte des Bildes füllt und rundum Umland zu sehen ist.
 */
const DEMO_OUTRO_SCALE = 1.4;
const DEMO_OUTRO_MS = 2600;

/** `bounds` um die eigene Mitte um `factor` vergrößert. */
function scaleBounds(bounds: Bounds, factor: number): Bounds {
  const [[west, south], [east, north]] = bounds;
  const cx = (west + east) / 2;
  const cy = (south + north) / 2;
  const dx = ((east - west) / 2) * factor;
  const dy = ((north - south) / 2) * factor;
  return [
    [cx - dx, cy - dy],
    [cx + dx, cy + dy],
  ];
}

/*
 * Ohne Login nur große Städte beschriften (Leipzig, Chemnitz, Berlin …):
 * Dörfer, Kleinstädte, Ortsteile und Gewässernamen ausblenden.
 */
const DEMO_HIDDEN_LABEL_LAYERS = [
  "place_hamlet",
  "place_suburbs",
  "place_villages",
  "place_town",
  "place_city_dot_z7",
  "waterway_label",
  "watername_lake",
];

function applyDemoLabels(map: MaplibreMap, demo: boolean) {
  for (const id of DEMO_HIDDEN_LABEL_LAYERS) {
    if (!map.getLayer(id)) continue;
    map.setLayoutProperty(id, "visibility", demo ? "none" : "visible");
  }
  // Mittelgroße Städte (Chemnitz, Halle) zeigt der Stil erst ab Zoom 8;
  // in der weiten Beispielansicht schon früher.
  if (map.getLayer("place_city_r6")) {
    map.setLayerZoomRange("place_city_r6", demo ? 6 : 8, 24);
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

function cameraPadding() {
  const card = document.querySelector("[data-slot='card']");
  const cardHeight =
    card instanceof HTMLElement ? card.getBoundingClientRect().height : 160;
  return { top: 120, left: 60, right: 60, bottom: cardHeight + 48 };
}

/**
 * Für den Auszoom der Beispielrouten: mittig zwischen Fensteroberkante und
 * Oberkante der Box, nicht mittig im ganzen Fenster.
 */
function outroPadding() {
  const card = document.querySelector("[data-slot='card']");
  const cardTop =
    card instanceof HTMLElement
      ? card.getBoundingClientRect().top
      : window.innerHeight - 160;
  const gap = 24;
  return {
    top: gap,
    left: 60,
    right: 60,
    bottom: Math.max(gap, window.innerHeight - cardTop + gap),
  };
}

/**
 * Startzeitpunkte (ms) für Routen, die nach Reichweite sortiert sind: halb
 * nach Rang, halb nach log. Entfernung – so wächst der Umkreis gleichmäßig
 * in Zoomstufen, und die vielen nahen Routen bekommen trotzdem Zeit.
 */
function buildSchedule(reachKm: number[]): number[] {
  const count = reachKm.length;
  if (!count) return [];
  const total = Math.min(TIMELINE_MS, count * PER_ROUTE_MS);
  const logs = reachKm.map((km) => Math.log(Math.max(0.5, km)));
  const minLog = logs[0];
  const logSpan = Math.max(1e-6, logs[count - 1] - minLog);
  return logs.map((value, index) => {
    const rank = count > 1 ? index / (count - 1) : 0;
    const distance = (value - minLog) / logSpan;
    return total * (RANK_WEIGHT * rank + (1 - RANK_WEIGHT) * distance);
  });
}

function fitCamera(map: MaplibreMap, bounds: Bounds, duration: number) {
  map.fitBounds(bounds, {
    padding: cameraPadding(),
    maxZoom: 14,
    duration,
    essential: true,
  });
}

function matchesSport(
  activity: Pick<Activity, "sport_type">,
  sportFilter: string,
) {
  if (!sportFilter || sportFilter === "all") return true;
  return activity.sport_type.toLowerCase() === sportFilter.toLowerCase();
}

/**
 * Routen, die die Animation zeichnet: nur die gewählte Sportart. Gibt es
 * davon keine, setzt App den Filter auf "Alle" zurück; dann alle.
 */
function animatedActivities(activities: Activity[], sportFilter: string) {
  const matching = activities.filter((activity) =>
    matchesSport(activity, sportFilter),
  );
  return matching.length ? matching : activities;
}

function sportFilterExpression(sportFilter: string) {
  if (!sportFilter || sportFilter === "all") return ["literal", true];
  return ["==", ["downcase", ["get", "sport_type"]], sportFilter.toLowerCase()];
}

const RouteMapInner = forwardRef<RouteMapHandle, RouteMapProps>(
  function RouteMap(
    {
      activities,
      loadId,
      loadingData,
      skipToken,
      sportFilter,
      mapStyle,
      onProgress,
      demo = false,
      onSportSelect,
    },
    ref,
  ) {
    const mapRef = useRef<MapRef>(null);
    const [popupInfo, setPopupInfo] = useState<PopupInfo | null>(null);
    const [cursor, setCursor] = useState<string>("");
    const [committed, setCommitted] = useState<
      Feature<LineString, RouteProperties>[]
    >([]);
    const [animationDone, setAnimationDone] = useState(false);
    const [mapReady, setMapReady] = useState(false);

    // Aktuelle Props für die rAF-Schleife, ohne sie neu zu starten.
    const latest = useRef({
      activities,
      loadingData,
      onProgress,
      sportFilter,
      demo,
    });
    latest.current = { activities, loadingData, onProgress, sportFilter, demo };

    const userMovedRef = useRef(false);
    const skipHandlerRef = useRef<(() => void) | null>(null);

    const lightMap = mapStyle === "positron";

    const filteredActivities = useMemo(
      () =>
        activities.filter(
          (activity) =>
            Boolean(activity.polyline) && matchesSport(activity, sportFilter),
        ),
      [activities, sportFilter],
    );

    // Häufigkeit wächst schon während der Animation mit jeder fertigen
    // Route mit, damit Linienbreite und Farbe am Ende nicht springen.
    const accumulatorRef = useRef<{
      source: Activity[];
      acc: FrequencyAccumulator;
    } | null>(null);

    const segmentGeoJSON = useMemo(() => {
      if (animationDone) {
        return activitiesToFrequencySegmentGeoJSON(filteredActivities);
      }
      // Neuer Ladevorgang oder anderer Sportfilter: neu anfangen.
      let state = accumulatorRef.current;
      if (!committed.length || !state || state.source !== filteredActivities) {
        state = {
          source: filteredActivities,
          acc: createFrequencyAccumulator(),
        };
        accumulatorRef.current = state;
      }
      const byId = new globalThis.Map(
        filteredActivities.map((a) => [a.id, a] as const),
      );
      for (const feature of committed) {
        const activity = byId.get(feature.properties.id);
        if (activity && !state.acc.has(activity.id)) state.acc.add(activity);
      }
      return state.acc.toGeoJSON();
    }, [animationDone, filteredActivities, committed]);

    const committedGeoJSON = useMemo<FeatureCollection>(
      () => ({ type: "FeatureCollection", features: committed }),
      [committed],
    );

    useImperativeHandle(ref, () => ({
      exportImage: () => {
        const map = mapRef.current?.getMap();
        if (!map) return null;
        // Frame neu rendern und den Buffer sofort lesen (gleicher Tick).
        map.redraw();
        return map.getCanvas().toDataURL("image/png");
      },
    }));

    // Nutzer bewegt die Karte selbst → Auto-Kamera pausieren.
    useEffect(() => {
      const map = mapRef.current?.getMap();
      if (!map) return;
      const onMoveStart = (event: { originalEvent?: unknown }) => {
        if (event.originalEvent) userMovedRef.current = true;
      };
      map.on("movestart", onMoveStart);
      return () => {
        map.off("movestart", onMoveStart);
      };
    });

    // ---- Animationsschleife (pro Ladevorgang) ---------------------------
    // Ablauf: erst alle Seiten laden, dann den Ort mit den meisten Routen
    // suchen und die Routen von dort aus nach Entfernung zeichnen (nächste
    // zuerst). Der Kartenausschnitt wächst dabei nur nach außen.
    useEffect(() => {
      let frame = 0;
      let cancelled = false;

      let order: { path: RoutePath; reachKm: number }[] | null = null;
      /** Startzeitpunkt je Route relativ zu `timelineStart` (ms). */
      let schedule: number[] = [];
      let timelineStart = 0;
      let nextIndex = 0;
      let active: ActiveRoute[] = [];
      let finished: Feature<LineString, RouteProperties>[] = [];
      let drawnCount = 0;
      let lastFlush = 0;
      // Fertige Routen, die übergangsweise weiter gezeichnet werden.
      let lingering: { feature: Feature; until: number }[] = [];
      let lingerTimeout = 0;
      const linger = (feature: Feature, now: number) =>
        lingering.push({ feature, until: now + LINGER_MS });
      let lastReport = 0;
      let lastCamera = -Infinity;
      let targetBounds: Bounds | null = null;
      let cameraDirty = false;
      let firstFit = true;
      let skipRequested = false;
      let current: Activity | null = null;
      let radiusKm = 0;

      userMovedRef.current = false;
      setCommitted([]);
      setAnimationDone(false);
      setPopupInfo(null);

      const getDrawingSource = () =>
        mapRef.current?.getMap().getSource("route-drawing") as
          GeoJSONSource | undefined;

      const getTailSource = () =>
        mapRef.current?.getMap().getSource("route-tail") as
          GeoJSONSource | undefined;

      const flush = () => {
        if (!finished.length) return;
        const batch = finished;
        finished = [];
        setCommitted((prev) => prev.concat(batch));
      };

      const extendBounds = (path: RoutePath) => {
        if (targetBounds && boundsContain(targetBounds, path.bounds)) return;
        targetBounds = unionBounds(targetBounds, path.bounds);
        cameraDirty = true;
      };

      const report = (animating: boolean) => {
        latest.current.onProgress({
          drawn: drawnCount,
          total: order
            ? order.length
            : animatedActivities(
                latest.current.activities,
                latest.current.sportFilter,
              ).length,
          current,
          animating,
          radiusKm,
        });
      };

      const commitRemaining = (map: MaplibreMap) => {
        if (!order) return;
        for (; nextIndex < order.length; nextIndex++) {
          const { path, reachKm } = order[nextIndex];
          extendBounds(path);
          finished.push(path.feature);
          linger(path.feature, performance.now());
          drawnCount++;
          current = path.activity;
          radiusKm = reachKm;
        }
        for (const route of active) {
          finished.push(route.path.feature);
          linger(route.path.feature, performance.now());
          drawnCount++;
        }
        active = [];
        flush();
        getTailSource()?.setData(EMPTY_FC);
        if (targetBounds && !userMovedRef.current) {
          fitCamera(map, targetBounds, FINAL_FIT_MS);
        }
      };

      const tick = (now: number) => {
        if (cancelled) return;
        const {
          activities: all,
          loadingData: stillLoading,
          sportFilter: sportNow,
        } = latest.current;
        const map = mapRef.current?.getMap();

        if (
          !map ||
          !map.isStyleLoaded() ||
          !getDrawingSource() ||
          !getTailSource()
        ) {
          frame = requestAnimationFrame(tick);
          return;
        }

        // Erst alles laden – die Reihenfolge hängt von allen Routen ab.
        if (!order) {
          if (stillLoading) {
            if (now - lastReport >= PROGRESS_REPORT_MS) {
              report(true);
              lastReport = now;
            }
            frame = requestAnimationFrame(tick);
            return;
          }
          // Nur die gewählte Sportart animieren; ausgeblendete Routen
          // würden sonst unsichtbar Zeit in der Abfolge belegen.
          const paths = animatedActivities(all, sportNow)
            .map(getRoutePath)
            .filter((path): path is RoutePath => path != null);
          order = orderFromHotspot(paths).ordered;
          schedule = buildSchedule(order.map((entry) => entry.reachKm));
          timelineStart = now;
        }

        if (skipRequested) {
          skipRequested = false;
          commitRemaining(map);
        }

        // Neue Routen starten, sobald ihr Zeitpunkt erreicht ist.
        const elapsed = now - timelineStart;
        while (nextIndex < order.length && schedule[nextIndex] <= elapsed) {
          const { path, reachKm } = order[nextIndex];
          // Zeichendauer ~ Abstand zu den folgenden Starts: dichte Phasen
          // überlappen, ruhige Phasen fahren gemächlicher.
          const lookahead = schedule[Math.min(order.length - 1, nextIndex + 4)];
          active.push({
            path,
            start: now,
            duration: clamp(
              lookahead - schedule[nextIndex],
              MIN_DRAW_MS,
              MAX_DRAW_MS,
            ),
          });
          nextIndex++;
          extendBounds(path);
          current = path.activity;
          radiusKm = reachKm;
        }

        // Laufende Routen fortschreiben.
        const lines: Feature[] = [];
        const tails: Feature[] = [];
        const stillActive: ActiveRoute[] = [];
        for (const route of active) {
          const t = (now - route.start) / route.duration;
          if (t >= 1) {
            finished.push(route.path.feature);
            linger(route.path.feature, now);
            drawnCount++;
            continue;
          }
          const progress = easeInOut(t);
          const properties = route.path.feature.properties;
          lines.push({
            type: "Feature",
            properties,
            geometry: {
              type: "LineString",
              coordinates: sliceRange(route.path, 0, progress),
            },
          });
          tails.push({
            type: "Feature",
            properties,
            geometry: {
              type: "LineString",
              coordinates: sliceRange(
                route.path,
                Math.max(0, progress - TAIL_FRACTION),
                progress,
              ),
            },
          });
          stillActive.push(route);
        }
        active = stillActive;

        if (finished.length && now - lastFlush >= COMMIT_FLUSH_MS) {
          flush();
          lastFlush = now;
        }

        // Fertige Routen bleiben noch eine Weile hier sichtbar, bis die
        // Häufigkeits-Ebene sie übernommen hat.
        lingering = lingering.filter((entry) => entry.until > now);
        getDrawingSource()?.setData({
          type: "FeatureCollection",
          features: [...lingering.map((entry) => entry.feature), ...lines],
        });
        getTailSource()?.setData({
          type: "FeatureCollection",
          features: tails,
        });

        // Ausschnitt wächst mit – nur nach außen.
        if (
          cameraDirty &&
          targetBounds &&
          !userMovedRef.current &&
          now - lastCamera >= CAMERA_MIN_GAP_MS
        ) {
          fitCamera(
            map,
            targetBounds,
            firstFit ? FIRST_CAMERA_MS : CAMERA_MOVE_MS,
          );
          firstFit = false;
          cameraDirty = false;
          lastCamera = now;
        }

        const isDone = nextIndex >= order.length && active.length === 0;

        if (isDone) {
          flush();
          getTailSource()?.setData(EMPTY_FC);
          // Die Endansicht wird noch aufbereitet: Linien erst danach leeren.
          getDrawingSource()?.setData({
            type: "FeatureCollection",
            features: lingering.map((entry) => entry.feature),
          });
          lingerTimeout = window.setTimeout(
            () => getDrawingSource()?.setData(EMPTY_FC),
            LINGER_MS,
          );
          if (latest.current.demo && targetBounds && !userMovedRef.current) {
            // Beispielrouten: langsam rauszoomen, Spinne bleibt mittig.
            map.fitBounds(scaleBounds(targetBounds, DEMO_OUTRO_SCALE), {
              padding: outroPadding(),
              duration: DEMO_OUTRO_MS,
              essential: false, // reduzierte Bewegung: springt direkt
            });
          } else if (cameraDirty && targetBounds && !userMovedRef.current) {
            fitCamera(map, targetBounds, FINAL_FIT_MS);
          }
          report(false);
          setAnimationDone(true);
          return;
        }

        if (now - lastReport >= PROGRESS_REPORT_MS) {
          report(true);
          lastReport = now;
        }

        frame = requestAnimationFrame(tick);
      };

      // Skip-Handler über Ref; ausgeführt im nächsten Frame (ggf. erst,
      // wenn alle Daten geladen sind).
      skipHandlerRef.current = () => {
        skipRequested = true;
      };
      frame = requestAnimationFrame(tick);

      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
        window.clearTimeout(lingerTimeout);
        skipHandlerRef.current = null;
      };
    }, [loadId]);

    const lastSkipToken = useRef(skipToken);
    useEffect(() => {
      if (skipToken === lastSkipToken.current) return;
      lastSkipToken.current = skipToken;
      skipHandlerRef.current?.();
    }, [skipToken]);

    // Beschriftung je nach Modus, auch nach jedem Wechsel des Kartenstils.
    useEffect(() => {
      const map = mapRef.current?.getMap();
      if (!map) return;
      const apply = () => applyDemoLabels(map, demo);
      if (map.isStyleLoaded()) apply();
      // styledata kommt teils, bevor die Ebenen da sind; idle danach sicher.
      map.on("styledata", apply);
      map.on("idle", apply);
      return () => {
        map.off("styledata", apply);
        map.off("idle", apply);
      };
    }, [demo, mapStyle, mapReady]);

    // Sportfilter nach der Animation: Ausschnitt an gefilterte Routen anpassen.
    useEffect(() => {
      if (!animationDone) return;
      const map = mapRef.current?.getMap();
      if (!map) return;
      let bounds: Bounds | null = null;
      for (const activity of filteredActivities) {
        const path = getRoutePath(activity);
        if (path) bounds = unionBounds(bounds, path.bounds);
      }
      if (bounds) fitCamera(map, bounds, 800);
      // nur bei Filterwechsel, nicht bei jedem Render
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sportFilter]);

    function handleMapClick(event: MapLayerMouseEvent) {
      if (demo) return;
      const feature = event.features?.[0];
      if (!feature?.properties) {
        setPopupInfo(null);
        return;
      }

      const raw = feature.properties as Record<string, unknown>;
      setPopupInfo({
        id: Number(raw.id),
        name: String(raw.name),
        sport_type: String(raw.sport_type),
        start_date: String(raw.start_date),
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
      });
    }

    const selectedId = popupInfo?.id ?? -1;
    const hasSelection = popupInfo != null;
    const filter = sportFilterExpression(sportFilter);

    return (
      <div className="fixed inset-0 z-0 h-dvh w-full">
        <Map
          ref={mapRef}
          initialViewState={{
            longitude: 10.447,
            latitude: 51.163,
            zoom: 5,
          }}
          mapStyle={MAP_STYLES[mapStyle]}
          style={{ width: "100%", height: "100%" }}
          cursor={cursor}
          attributionControl={false}
          onLoad={(event) => {
            setMapReady(true);
            // Attribution startet eingeklappt (i), damit sie nicht unter
            // der Ladeanzeige liegt; ein Klick klappt sie auf.
            event.target
              .getContainer()
              .querySelector(".maplibregl-ctrl-attrib")
              ?.classList.remove("maplibregl-compact-show");
          }}
          interactiveLayerIds={["routes-hit"]}
          onClick={handleMapClick}
          onMouseEnter={(event) => {
            if (!demo && event.features?.length) setCursor("pointer");
          }}
          onMouseLeave={() => setCursor("")}
        >
          <AttributionControl position="top-left" compact />
          <MapControls />

          {/* Endansicht: Häufigkeit je Segment */}
          {/* tolerance 0: sonst verwirft MapLibre beim Rauszoomen die vielen
              kurzen Segmente und die Linien wirken gepunktet. */}
          <Source
            id="route-segments"
            type="geojson"
            data={segmentGeoJSON}
            tolerance={0}
          >
            <Layer
              id="routes-frequency"
              type="line"
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{
                // Voll deckend: die Segmente überlappen an jedem Gelenk, mit
                // Transparenz entstünde dort ein "Perlenketten"-Muster.
                // Gedimmt wird bei Auswahl deshalb über die Farbe.
                "line-color": hasSelection
                  ? mapStyle === "positron"
                    ? ROUTE_DIM_COLOR_LIGHT
                    : ROUTE_DIM_COLOR_DARK
                  : ROUTE_COLOR,
                "line-opacity": 1,
                // Zoom-aware width so segments stay visible when zoomed out
                // (tiny per-segment LineStrings otherwise look thin/broken).
                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  4,
                  [
                    "max",
                    3.5,
                    [
                      "min",
                      ROUTE_MAX_LINE_WIDTH,
                      ["*", ["max", 1, ["get", "count"]], 0.55],
                    ],
                  ],
                  8,
                  [
                    "max",
                    ROUTE_MIN_LINE_WIDTH,
                    ["min", ROUTE_MAX_LINE_WIDTH, ["max", 1, ["get", "count"]]],
                  ],
                  14,
                  [
                    "min",
                    ROUTE_MAX_LINE_WIDTH,
                    ["max", ROUTE_MIN_LINE_WIDTH, ["get", "count"]],
                  ],
                ],
              }}
            />
          </Source>

          {/* Fertig gezeichnete Routen: nur Auswahl und Klickfläche; sichtbar
              sind sie über die Häufigkeits-Ansicht oben. */}
          <Source id="routes" type="geojson" data={committedGeoJSON}>
            <Layer
              id="routes-selected"
              type="line"
              filter={["==", ["get", "id"], selectedId]}
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{
                "line-color": ROUTE_COLOR,
                "line-width": 4,
                "line-opacity": 1,
              }}
            />
            <Layer
              id="routes-hit"
              type="line"
              filter={filter as never}
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{
                "line-color": ROUTE_COLOR,
                "line-width": 10,
                "line-opacity": 0,
              }}
            />
          </Source>

          {/* Gerade "fahrende" Routen (bisher gefahrener Teil) */}
          <Source id="route-drawing" type="geojson" data={EMPTY_FC}>
            <Layer
              id="drawing-line"
              type="line"
              filter={filter as never}
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{
                "line-color": ROUTE_COLOR,
                // Wie ein einmal gefahrenes Segment der Häufigkeits-Ansicht,
                // damit die Linie beim Übergeben nicht dicker wird.
                "line-opacity": 1,
                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  4,
                  3.5,
                  8,
                  ROUTE_MIN_LINE_WIDTH,
                ],
              }}
            />
          </Source>

          {/* Leuchtender Schweif an der Spitze (Verlauf entlang der Linie) */}
          <Source id="route-tail" type="geojson" data={EMPTY_FC} lineMetrics>
            <Layer
              id="tail-glow"
              type="line"
              filter={filter as never}
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{
                "line-width": 9,
                "line-blur": 7,
                "line-gradient": [
                  "interpolate",
                  ["linear"],
                  ["line-progress"],
                  0,
                  "rgba(252, 82, 1, 0)",
                  1,
                  lightMap ? ROUTE_GLOW_LIGHT : ROUTE_GLOW_DARK,
                ],
              }}
            />
            <Layer
              id="tail-line"
              type="line"
              filter={filter as never}
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{
                // Etwas breiter als die Linie darunter, damit die Spitze
                // sichtbar über ihr liegt.
                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  4,
                  4.5,
                  8,
                  ROUTE_MIN_LINE_WIDTH + 1,
                ],
                "line-gradient": [
                  "interpolate",
                  ["linear"],
                  ["line-progress"],
                  0,
                  "rgba(252, 82, 1, 0)",
                  0.55,
                  ROUTE_COLOR,
                  1,
                  lightMap ? ROUTE_HEAD_COLOR_LIGHT : ROUTE_HEAD_COLOR,
                ],
              }}
            />
          </Source>

          {popupInfo ? (
            <Popup
              longitude={popupInfo.longitude}
              latitude={popupInfo.latitude}
              closeButton={false}
              closeOnClick={false}
              anchor="bottom"
              offset={12}
              maxWidth="none"
              onClose={() => setPopupInfo(null)}
              className="route-popup"
            >
              <RoutePopupCard
                activity={popupInfo}
                sportActive={
                  matchesSport(popupInfo, sportFilter) && sportFilter !== "all"
                }
                onSportClick={
                  onSportSelect
                    ? () => {
                        setPopupInfo(null);
                        onSportSelect(
                          matchesSport(popupInfo, sportFilter) &&
                            sportFilter !== "all"
                            ? "all"
                            : popupInfo.sport_type.trim(),
                        );
                      }
                    : undefined
                }
                onClose={() => setPopupInfo(null)}
              />
            </Popup>
          ) : null}
        </Map>
      </div>
    );
  },
);

export const RouteMap = memo(RouteMapInner);
