import type { Activity } from "@/types";

import routes from "./demoRoutes.json";

/*
 * Beispielrouten für die Ansicht ohne Login: keine echten Aktivitäten,
 * sondern die Linien des App-Icons (R- und P-Schleifen um einen Knoten),
 * auf Leipzig gelegt und über OpenStreetMap-Wege geroutet. Alle starten im
 * Zentrum, damit sie wie eine Spinne nach außen gezeichnet werden.
 */
type DemoRoute = { sport_type: string; distance: number; polyline: string };

export const DEMO_ACTIVITIES: Activity[] = (routes as DemoRoute[]).map(
  (route, index) => ({
    id: -(index + 1),
    name: "Beispielroute",
    sport_type: route.sport_type,
    start_date: new Date(2026, 0, index + 1).toISOString(),
    distance: route.distance,
    polyline: route.polyline,
  }),
);
