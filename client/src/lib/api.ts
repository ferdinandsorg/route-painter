import type { Activity, MeResponse } from "@/types";

export function toInputDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function defaultDateRange(): { from: string; to: string } {
  const today = new Date();
  const oneMonthAgo = new Date(today);
  oneMonthAgo.setMonth(today.getMonth() - 1);
  return { from: toInputDate(oneMonthAgo), to: toInputDate(today) };
}

export function toEpochSecondsLocalStart(dateStr: string): number {
  return Math.floor(new Date(`${dateStr}T00:00:00`).getTime() / 1000);
}

export function toEpochSecondsLocalEnd(dateStr: string): number {
  return Math.floor(new Date(`${dateStr}T23:59:59`).getTime() / 1000);
}

export async function fetchMe(): Promise<MeResponse> {
  const res = await fetch("/api/me", { credentials: "include" });
  if (!res.ok) throw new Error("Could not load the session.");
  return res.json();
}

export type ActivityPage = {
  activities: Activity[];
  /** Fortschritt 0..1 über den angefragten Zeitraum (nach Datum). */
  progress: number;
  done: boolean;
};

const PER_PAGE = 100;

/**
 * Lädt Aktivitäten seitenweise, chronologisch (alt → neu). Jede Seite wird
 * sofort ausgegeben, damit die Karte schon zeichnen kann, während der Rest
 * noch lädt.
 */
export async function* fetchActivityPages(
  from: string,
  to: string,
  signal?: AbortSignal
): AsyncGenerator<ActivityPage> {
  const after = toEpochSecondsLocalStart(from);
  const before = toEpochSecondsLocalEnd(to);
  const span = Math.max(1, before - after);

  // Bis zu 10.000 Aktivitäten, genug auch für "All time".
  for (let page = 1; page <= 100; page++) {
    const params = new URLSearchParams({
      after: String(after),
      before: String(before),
      page: String(page),
      per_page: String(PER_PAGE),
    });

    const res = await fetch(`/api/activities?${params}`, {
      credentials: "include",
      signal,
    });

    if (res.status === 401) throw new Error("not_authenticated");
    if (res.status === 429) throw new Error("rate_limited");
    if (!res.ok) throw new Error("Could not load the routes.");

    const data: {
      activities?: Activity[];
      hasMore?: boolean;
      lastStartDate?: string | null;
    } = await res.json();

    const activities = (data.activities ?? []).sort(
      (a, b) => Date.parse(a.start_date) - Date.parse(b.start_date)
    );
    const done = !data.hasMore;
    const reached = data.lastStartDate
      ? Date.parse(data.lastStartDate) / 1000
      : before;

    yield {
      activities,
      progress: done ? 1 : Math.min(0.99, Math.max(0, (reached - after) / span)),
      done,
    };

    if (done) return;
  }
}

export async function logout(): Promise<void> {
  await fetch("/api/logout", {
    method: "POST",
    credentials: "include",
  });
}
