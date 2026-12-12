import maplibregl from "maplibre-gl";

import { ROUTE_COLOR, ROUTE_FREQUENCY_WIDTH } from "@/lib/constants";
import { activitiesToFrequencySegmentGeoJSON } from "@/lib/geojson";
import { MAP_STYLES } from "@/lib/mapStyles";
import { decodePolyline } from "@/lib/polyline";
import { getRoutePath, unionBounds, type Bounds } from "@/lib/routePath";
import {
  formatCount,
  formatKm,
  shareDateLine,
  shareShortRange,
  shareTitle,
} from "@/lib/shareCopy";
import { formatSportLabel } from "@/lib/sportIcons";
import type { Activity, MapStyle } from "@/types";

/*
 * Zwei Teilen-Bilder im Story-Format (1080 × 1920), Maße aus Figma
 * ("Route Painter", Seite "Share-Bild"):
 *  - sticker: transparent, Kennzahlen oben, Routen, Fuß mit Website.
 *  - card:    echte Karte, darüber eine Card wie in der Oberfläche.
 * Die Canvas kann keine OpenType-Features schalten. Darum gibt es eine
 * Kopie der Schrift, in der sie fest eingebaut sind (scripts/
 * build-share-fonts.py): Tabellenziffern und die Stilsets ss02, ss03,
 * ss04 und ss09 – dieselben wie auf der Webseite.
 */

export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1920;
/** Steht unten auf beiden Bildern. */
export const SHARE_SITE = "routepainter.app";

export type ShareVariant = "sticker" | "card";

export type ShareInput = {
  activities: Activity[];
  from: string;
  to: string;
  mapStyle: MapStyle;
  /** Datum der ersten Strava-Aktivität, für "All time". */
  firstActivity?: string | null;
};

const FONT = "RP Share";
/** Das weiße Strava-Logo; für helle Flächen wird es einfarbig umgefärbt. */
const LOGO = "/strava/api_logo_pwrdBy_strava_horiz_white.svg";

let fontsReady: Promise<void> | null = null;

function loadShareFonts() {
  fontsReady ??= (async () => {
    const face = new FontFace(FONT, "url(/fonts/share/OverusedGrotesk-Share.woff2)", {
      weight: "200 900",
    });
    await face.load();
    document.fonts.add(face);
  })();
  return fontsReady;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string) {
  let pending = imageCache.get(src);
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Image missing: ${src}`));
      image.src = src;
    });
    imageCache.set(src, pending);
  }
  return pending;
}

/** Strava-Logo in einer Farbe (Weiß bleibt das Original). */
async function loadLogo(color: string) {
  if (color === "white") return loadImage(LOGO);
  const svg = await (await fetch(LOGO)).text();
  const tinted = svg.replaceAll('fill="white"', `fill="${color}"`);
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(tinted)}`);
}

type TextStyle = {
  family: string;
  size: number;
  weight: 400 | 600;
  color: string;
  /** Höhe der Textzeile wie in Figma (Zeilenhöhe "Auto"). */
  line: number;
};

/** Halbfett mit -1 % Laufweite, wie in Figma. */
function setFont(ctx: CanvasRenderingContext2D, style: TextStyle) {
  ctx.font = `${style.weight} ${style.size}px "${style.family}"`;
  ctx.fillStyle = style.color;
  ctx.textBaseline = "alphabetic";
  if ("letterSpacing" in ctx) {
    ctx.letterSpacing =
      style.weight === 600 ? `${-0.01 * style.size}px` : "0px";
  }
}

function textWidth(ctx: CanvasRenderingContext2D, text: string, style: TextStyle) {
  setFont(ctx, style);
  return ctx.measureText(text).width;
}

/** Zeichnet Text in eine Zeile der Höhe `style.line`, oben bei `top`. */
function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  top: number,
  style: TextStyle,
) {
  setFont(ctx, style);
  const metrics = ctx.measureText(text);
  const ascent = metrics.fontBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent;
  const baseline = top + (style.line - (ascent + descent)) / 2 + ascent;
  ctx.fillText(text, x, baseline);
}

type Stat = { label: string; value: string };

function shareStats(input: ShareInput) {
  const drawn = input.activities.filter((activity) => activity.polyline);
  const distance = drawn.reduce((sum, activity) => sum + activity.distance, 0);
  const sports = [...new Set(drawn.map((activity) => activity.sport_type))];
  return {
    drawn,
    count: { label: "Activities", value: formatCount(drawn.length) },
    distance: { label: "Distance", value: formatKm(distance) },
    // Nur eine Sportart: ihr Name statt einer 1.
    sports:
      sports.length === 1
        ? { label: "Sport", value: formatSportLabel(sports[0]) }
        : { label: "Sports", value: formatCount(sports.length) },
  };
}

/**
 * Misst eine Reihe Kennzahlen. Passt sie mit dem kleinsten Abstand nicht
 * in die Breite, werden die Werte kleiner gesetzt.
 */
function fitStats(
  ctx: CanvasRenderingContext2D,
  items: Stat[],
  available: number,
  label: TextStyle,
  value: TextStyle,
  minGap: number,
) {
  const fitted = { ...value };
  const measure = () =>
    items.map((item) =>
      Math.max(textWidth(ctx, item.label, label), textWidth(ctx, item.value, fitted)),
    );
  let widths = measure();
  const total = () => widths.reduce((sum, width) => sum + width, 0);
  while (total() + minGap * (items.length - 1) > available && fitted.size > 32) {
    fitted.size -= 2;
    widths = measure();
  }
  return { widths, value: fitted, free: available - total() };
}

function routeBounds(activities: Activity[]): Bounds | null {
  let bounds: Bounds | null = null;
  for (const activity of activities) {
    const path = getRoutePath(activity);
    if (path) bounds = unionBounds(bounds, path.bounds);
  }
  return bounds;
}

// ---------------------------------------------------------------- Sticker

const STICKER = {
  padX: 96,
  statsTop: 160,
  statGap: 72,
  routes: { top: 417, height: 1135 },
  footerTop: 1684,
  label: { family: FONT, size: 32, weight: 400, color: "rgba(255,255,255,0.72)", line: 43 },
  value: { family: FONT, size: 56, weight: 600, color: "#FFFFFF", line: 76 },
  site: { family: FONT, size: 36, weight: 600, color: "#FFFFFF", line: 49 },
} as const satisfies Record<string, unknown>;

/** Web-Mercator, damit die Routen aussehen wie auf der Karte. */
const mercatorY = (lat: number) =>
  Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

function drawRoutes(
  ctx: CanvasRenderingContext2D,
  activities: Activity[],
  box: { x: number; y: number; width: number; height: number },
) {
  const lines = activities.map((activity) =>
    decodePolyline(activity.polyline).map(
      ([lat, lng]) => [(lng * Math.PI) / 180, mercatorY(lat)] as const,
    ),
  );
  // Schleife statt Math.min(...): bei tausenden Routen sprengt das sonst
  // den Stack.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const line of lines) {
    for (const [x, y] of line) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX)) return;
  const scale = Math.min(
    box.width / Math.max(maxX - minX, 1e-9),
    box.height / Math.max(maxY - minY, 1e-9),
  );
  const offsetX = box.x + (box.width - (maxX - minX) * scale) / 2;
  const offsetY = box.y + (box.height - (maxY - minY) * scale) / 2;

  ctx.save();
  ctx.strokeStyle = ROUTE_COLOR;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const line of lines) {
    ctx.beginPath();
    line.forEach(([x, y], index) => {
      const px = offsetX + (x - minX) * scale;
      const py = offsetY + (maxY - y) * scale;
      if (index) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.stroke();
  }
  ctx.restore();
}

async function renderSticker(input: ShareInput) {
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext("2d")!;
  const stats = shareStats(input);
  const items: Stat[] = [
    stats.count,
    stats.distance,
    { label: "Period", value: shareShortRange(input) },
  ];

  // Kennzahlen nebeneinander; wird es zu breit, rücken sie zusammen und
  // werden zuletzt kleiner.
  const available = SHARE_WIDTH - 2 * STICKER.padX;
  const row = fitStats(ctx, items, available, STICKER.label, STICKER.value, 40);
  const gap = Math.min(STICKER.statGap, row.free / (items.length - 1));
  let x = STICKER.padX;
  items.forEach((item, index) => {
    drawText(ctx, item.label, x, STICKER.statsTop, STICKER.label);
    drawText(ctx, item.value, x, STICKER.statsTop + 49, row.value);
    x += row.widths[index] + gap;
  });

  drawRoutes(ctx, stats.drawn, {
    x: STICKER.padX,
    y: STICKER.routes.top,
    width: available,
    height: STICKER.routes.height,
  });

  drawText(ctx, SHARE_SITE, STICKER.padX, STICKER.footerTop, STICKER.site);
  const logo = await loadLogo("white");
  ctx.drawImage(logo, SHARE_WIDTH - STICKER.padX - 300, STICKER.footerTop + 9.5, 300, 30);
  return canvas;
}

// ---------------------------------------------------------------- Card

type CardTheme = {
  card: string;
  border: string;
  foreground: string;
  muted: string;
  shadow: string;
  /** Strava-Logo einfarbig in der Schriftfarbe. */
  logo: string;
  /** Verlauf hinter der Card, damit sie sich von der Karte löst. */
  fade: string;
  attribution: string;
};

const CARD_THEMES: Record<MapStyle, CardTheme> = {
  positron: {
    card: "#FDFCFB",
    border: "#E3E0DD",
    foreground: "#22201E",
    muted: "#625E5A",
    shadow: "rgba(0,0,0,0.12)",
    logo: "#22201E",
    fade: "237,237,240",
    attribution: "rgba(34,32,30,0.55)",
  },
  dark: {
    card: "#161311",
    border: "#36322F",
    foreground: "#EBE7E4",
    muted: "#A29D99",
    shadow: "rgba(0,0,0,0.4)",
    logo: "white",
    fade: "45,44,51",
    attribution: "rgba(235,231,228,0.55)",
  },
  satellite: {
    card: "#FDFCFB",
    border: "#E3E0DD",
    foreground: "#22201E",
    muted: "#625E5A",
    shadow: "rgba(0,0,0,0.25)",
    logo: "#22201E",
    fade: "0,0,0",
    attribution: "rgba(255,255,255,0.7)",
  },
};

const ATTRIBUTION: Record<MapStyle, string> = {
  positron: "© OpenStreetMap, OpenMapTiles, OpenFreeMap",
  dark: "© OpenStreetMap, OpenMapTiles, OpenFreeMap",
  satellite: "© Esri, Maxar, Earthstar Geographics",
};

const CARD = {
  x: 40,
  width: 1000,
  bottom: 1746,
  pad: 50,
  radius: 24,
  /** Bereich für die Routen über der Card (in Bildpixeln). */
  mapPadding: { top: 150, side: 80, bottomGap: 70 },
} as const;

/** Rendert die Karte unsichtbar neu, damit sie das ganze Bild füllt. */
async function renderMap(input: ShareInput, cardTop: number) {
  const ratio = 2;
  const container = document.createElement("div");
  container.style.cssText = `position:fixed;left:-10000px;top:0;width:${SHARE_WIDTH / ratio}px;height:${SHARE_HEIGHT / ratio}px;pointer-events:none;`;
  document.body.appendChild(container);

  const map = new maplibregl.Map({
    container,
    style: MAP_STYLES[input.mapStyle],
    pixelRatio: ratio,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    canvasContextAttributes: { preserveDrawingBuffer: true },
  });

  try {
    await map.once("load");
    map.addSource("share-routes", {
      type: "geojson",
      data: activitiesToFrequencySegmentGeoJSON(input.activities),
      tolerance: 0,
    });
    map.addLayer({
      id: "share-routes",
      type: "line",
      source: "share-routes",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": ROUTE_COLOR,
        "line-opacity": 1,
        "line-width": ROUTE_FREQUENCY_WIDTH,
      },
    });
    const bounds = routeBounds(input.activities);
    if (bounds) {
      const { top, side, bottomGap } = CARD.mapPadding;
      map.fitBounds(bounds, {
        padding: {
          top: top / ratio,
          left: side / ratio,
          right: side / ratio,
          bottom: (SHARE_HEIGHT - cardTop + bottomGap) / ratio,
        },
        maxZoom: 14,
        animate: false,
      });
    }
    await map.once("idle");
    const canvas = document.createElement("canvas");
    canvas.width = SHARE_WIDTH;
    canvas.height = SHARE_HEIGHT;
    canvas.getContext("2d")!.drawImage(map.getCanvas(), 0, 0, SHARE_WIDTH, SHARE_HEIGHT);
    return canvas;
  } finally {
    map.remove();
    container.remove();
  }
}

async function renderCard(input: ShareInput) {
  const theme = CARD_THEMES[input.mapStyle];
  const stats = shareStats(input);
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext("2d")!;

  const inner = CARD.width - 2 * CARD.pad;
  const title: TextStyle = { family: FONT, size: 52, weight: 600, color: theme.foreground, line: 70 };
  const dateLine: TextStyle = { family: FONT, size: 38, weight: 400, color: theme.muted, line: 51 };
  const label: TextStyle = { family: FONT, size: 32, weight: 400, color: theme.muted, line: 43 };
  const value: TextStyle = { family: FONT, size: 56, weight: 600, color: theme.foreground, line: 76 };
  const site: TextStyle = { family: FONT, size: 36, weight: 600, color: theme.foreground, line: 49 };

  const titleText = shareTitle(input);
  const dateText = shareDateLine(input);
  // Lange Titel schrumpfen, statt umzubrechen.
  for (const style of [title, dateLine]) {
    const text = style === title ? titleText : dateText;
    const width = textWidth(ctx, text, style);
    if (width > inner) style.size = Math.floor((style.size * inner) / width);
  }

  // Card-Inhalt: Titel 70 + Datum 51, je 40 Abstand, Kennzahlen 125,
  // Trenner 2, Fuß 49, Innenabstand oben und unten.
  const height = CARD.pad * 2 + 70 + 51 + 40 + 125 + 40 + 2 + 40 + 49;
  const top = CARD.bottom - height;

  const [mapCanvas, logo] = await Promise.all([
    renderMap(input, top),
    loadLogo(theme.logo),
  ]);
  ctx.drawImage(mapCanvas, 0, 0);

  // Verlauf unter der Card (Figma: ab y 938, 0 → 50 %).
  const fade = ctx.createLinearGradient(0, 938, 0, SHARE_HEIGHT);
  fade.addColorStop(0, `rgba(${theme.fade},0)`);
  fade.addColorStop(1, `rgba(${theme.fade},0.5)`);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 938, SHARE_WIDTH, SHARE_HEIGHT - 938);

  ctx.save();
  ctx.shadowColor = theme.shadow;
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = theme.card;
  ctx.beginPath();
  ctx.roundRect(CARD.x, top, CARD.width, height, CARD.radius);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(CARD.x + 1, top + 1, CARD.width - 2, height - 2, CARD.radius - 1);
  ctx.stroke();

  const left = CARD.x + CARD.pad;
  let y = top + CARD.pad;
  drawText(ctx, titleText, left, y, title);
  y += 70;
  drawText(ctx, dateText, left, y, dateLine);
  y += 51 + 40;

  // Drei Kennzahlen, verteilt wie "space between" in Figma.
  const items: Stat[] = [stats.count, stats.distance, stats.sports];
  const row = fitStats(ctx, items, inner, label, value, 48);
  const gap = row.free / (items.length - 1);
  let x = left;
  items.forEach((item, index) => {
    drawText(ctx, item.label, x, y, label);
    drawText(ctx, item.value, x, y + 49, row.value);
    x += row.widths[index] + gap;
  });
  y += 125 + 40;

  ctx.fillStyle = theme.border;
  ctx.fillRect(left, y, inner, 2);
  y += 2 + 40;

  drawText(ctx, SHARE_SITE, left, y, site);
  ctx.drawImage(logo, left + inner - 280, y + 10.5, 280, 28);

  // Quellenangabe der Karte, klein unter der Card.
  const attribution: TextStyle = {
    family: FONT,
    size: 22,
    weight: 400,
    color: theme.attribution,
    line: 30,
  };
  setFont(ctx, attribution);
  const attributionText = ATTRIBUTION[input.mapStyle];
  const attributionWidth = ctx.measureText(attributionText).width;
  drawText(
    ctx,
    attributionText,
    (SHARE_WIDTH - attributionWidth) / 2,
    CARD.bottom + 60,
    attribution,
  );
  return canvas;
}

export async function renderShareImage(
  variant: ShareVariant,
  input: ShareInput,
): Promise<Blob> {
  await loadShareFonts();
  const canvas =
    variant === "sticker" ? await renderSticker(input) : await renderCard(input);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))),
      "image/png",
    ),
  );
}

export function shareFileName(variant: ShareVariant, input: ShareInput) {
  const style = { positron: "light", dark: "dark", satellite: "satellite" }[input.mapStyle];
  const suffix = variant === "sticker" ? "sticker" : `map-${style}`;
  return `route-painter-${input.from}-to-${input.to}-${suffix}.png`;
}

