import type { FeatureCollection, Geometry, LineString, Position } from "geojson";

import { decodePolyline, simplifyCoords } from "@/lib/polyline";
import type { Activity } from "@/types";

export type RouteFeatureProperties = {
  id: number;
  name: string;
  sport_type: string;
  start_date: string;
};

export type SegmentFeatureProperties = {
  count: number;
  highlighted: boolean;
};

function roundCoord(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function segmentKey(a: [number, number], b: [number, number]): string {
  const pointA = `${roundCoord(a[0])},${roundCoord(a[1])}`;
  const pointB = `${roundCoord(b[0])},${roundCoord(b[1])}`;
  return pointA < pointB ? `${pointA}|${pointB}` : `${pointB}|${pointA}`;
}

export function getSegmentKeysForActivity(activity: Activity): Set<string> {
  const keys = new Set<string>();
  if (!activity.polyline) return keys;

  const coords = simplifyCoords(decodePolyline(activity.polyline));
  for (let index = 0; index < coords.length - 1; index++) {
    keys.add(segmentKey(coords[index], coords[index + 1]));
  }

  return keys;
}

export function activitiesToFrequencySegmentGeoJSON(
  activities: Activity[],
  selectedActivityId: number | null = null
): FeatureCollection<LineString, SegmentFeatureProperties> {
  const segments = new Map<
    string,
    { count: number; a: [number, number]; b: [number, number] }
  >();

  for (const activity of activities) {
    if (!activity.polyline) continue;

    const coords = simplifyCoords(decodePolyline(activity.polyline));
    for (let index = 0; index < coords.length - 1; index++) {
      const a = coords[index];
      const b = coords[index + 1];
      const key = segmentKey(a, b);
      const existing = segments.get(key);

      if (existing) {
        existing.count += 1;
      } else {
        segments.set(key, { count: 1, a, b });
      }
    }
  }

  const selectedKeys =
    selectedActivityId != null
      ? (() => {
          const selected = activities.find(
            (activity) => activity.id === selectedActivityId
          );
          return selected ? getSegmentKeysForActivity(selected) : new Set<string>();
        })()
      : null;

  const features = Array.from(segments.entries()).map(
    ([key, { count, a, b }]) => ({
      type: "Feature" as const,
      properties: {
        count,
        highlighted: selectedKeys === null || selectedKeys.has(key),
      },
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [a[1], a[0]],
          [b[1], b[0]],
        ] as Position[],
      },
    })
  );

  return {
    type: "FeatureCollection",
    features,
  };
}

export function activitiesToRouteGeoJSON(
  activities: Activity[]
): FeatureCollection<LineString, RouteFeatureProperties> {
  const features = activities
    .filter((activity) => activity.polyline)
    .map((activity) => {
      const coordinates: Position[] = simplifyCoords(
        decodePolyline(activity.polyline)
      ).map(([lat, lng]) => [lng, lat]);

      return {
        type: "Feature" as const,
        properties: {
          id: activity.id,
          name: activity.name,
          sport_type: activity.sport_type,
          start_date: activity.start_date,
        },
        geometry: {
          type: "LineString" as const,
          coordinates,
        },
      };
    })
    .filter((feature) => feature.geometry.coordinates.length >= 2);

  return {
    type: "FeatureCollection",
    features,
  };
}

export function getGeoJSONBounds(
  geojson: FeatureCollection
): [[number, number], [number, number]] | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (const feature of geojson.features) {
    const coords = extractCoordinates(feature.geometry);
    for (const [lng, lat] of coords) {
      minLng = Math.min(minLng, lng);
      minLat = Math.min(minLat, lat);
      maxLng = Math.max(maxLng, lng);
      maxLat = Math.max(maxLat, lat);
    }
  }

  if (!Number.isFinite(minLng)) return null;
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

function extractCoordinates(geometry: Geometry): Position[] {
  switch (geometry.type) {
    case "Point":
      return [geometry.coordinates];
    case "MultiPoint":
    case "LineString":
      return geometry.coordinates;
    case "MultiLineString":
    case "Polygon":
      return geometry.coordinates.flat();
    case "MultiPolygon":
      return geometry.coordinates.flat(2);
    default:
      return [];
  }
}
