import { useEffect, useRef, useState } from "react";
import { DayPicker, type ChevronProps } from "react-day-picker";
import { enGB } from "react-day-picker/locale";
import "react-day-picker/style.css";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { toInputDate } from "@/lib/api";
import { ALL_TIME_FROM } from "@/lib/constants";
import { formatDay, formatRange } from "@/lib/format";
import { cn } from "@/lib/utils";

type DateRangeFieldProps = {
  from: string;
  to: string;
  /** Zeitraum setzen und gleich die Routen dafür laden. */
  onLoadRange: (range: { from: string; to: string }) => void;
  /** Tag der ersten Aktivität, sobald "All time" geladen ist. */
  firstActivity?: string | null;
  className?: string;
};

type Preset = { label: string; from: () => Date };

/** Entwurf im Popover; erst "Übernehmen" schreibt ihn zurück. */
type Draft = { from: string; to: string | null };

const PRESETS: Preset[] = [
  { label: "30 days", from: () => shift({ days: -30 }) },
  { label: "3 months", from: () => shift({ months: -3 }) },
  { label: "6 months", from: () => shift({ months: -6 }) },
  { label: "12 months", from: () => shift({ months: -12 }) },
  { label: "This year", from: () => new Date(new Date().getFullYear(), 0, 1) },
  { label: "All time", from: () => parseDate(ALL_TIME_FROM)! },
];

/** Strava gibt es seit 2009; früher muss der Kalender nicht zurück. */
const START_MONTH = new Date(`${ALL_TIME_FROM}T00:00:00`);

function shift({ days = 0, months = 0 }: { days?: number; months?: number }) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  date.setDate(date.getDate() + days);
  return date;
}

function parseDate(value: string | null): Date | undefined {
  return value ? new Date(`${value}T00:00:00`) : undefined;
}

/** ISO-Strings (YYYY-MM-DD) lassen sich direkt vergleichen. */
function ordered(a: string, b: string): [string, string] {
  return a <= b ? [a, b] : [b, a];
}

/** Tag unter einem Punkt im Kalender; gesperrte Tage zählen nicht. */
function dayAt(x: number, y: number): string | null {
  const cell = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>(".route-calendar [data-day]");
  if (!cell || cell.dataset.disabled !== undefined) return null;
  return cell.dataset.day ?? null;
}

const CHEVRON_ROTATION = {
  up: "rotate-180",
  down: "",
  left: "rotate-90",
  right: "-rotate-90",
} as const;

/** Kalenderpfeile im selben Material-Stil wie der Rest der Oberfläche. */
function CalendarChevron({ orientation = "down", className }: ChevronProps) {
  return (
    <Icon
      name="arrow-down"
      className={cn(CHEVRON_ROTATION[orientation], className)}
    />
  );
}

/**
 * Zeitraum als ein Auslöser mit Popover: Schnellwahl, darunter ein
 * Bereichskalender. Tippen (Start, dann Ende) oder über die Tage wischen
 * setzt einen Entwurf; "Show routes" oder ein erneuter Klick auf das Feld
 * lädt ihn, Escape und ein Klick daneben verwerfen ihn. Die Schnellwahl
 * lädt sofort.
 */
export function DateRangeField({
  from,
  to,
  onLoadRange,
  firstActivity,
  className,
}: DateRangeFieldProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({ from, to });
  const rootRef = useRef<HTMLDivElement>(null);
  // Laufende Geste: Starttag, ob gewischt wurde, und ob vorher ein Start
  // ohne Ende offen war (dann vervollständigt ein Tippen den Bereich).
  const gestureRef = useRef<{
    start: string;
    moved: boolean;
    pendingFrom: string | null;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = () => setOpen(false);
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) dismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openPopover = () => {
    setDraft({ from, to });
    setOpen(true);
  };

  const load = (range: { from: string; to: string }) => {
    onLoadRange(range);
    setOpen(false);
  };

  // Erneuter Klick auf das Feld lädt nur, wenn sich etwas geändert hat;
  // sonst schließt er bloß.
  const closeOrLoad = () => {
    if (draft.to && (draft.from !== from || draft.to !== to)) {
      load({ from: draft.from, to: draft.to });
    } else {
      setOpen(false);
    }
  };

  // Tippen: ohne offenen Start beginnt ein neuer Bereich, sonst endet er.
  const tapDay = (day: string, pendingFrom: string | null) => {
    if (pendingFrom) {
      const [start, end] = ordered(pendingFrom, day);
      setDraft({ from: start, to: end });
    } else {
      setDraft({ from: day, to: null });
    }
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const day = dayAt(event.clientX, event.clientY);
    if (!day) return;
    event.preventDefault();
    gestureRef.current = {
      start: day,
      moved: false,
      pendingFrom: draft.to ? null : draft.from,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture) return;
    const day = dayAt(event.clientX, event.clientY);
    if (!day || (day === gesture.start && !gesture.moved)) return;
    gesture.moved = true;
    const [start, end] = ordered(gesture.start, day);
    setDraft({ from: start, to: end });
  };

  const onPointerUp = () => {
    const gesture = gestureRef.current;
    gestureRef.current = null;
    if (gesture && !gesture.moved) tapDay(gesture.start, gesture.pendingFrom);
  };

  // Tastatur (Enter/Leertaste auf einem Tag) kommt ohne Zeiger an.
  const onDayClick = (day: Date, _: unknown, event: React.MouseEvent) => {
    if (event.detail !== 0) return;
    tapDay(toInputDate(day), draft.to ? null : draft.from);
  };

  const today = new Date();
  const todayValue = toInputDate(today);
  const complete = draft.to !== null;

  return (
    // Bewusst nicht "relative": das Popover richtet sich an der Leiste aus.
    <div ref={rootRef} className={cn("min-w-0", className)}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="date-range-popover"
        aria-label={`Period: ${formatRange(from, to)}`}
        onClick={() => (open ? closeOrLoad() : openPopover())}
        className="border-input bg-input text-foreground hover:bg-accent focus-visible:ring-ring/50 focus-visible:border-ring active:bg-accent flex h-10 w-full min-w-0 items-center gap-2 rounded-md border px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2"
      >
        <Icon name="calendar" className="text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-left tabular-nums">
          {formatRange(from, to)}
        </span>
        <Icon
          name="arrow-down"
          className={cn(
            "opacity-60 transition-transform motion-reduce:transition-none",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <div
          id="date-range-popover"
          role="dialog"
          aria-label="Pick a period"
          className="bg-popover text-popover-foreground border-border absolute bottom-full left-0 mb-1.5 w-[min(22rem,calc(100vw-1.5rem))] rounded-xl border p-3 shadow-[0_2px_8px_var(--map-ctrl-shadow)]"
        >
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => {
              const presetFrom = toInputDate(preset.from());
              const active =
                draft.from === presetFrom && draft.to === todayValue;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => load({ from: presetFrom, to: todayValue })}
                  className={cn(
                    "focus-visible:ring-ring/50 h-8 rounded-full border px-3 text-sm transition-colors outline-none focus-visible:ring-2",
                    active
                      ? "bg-foreground text-background border-foreground"
                      : "border-border hover:bg-accent active:bg-accent"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div
            className="border-border mt-3 border-t pt-1"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (gestureRef.current = null)}
          >
            <DayPicker
              mode="range"
              locale={enGB}
              weekStartsOn={1}
              captionLayout="dropdown"
              startMonth={START_MONTH}
              endMonth={today}
              defaultMonth={parseDate(draft.to ?? draft.from) ?? today}
              disabled={{ after: today }}
              selected={{
                from: parseDate(draft.from),
                to: parseDate(draft.to ?? draft.from),
              }}
              // Auswahl liegt komplett hier; DayPicker zeigt sie nur an.
              onSelect={() => {}}
              onDayClick={onDayClick}
              components={{ Chevron: CalendarChevron }}
              className="route-calendar"
            />
          </div>

          <div className="border-border mt-2 flex items-center gap-3 border-t pt-3">
            <p
              className="text-muted-foreground min-w-0 flex-1 truncate text-sm tabular-nums"
              aria-live="polite"
            >
              {!complete
                ? "Pick an end date"
                : draft.from <= ALL_TIME_FROM && firstActivity
                  ? `Since ${formatDay(firstActivity)}`
                  : formatRange(draft.from, draft.to ?? "")}
            </p>
            {/* Auch ohne Änderung aktiv: lädt den Zeitraum dann neu. */}
            <Button
              size="sm"
              className="bg-foreground text-background hover:bg-foreground/85 active:bg-foreground/75"
              disabled={!draft.to}
              onClick={() => draft.to && load({ from: draft.from, to: draft.to })}
            >
              Show routes
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
