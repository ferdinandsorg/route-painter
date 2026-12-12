import { ALL_TIME_FROM } from "@/lib/constants";

/**
 * Texte für das Teilen-Bild: Titel, Datumszeile und kurzer Zeitraum.
 * Der Titel benennt den Zeitraum so, wie man ihn gewählt hat; die
 * Datumszeile darunter nennt die genauen Tage.
 */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTHS_SHORT = MONTHS.map((month) => month.slice(0, 3));

const parse = (value: string) => new Date(`${value}T00:00:00`);
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();
const lastOfMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth() + 1, 0);
const shifted = (base: Date, months: number, days = 0) => {
  const next = new Date(base);
  next.setMonth(next.getMonth() + months);
  next.setDate(next.getDate() + days);
  return next;
};
const day = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()]}`;
const shortYear = (date: Date) => `’${String(date.getFullYear() % 100).padStart(2, "0")}`;

/** Gleiche Schnellwahlen wie im Datumsfeld, damit der Titel sie erkennt. */
const RELATIVE: { label: string; from: (today: Date) => Date }[] = [
  { label: "My last 30 days", from: (t) => shifted(t, 0, -30) },
  { label: "My last 3 months", from: (t) => shifted(t, -3) },
  { label: "My last 6 months", from: (t) => shifted(t, -6) },
  { label: "My last 12 months", from: (t) => shifted(t, -12) },
];

export type ShareRange = {
  from: string;
  to: string;
  /** Erste Aktivität bei Strava; beginnt der Zeitraum dort, ist es "All time". */
  firstActivity?: string | null;
};

/** "All time" beginnt 2009; gezeigt wird ab der ersten Aktivität. */
function isAllTime({ from, to, firstActivity }: ShareRange, today: Date) {
  return from <= ALL_TIME_FROM && Boolean(firstActivity) && sameDay(parse(to), today);
}

function startOf({ from, firstActivity }: ShareRange) {
  return parse(from <= ALL_TIME_FROM && firstActivity ? firstActivity : from);
}

export function shareTitle(range: ShareRange, today = new Date()) {
  const start = startOf(range);
  const end = parse(range.to);
  const thisYear = today.getFullYear();
  const yearSuffix = (date: Date) =>
    date.getFullYear() === thisYear ? "" : ` ${date.getFullYear()}`;

  if (isAllTime(range, today)) return "All my routes";

  if (sameDay(start, end)) return `My routes on ${day(start)}${yearSuffix(start)}`;

  // Ganzes Jahr, oder das laufende Jahr bis heute.
  const startsYear = start.getMonth() === 0 && start.getDate() === 1;
  const endsYear =
    (end.getMonth() === 11 && end.getDate() === 31) ||
    (sameDay(end, today) && end.getFullYear() === thisYear);
  if (startsYear && endsYear && start.getFullYear() === end.getFullYear()) {
    return `My routes in ${start.getFullYear()}`;
  }

  // Ganzer Monat, oder der laufende Monat bis heute.
  const sameMonth =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth();
  const endsMonth = sameDay(end, lastOfMonth(end)) || sameDay(end, today);
  if (start.getDate() === 1 && sameMonth && endsMonth) {
    return `My routes in ${MONTHS[start.getMonth()]}${yearSuffix(start)}`;
  }

  if (sameDay(end, today)) {
    const preset = RELATIVE.find(({ from }) => sameDay(from(today), start));
    if (preset) return preset.label;
  }

  return "My routes";
}

/** "1 January to 30 November"; Jahre nur, wenn nicht das laufende. */
export function shareDateLine(range: ShareRange, today = new Date()) {
  const start = startOf(range);
  const end = parse(range.to);
  const thisYear = today.getFullYear();

  if (isAllTime(range, today)) {
    return `Since ${day(parse(range.firstActivity!))} ${parse(range.firstActivity!).getFullYear()}`;
  }
  if (sameDay(start, end)) {
    const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(start);
    const year = start.getFullYear() === thisYear ? "" : ` ${start.getFullYear()}`;
    return `${weekday}, ${day(start)}${year}`;
  }
  if (start.getFullYear() !== end.getFullYear()) {
    return `${day(start)} ${start.getFullYear()} to ${day(end)} ${end.getFullYear()}`;
  }
  const year = end.getFullYear() === thisYear ? "" : ` ${end.getFullYear()}`;
  return `${day(start)} to ${day(end)}${year}`;
}

/**
 * Kurzer Zeitraum für die Kennzahl im Sticker: Monate, bei kurzen
 * Zeiträumen Tage ("12 Nov – 12 Dec").
 */
export function shareShortRange(range: ShareRange, today = new Date()) {
  const start = startOf(range);
  const end = parse(range.to);
  const thisYear = today.getFullYear();
  const month = (date: Date) => MONTHS_SHORT[date.getMonth()];
  const days = (end.getTime() - start.getTime()) / 86_400_000;

  if (isAllTime(range, today)) {
    return `Since ${parse(range.firstActivity!).getFullYear()}`;
  }
  if (sameDay(start, end)) {
    return `${start.getDate()} ${month(start)} ${start.getFullYear()}`;
  }
  if (start.getFullYear() !== end.getFullYear()) {
    return days < 62
      ? `${start.getDate()} ${month(start)} – ${end.getDate()} ${month(end)}`
      : `${month(start)} ${shortYear(start)} – ${month(end)} ${shortYear(end)}`;
  }
  const year = end.getFullYear() === thisYear ? "" : ` ${end.getFullYear()}`;
  if (days < 62) {
    return start.getMonth() === end.getMonth()
      ? `${start.getDate()}–${end.getDate()} ${month(end)}${year}`
      : `${start.getDate()} ${month(start)} – ${end.getDate()} ${month(end)}${year}`;
  }
  return `${month(start)} – ${month(end)} ${end.getFullYear()}`;
}

const kmFormat = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const kmFormatFine = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const countFormat = new Intl.NumberFormat("en-GB");

/** "1,272 km", unter 100 km mit einer Nachkommastelle. */
export function formatKm(meters: number) {
  const km = meters / 1000;
  return `${km < 100 ? kmFormatFine.format(km) : kmFormat.format(km)} km`;
}

export function formatCount(value: number) {
  return countFormat.format(value);
}
