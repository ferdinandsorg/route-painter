import type { Activity, MeResponse } from "@/types";

export function toInputDate(date: Date): string {
  return date.toISOString().slice(0, 10);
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
  if (!res.ok) throw new Error("Session konnte nicht geladen werden.");
  return res.json();
}

export async function fetchActivities(
  from: string,
  to: string
): Promise<Activity[]> {
  const params = new URLSearchParams({
    after: String(toEpochSecondsLocalStart(from)),
    before: String(toEpochSecondsLocalEnd(to)),
  });

  const res = await fetch(`/api/activities?${params}`, {
    credentials: "include",
  });

  if (res.status === 401) {
    throw new Error("not_authenticated");
  }

  if (!res.ok) {
    throw new Error("Fehler beim Laden der Routen.");
  }

  const data = await res.json();
  return data.activities ?? [];
}

export async function logout(): Promise<void> {
  await fetch("/api/logout", {
    method: "POST",
    credentials: "include",
  });
}
