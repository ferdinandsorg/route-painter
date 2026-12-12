import { ALL_TIME_FROM } from "@/lib/constants";

const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const dayMonthYear = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "3 May 2014" */
export function formatDay(date: string): string {
  return dayMonthYear.format(new Date(`${date}T00:00:00`));
}

/**
 * "1 Sept – 4 Dec 2026", über Jahresgrenzen mit beiden Jahren. Bei "All
 * time" mit bekannter erster Aktivität: "Since 14 Dec 2019".
 */
export function formatRange(
  from: string,
  to: string,
  firstActivity?: string | null,
): string {
  if (!from || !to) return "Pick a period";
  if (from <= ALL_TIME_FROM) {
    const end = new Date(`${to}T00:00:00`);
    const today = new Date();
    const isToday = end.toDateString() === today.toDateString();
    if (!isToday) return `Until ${dayMonthYear.format(end)}`;
    return firstActivity ? `Since ${formatDay(firstActivity)}` : "All time";
  }
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const startText =
    start.getFullYear() === end.getFullYear()
      ? dayMonth.format(start)
      : dayMonthYear.format(start);
  return `${startText} – ${dayMonthYear.format(end)}`;
}
