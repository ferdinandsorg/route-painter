const dayMonth = new Intl.DateTimeFormat("de-DE", {
  day: "numeric",
  month: "short",
});
const dayMonthYear = new Intl.DateTimeFormat("de-DE", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "1. Sept. – 4. Dez. 2026", über Jahresgrenzen mit beiden Jahren. */
export function formatRange(from: string, to: string): string {
  if (!from || !to) return "Zeitraum wählen";
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const startText =
    start.getFullYear() === end.getFullYear()
      ? dayMonth.format(start)
      : dayMonthYear.format(start);
  return `${startText} – ${dayMonthYear.format(end)}`;
}
