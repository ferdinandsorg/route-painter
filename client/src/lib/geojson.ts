import type { FeatureCollection, LineString, Position } from "geojson";

import { decodePolyline, simplifyCoords } from "@/lib/polyline";
import type { Activity } from "@/types";

export type SegmentFeatureProperties = {
  count: number;
};

function roundCoord(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function segmentKey(a: [number, number], b: [number, number]): string {
  const pointA = `${roundCoord(a[0])},${roundCoord(a[1])}`;
  const pointB = `${roundCoord(b[0])},${roundCoord(b[1])}`;
  return pointA < pointB ? `${pointA}|${pointB}` : `${pointB}|${pointA}`;
}

type SegmentEntry = { count: number; a: [number, number]; b: [number, number] };

/**
 * Zählt Segmente Route für Route mit, damit die Häufigkeits-Ansicht schon
 * während der Animation wachsen kann (statt am Ende auf einmal).
 */
export function createFrequencyAccumulator() {
  const segments = new Map<string, SegmentEntry>();
  const added = new Set<number>();

  return {
    has(id: number) {
      return added.has(id);
    },
    add(activity: Activity) {
      if (added.has(activity.id) || !activity.polyline) return;
      added.add(activity.id);
      const coords = simplifyCoords(decodePolyline(activity.polyline));
      for (let index = 0; index < coords.length - 1; index++) {
        const a = coords[index];
        const b = coords[index + 1];
        const key = segmentKey(a, b);
        const existing = segments.get(key);
        if (existing) existing.count += 1;
        else segments.set(key, { count: 1, a, b });
      }
    },
    toGeoJSON(): FeatureCollection<LineString, SegmentFeatureProperties> {
      const features = Array.from(segments.values()).map(
        ({ count, a, b }) => ({
          type: "Feature" as const,
          properties: { count },
          geometry: {
            type: "LineString" as const,
            coordinates: [
              [a[1], a[0]],
              [b[1], b[0]],
            ] as Position[],
          },
        })
      );
      return { type: "FeatureCollection", features };
    },
  };
}

export type FrequencyAccumulator = ReturnType<typeof createFrequencyAccumulator>;

export function activitiesToFrequencySegmentGeoJSON(
  activities: Activity[]
): FeatureCollection<LineString, SegmentFeatureProperties> {
  const accumulator = createFrequencyAccumulator();
  for (const activity of activities) accumulator.add(activity);
  return accumulator.toGeoJSON();
}
