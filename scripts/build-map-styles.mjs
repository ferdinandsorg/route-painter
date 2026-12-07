// Baut die beiden Kartenstile (hell „Dawn“, dunkel „Dusk“, beide einfarbig,
// angelehnt an Mapbox Standard mit theme: monochrome) aus dem Positron-Stil
// von OpenFreeMap. Kein Token nötig. Ausführen: node scripts/build-map-styles.mjs
import fs from "node:fs";

const BASE = "https://tiles.openfreemap.org/styles/positron";
const OUT = new URL("../client/src/lib/styles/", import.meta.url);

// Einfarbig wie Mapbox Standard mit theme: monochrome: nur Grautöne, Flächen,
// Wasser und Straßen trennen sich über die Helligkeit. Das Licht färbt sie
// kaum merklich: „dawn“ ein kühles Hellgrau mit einem Hauch Lila, „dusk“ ein
// dunkles Schiefergrau mit einem Hauch Violett.
const PALETTES = {
  dawn: {
    bg: "#EEEDEF", residential: "#EBEAEC", park: "#E3E2E5", wood: "#DFDEE2",
    water: "#CAC9D0", waterway: "#C3C2CA", building: "#E4E3E6", buildingLine: "#D8D7DB",
    path: "#F7F7F8", minor: "#FFFFFF", majorInner: "#FFFFFF", majorCasing: "#DBDADE",
    motorwayInner: "#FFFFFF", motorwayCasing: "#D1D0D5", subtle: "#DDDCE0", rail: "#D5D4D9",
    boundary: "#B4B3BA", city: "#38373D", town: "#55545B", other: "#717077",
    road: "#85848B", waterLabel: "#8A8991", halo: "#EEEDEF",
  },
  dusk: {
    bg: "#2D2C33", residential: "#302F36", park: "#2A2930", wood: "#28272E",
    water: "#1C1B21", waterway: "#222127", building: "#35343C", buildingLine: "#3B3A42",
    path: "#38373F", minor: "#3E3D45", majorInner: "#4B4A53", majorCasing: "#2D2C33",
    motorwayInner: "#5A5962", motorwayCasing: "#2D2C33", subtle: "#3C3B43", rail: "#44434B",
    boundary: "#5D5C65", city: "#DCDBE2", town: "#B0AFB8", other: "#918F99",
    road: "#918F99", waterLabel: "#7E7D87", halo: "#2D2C33",
  },
};

// Deutsche Namen zuerst; die Schrift hat nur lateinische Zeichen.
const NAME = [
  "coalesce",
  ["get", "name:de"],
  ["get", "name:latin"],
  ["get", "name"],
];
const FONT = (layout) => {
  const font = layout["text-font"]?.[0] ?? "";
  return [
    /Bold/.test(font) ? "Overused Grotesk Medium" : "Overused Grotesk Regular",
  ];
};

// Wie in der Oberfläche: Satzschreibung, kaum Sperrung, nichts unter 11 px.
// Positron sperrt Gewässer für eine Kursive, die Overused Grotesk nicht hat.
const LABEL_TYPE = {
  label_other: {
    "text-transform": "none",
    "text-letter-spacing": 0.01,
    "text-size": ["interpolate", ["linear"], ["zoom"], 8, 11, 12, 12],
  },
  label_state: { "text-letter-spacing": 0.05 },
  label_village: {
    "text-size": [
      "interpolate",
      ["exponential", 1.2],
      ["zoom"],
      7,
      11,
      11,
      12.5,
    ],
  },
  waterway_line_label: { "text-letter-spacing": 0.01 },
  water_name_point_label: {
    "text-letter-spacing": 0.01,
    "text-size": ["interpolate", ["linear"], ["zoom"], 0, 11, 8, 14],
  },
  water_name_line_label: { "text-letter-spacing": 0.01 },
};

function paintFor(id, p) {
  const fill = (c) => ({ "fill-color": c });
  if (id === "background") return { "background-color": p.bg };
  if (id === "park") return fill(p.park);
  if (id === "water" || id === "road_area_pier")
    return fill(id === "water" ? p.water : p.bg);
  if (id === "landuse_residential") return fill(p.residential);
  if (id === "landcover_wood") return fill(p.wood);
  if (id.startsWith("landcover_")) return fill(p.residential);
  if (id === "building")
    return { "fill-color": p.building, "fill-outline-color": p.buildingLine };
  if (id === "aeroway-area") return fill(p.residential);
  if (id === "waterway") return { "line-color": p.waterway };
  if (id === "road_pier") return { "line-color": p.bg };
  if (id === "highway_path") return { "line-color": p.path };
  if (id === "highway_minor" || id.startsWith("aeroway-"))
    return { "line-color": p.minor };
  if (id.endsWith("_subtle")) return { "line-color": p.subtle };
  if (id.includes("motorway") && id.endsWith("casing"))
    return { "line-color": p.motorwayCasing };
  if (id.includes("motorway") && id.endsWith("inner"))
    return { "line-color": p.motorwayInner };
  if (id === "highway_major_casing") return { "line-color": p.majorCasing };
  if (id === "highway_major_inner") return { "line-color": p.majorInner };
  if (id.startsWith("railway"))
    return { "line-color": id.endsWith("dashline") ? p.bg : p.rail };
  if (id.startsWith("boundary")) return { "line-color": p.boundary };
  const text = (c) => ({
    "text-color": c,
    "text-halo-color": p.halo,
    "text-halo-width": 1.2,
    "text-halo-blur": 0.5,
  });
  if (id.startsWith("water")) return text(p.waterLabel);
  if (id.startsWith("highway-name") || id === "airport") return text(p.road);
  if (
    id === "label_city" ||
    id === "label_city_capital" ||
    id.startsWith("label_country")
  )
    return text(p.city);
  if (id === "label_town" || id === "label_village" || id === "label_state")
    return text(p.town);
  if (id === "label_other") return text(p.other);
  return {};
}

const base = await (await fetch(BASE)).json();
for (const [name, p] of Object.entries(PALETTES)) {
  const style = structuredClone(base);
  style.name = `Route Painter ${name}`;
  delete style.sources.ne2_shaded;
  style.glyphs = "/fonts/glyphs/{fontstack}/{range}.pbf"; // wird zur Laufzeit absolut gemacht
  // Schilder mit Straßennummern passen nicht zum einfarbigen Bild.
  style.layers = style.layers.filter(
    (l) => !/shield/.test(l.id) && l.source !== "ne2_shaded",
  );
  for (const layer of style.layers) {
    layer.paint = { ...layer.paint, ...paintFor(layer.id, p) };
    if (layer.layout?.["text-font"]) {
      layer.layout["text-font"] = FONT(layer.layout);
      layer.layout["text-field"] = NAME;
      Object.assign(layer.layout, LABEL_TYPE[layer.id] ?? {});
    }
  }
  fs.writeFileSync(new URL(`${name}.json`, OUT), JSON.stringify(style));
  console.log(name, style.layers.length, "layers");
}
