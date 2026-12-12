import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Icon } from "@/components/ui/icon";
import { ALL_SPORTS, joinSports, parseSports } from "@/lib/sportFilter";
import { formatSportLabel, SportIcon } from "@/lib/sportIcons";
import { cn } from "@/lib/utils";

type SportPickerProps = {
  value: string;
  options: string[];
  counts: Record<string, number>;
  loading: boolean;
  onChange: (value: string) => void;
  className?: string;
};

/** Routenzahl am Zeilenende; beim Laden leer, bis alles da ist. */
function Count({ value, hidden }: { value: number; hidden: boolean }) {
  if (hidden) return null;
  return (
    <span className="text-muted-foreground ml-auto pl-3 tabular-nums">
      <span className="sr-only">, routes: </span>
      {value}
    </span>
  );
}

const rowClass =
  "hover:bg-accent has-[:focus-visible]:bg-accent flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm select-none";

/**
 * Sportarten als Liste mit Kästchen: mehrere lassen sich zusammen zeigen.
 * "All" hebt die Auswahl auf; wer alle einzeln anhakt, landet auch dort.
 */
export function SportPicker({
  value,
  options: available,
  counts,
  loading,
  onChange,
  className,
}: SportPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(0);

  const selected = parseSports(value);
  // Beim Laden ist die Liste leer: Gewähltes bleibt trotzdem stehen.
  const options = [...new Set([...available, ...selected])].sort((a, b) =>
    formatSportLabel(a).localeCompare(formatSportLabel(b))
  );
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const shown = selected.length
    ? selected.reduce((sum, sport) => sum + (counts[sport] ?? 0), 0)
    : total;

  // Wie das Datums-Popover hängt die Liste an der Leiste (gleiche Höhe),
  // links bündig mit dem Feld, ohne über den Rand der Leiste zu ragen.
  useLayoutEffect(() => {
    if (!open) return;
    const bar = rootRef.current?.closest<HTMLElement>("[data-slot=card]");
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!bar || !trigger || !popover) return;
    const barRect = bar.getBoundingClientRect();
    const offset = trigger.getBoundingClientRect().left - barRect.left;
    const max = Math.max(0, barRect.width - popover.offsetWidth);
    setLeft(Math.min(Math.max(0, offset), max));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Fokus in die Liste: auf die erste gewählte Zeile, sonst auf "All".
    const boxes = listRef.current?.querySelectorAll<HTMLButtonElement>(
      "[data-slot=checkbox]"
    );
    const checked = [...(boxes ?? [])].find(
      (box) => box.dataset.state === "checked"
    );
    (checked ?? boxes?.[0])?.focus();

    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle(sport: string, checked: boolean) {
    const next = checked
      ? [...selected, sport]
      : selected.filter((item) => item !== sport);
    // Alles einzeln angehakt ist dasselbe wie "All".
    const everything =
      available.length > 1 && available.every((item) => next.includes(item));
    onChange(everything ? ALL_SPORTS : joinSports(next));
  }

  const label =
    selected.length === 0
      ? "All"
      : selected.length === 1
        ? formatSportLabel(selected[0])
        : `${selected.length} activities`;

  return (
    // Bewusst nicht "relative": die Liste richtet sich an der Leiste aus.
    <div ref={rootRef} className={cn("min-w-0", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="sport-picker"
        aria-label={`Sport: ${label}`}
        onClick={() => setOpen((value) => !value)}
        className="border-input bg-input text-foreground hover:bg-accent focus-visible:ring-ring/50 focus-visible:border-ring active:bg-accent flex h-10 w-full min-w-0 items-center gap-2 rounded-md border px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2"
      >
        <SportIcon
          sportType={selected.length === 1 ? selected[0] : ALL_SPORTS}
          className="text-muted-foreground"
        />
        <span className="min-w-0 truncate">{label}</span>
        {loading ? null : (
          <span className="text-muted-foreground tabular-nums">{shown}</span>
        )}
        <Icon
          name="arrow-down"
          className={cn(
            "text-muted-foreground ml-auto transition-transform motion-reduce:transition-none",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <div
          ref={popoverRef}
          id="sport-picker"
          role="dialog"
          style={{ left }}
          aria-label="Choose sports"
          className="bg-popover text-popover-foreground border-border absolute bottom-full z-10 mb-1.5 w-[min(18rem,calc(100vw-1.5rem))] rounded-xl border p-1.5 shadow-[0_2px_8px_var(--map-ctrl-shadow)]"
        >
          <div
            ref={listRef}
            role="group"
            aria-label="Sports"
            className="max-h-[min(24rem,calc(100dvh-10rem))] overflow-y-auto"
          >
            <label className={rowClass}>
              <Checkbox
                checked={selected.length === 0}
                onCheckedChange={() => onChange(ALL_SPORTS)}
              />
              <SportIcon
                sportType={ALL_SPORTS}
                className="text-muted-foreground"
              />
              All activities
              <Count value={total} hidden={loading} />
            </label>

            <div className="bg-border mx-2 my-1 h-px" aria-hidden="true" />

            {options.map((sport) => (
              <label key={sport} className={rowClass}>
                <Checkbox
                  checked={selected.includes(sport)}
                  onCheckedChange={(checked) => toggle(sport, checked === true)}
                />
                <SportIcon
                  sportType={sport}
                  className="text-muted-foreground"
                />
                <span className="min-w-0 truncate">
                  {formatSportLabel(sport)}
                </span>
                <Count value={counts[sport] ?? 0} hidden={loading} />
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
