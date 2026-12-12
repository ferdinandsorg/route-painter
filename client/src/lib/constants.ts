export const ROUTE_COLOR = "#FC5201";
/** Hellere Farbe für die gerade "fahrende" Route und ihre Spitze. */
export const ROUTE_HEAD_COLOR = "#FFB27A";
/** Auf heller Karte verschwindet die helle Spitze: dort dunkle Glut. */
export const ROUTE_HEAD_COLOR_LIGHT = "#7A2400";
export const ROUTE_GLOW_DARK = "rgba(255, 178, 122, 0.55)";
export const ROUTE_GLOW_LIGHT = "rgba(252, 82, 1, 0.4)";
export const ROUTE_MIN_LINE_WIDTH = 2.5;
export const ROUTE_MAX_LINE_WIDTH = 12;
/** Gedimmte Routenfarbe, wenn eine einzelne Route ausgewählt ist. */
export const ROUTE_DIM_COLOR_DARK = "#6B2C10";
export const ROUTE_DIM_COLOR_LIGHT = "#F7C3A6";

/**
 * Linienbreite der fertigen Häufigkeits-Ansicht: oft gefahrene Abschnitte
 * werden breiter. Geteilt von der Karte und dem Teilen-Bild.
 */
export const ROUTE_FREQUENCY_WIDTH = [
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
  ["min", ROUTE_MAX_LINE_WIDTH, ["max", ROUTE_MIN_LINE_WIDTH, ["get", "count"]]],
] as unknown as import("maplibre-gl").DataDrivenPropertyValueSpecification<number>;

/** Beginn von "All time": Strava gibt es seit 2009, früher gibt es nichts. */
export const ALL_TIME_FROM = "2009-01-01";
