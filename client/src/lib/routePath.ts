import type { Feature, LineString, Position } from "geojson";

import { decodePolyline, simplifyCoords } from "@/lib/polyline";
import type { Activity } from "@/types";

export type Bounds = [[number, number], [number, number]];

export type RouteProperties = {
  id: number;
  name: string;
  sport_type: string;
  start_date: string;
};

/** Vorberechneter Pfad einer Route für die "Abfahr"-Animation. */
export type RoutePath = {
  activity: Activity;
  coords: Position[]; // [lng, lat]
  cumulative: number[]; // kumulierte (genäherte) Länge je Punkt
  total: number;
  bounds: Bounds;
  feature: Feature<LineString, RouteProperties>;
};

const pathCache = new Map<number, RoutePath | null>();

export function getRoutePath(activity: Activity): RoutePath | null {
  const cached = pathCache.get(activity.id);
  if (cached !== undefined) return cached;

  const coords: Position[] = activity.polyline
    ? simplifyCoords(decodePolyline(activity.polyline)).map(([lat, lng]) => [
        lng,
        lat,
      ])
    : [];

  if (coords.length < 2) {
    pathCache.set(activity.id, null);
    return null;
  }

  const cumulative = [0];
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (let index = 0; index < coords.length; index++) {
    const [lng, lat] = coords[index];
    minLng = Math.min(minLng, lng);
    minLat = Math.min(minLat, lat);
    maxLng = Math.max(maxLng, lng);
    maxLat = Math.max(maxLat, lat);

    if (index > 0) {
      const [prevLng, prevLat] = coords[index - 1];
      const scale = Math.cos(((lat + prevLat) / 2) * (Math.PI / 180));
      const dx = (lng - prevLng) * scale;
      const dy = lat - prevLat;
      cumulative.push(cumulative[index - 1] + Math.hypot(dx, dy));
    }
  }

  const path: RoutePath = {
    activity,
    coords,
    cumulative,
    total: cumulative[cumulative.length - 1] || 1,
    bounds: [
      [minLng, minLat],
      [maxLng, maxLat],
    ],
    feature: {
      type: "Feature",
      properties: {
        id: activity.id,
        name: activity.name,
        sport_type: activity.sport_type,
        start_date: activity.start_date,
      },
      geometry: { type: "LineString", coordinates: coords },
    },
  };

  pathCache.set(activity.id, path);
  return path;
}

function pointAt(path: RoutePath, t: number): { index: number; point: Position } {
  const target = Math.min(1, Math.max(0, t)) * path.total;
  const { coords, cumulative } = path;

  // Binärsuche nach dem Segment, in dem `target` liegt.
  let lo = 0;
  let hi = cumulative.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid] < target) lo = mid + 1;
    else hi = mid;
  }

  const index = Math.max(1, lo);
  const segStart = cumulative[index - 1];
  const segLength = cumulative[index] - segStart || 1;
  const f = Math.min(1, Math.max(0, (target - segStart) / segLength));
  const [aLng, aLat] = coords[index - 1];
  const [bLng, bLat] = coords[index];
  return {
    index,
    point: [aLng + (bLng - aLng) * f, aLat + (bLat - aLat) * f],
  };
}

/** Teilstück der Route zwischen `t0` und `t1` (0..1, nach Distanz). */
export function sliceRange(path: RoutePath, t0: number, t1: number): Position[] {
  const start = pointAt(path, t0);
  const end = pointAt(path, Math.max(t0, t1));
  return [start.point, ...path.coords.slice(start.index, end.index), end.point];
}

export function unionBounds(a: Bounds | null, b: Bounds): Bounds {
  if (!a) return b;
  return [
    [Math.min(a[0][0], b[0][0]), Math.min(a[0][1], b[0][1])],
    [Math.max(a[1][0], b[1][0]), Math.max(a[1][1], b[1][1])],
  ];
}

export function boundsContain(outer: Bounds, inner: Bounds): boolean {
  return (
    inner[0][0] >= outer[0][0] &&
    inner[0][1] >= outer[0][1] &&
    inner[1][0] <= outer[1][0] &&
    inner[1][1] <= outer[1][1]
  );
}

// ---- Hotspot & Reihenfolge "von innen nach außen" -------------------------

/** Rastergröße für die Hotspot-Suche (~5 km). */
const HOTSPOT_CELL_DEG = 0.05;

function haversineKm(a: Position, b: Position): number {
  const toRad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * toRad;
  const dLng = (b[0] - a[0]) * toRad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a[1] * toRad) * Math.cos(b[1] * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Entfernung des am weitesten entfernten Routenpunkts vom Zentrum (km). */
export function farthestKm(path: RoutePath, center: Position): number {
  let max = 0;
  for (const coord of path.coords) {
    const distance = haversineKm(center, coord);
    if (distance > max) max = distance;
  }
  return max;
}

/**
 * Findet den Ort mit den meisten Routen (Startpunkte in einem ~5-km-Raster,
 * mit Nachbarzellen geglättet) und sortiert die Routen danach, wie weit sie
 * von dort aus reichen – nächste zuerst.
 */
export function orderFromHotspot(paths: RoutePath[]): {
  center: Position | null;
  ordered: { path: RoutePath; reachKm: number }[];
} {
  if (!paths.length) return { center: null, ordered: [] };

  const cells = new Map<string, Position[]>();
  const cellOf = ([lng, lat]: Position) =>
    [Math.floor(lng / HOTSPOT_CELL_DEG), Math.floor(lat / HOTSPOT_CELL_DEG)] as const;

  for (const path of paths) {
    const start = path.coords[0];
    const [x, y] = cellOf(start);
    const key = `${x},${y}`;
    const list = cells.get(key);
    if (list) list.push(start);
    else cells.set(key, [start]);
  }

  let best: Position[] = [];
  for (const key of cells.keys()) {
    const [x, y] = key.split(",").map(Number);
    const neighborhood: Position[] = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = cells.get(`${x + dx},${y + dy}`);
        if (list) neighborhood.push(...list);
      }
    }
    if (neighborhood.length > best.length) best = neighborhood;
  }

  const center: Position = [
    best.reduce((sum, p) => sum + p[0], 0) / best.length,
    best.reduce((sum, p) => sum + p[1], 0) / best.length,
  ];

  const ordered = paths
    .map((path) => ({ path, reachKm: farthestKm(path, center) }))
    .sort((a, b) => a.reachKm - b.reachKm);

  return { center, ordered };
}
