import type { Activity } from "@/types";

/**
 * Sportfilter als ein Text: "all" oder die gewählten `sport_type`s mit
 * Komma, z. B. "MountainBikeRide,Ride". So bleibt er ein einfacher Wert für
 * URL, Effekte und MapLibre.
 */
export const ALL_SPORTS = "all";

export function parseSports(filter: string): string[] {
  return filter
    .split(",")
    .map((sport) => sport.trim())
    .filter((sport) => sport && sport.toLowerCase() !== ALL_SPORTS);
}

export function joinSports(sports: string[]): string {
  const unique = [...new Set(sports.map((sport) => sport.trim()))].filter(
    Boolean
  );
  return unique.length ? unique.sort().join(",") : ALL_SPORTS;
}

export function matchesSport(
  activity: Pick<Activity, "sport_type">,
  filter: string
): boolean {
  const sports = parseSports(filter);
  if (!sports.length) return true;
  const type = activity.sport_type.trim().toLowerCase();
  return sports.some((sport) => sport.toLowerCase() === type);
}

/** Genau diese eine Sportart ist gewählt. */
export function isOnlySport(filter: string, sportType: string): boolean {
  const sports = parseSports(filter);
  return (
    sports.length === 1 &&
    sports[0].toLowerCase() === sportType.trim().toLowerCase()
  );
}

/** Die Sportart ist ausdrücklich gewählt (nicht nur über "alle"). */
export function hasSport(filter: string, sportType: string): boolean {
  const type = sportType.trim().toLowerCase();
  return parseSports(filter).some((sport) => sport.toLowerCase() === type);
}

/**
 * Sportart an- oder abwählen. Aus "alle" wird nur diese Sportart; wird die
 * letzte abgewählt, gilt wieder "alle".
 */
export function toggleSport(filter: string, sportType: string): string {
  const type = sportType.trim();
  const sports = parseSports(filter);
  if (hasSport(filter, type)) {
    return joinSports(
      sports.filter((sport) => sport.toLowerCase() !== type.toLowerCase())
    );
  }
  return joinSports([...sports, type]);
}

/** MapLibre-Filter für die gezeichneten Routen. */
export function sportFilterExpression(filter: string) {
  const sports = parseSports(filter);
  if (!sports.length) return ["literal", true];
  return [
    "in",
    ["downcase", ["get", "sport_type"]],
    ["literal", sports.map((sport) => sport.toLowerCase())],
  ];
}
