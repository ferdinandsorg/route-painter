import type { StyleSpecification } from "maplibre-gl";

import type { MapStyle } from "@/types";

import dawnStyle from "./styles/dawn.json";
import duskStyle from "./styles/dusk.json";

export const SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    esri: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution:
        "Tiles © Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, and the GIS User Community",
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: "esri",
      type: "raster",
      source: "esri",
    },
  ],
};

/**
 * Eigene Stile auf OpenFreeMap-Daten (kein Token), angelehnt an Mapbox
 * Standard „monochrome“: hell wie „dawn“, dunkel wie „dusk“. Gebaut mit
 * scripts/build-map-styles.mjs; die Beschriftung nutzt Overused Grotesk aus
 * public/fonts/glyphs.
 */
function withLocalGlyphs(style: unknown): StyleSpecification {
  const spec = style as StyleSpecification;
  return {
    ...spec,
    glyphs: `${window.location.origin}/fonts/glyphs/{fontstack}/{range}.pbf`,
  };
}

export const MAP_STYLES: Record<MapStyle, string | StyleSpecification> = {
  dark: withLocalGlyphs(duskStyle),
  positron: withLocalGlyphs(dawnStyle),
  satellite: SATELLITE_STYLE,
};

export function isDarkMapStyle(mapStyle: MapStyle): boolean {
  // Satellit bekommt die helle Oberfläche; nur die dunkle Karte ist dunkel.
  return mapStyle === "dark";
}
