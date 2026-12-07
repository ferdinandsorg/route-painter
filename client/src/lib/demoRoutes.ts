import type { Activity } from "@/types";

import routes from "./demoRoutes.json";

/*
 * Beispielrouten für die Ansicht ohne Login: echte Touren rund um Leipzig,
 * ausgewählt nach Richtung, damit sie wie eine Spinne vom Zentrum
 * ausstrahlen. Start und Ende jeder Route sind abgeschnitten, damit sich
 * daraus kein Wohnort ablesen lässt. Name, Datum und ID sind entfernt.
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
  })
);
