import { useEffect, useRef, useState } from "react";

import { DateRangeField } from "@/components/DateRangeField";
import { SportPicker } from "@/components/SportPicker";
import { ConnectWithStrava, PoweredByStrava } from "@/components/StravaBrand";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRange } from "@/lib/format";
import { ALL_SPORTS, parseSports } from "@/lib/sportFilter";
import { SportIcon } from "@/lib/sportIcons";
import { cn } from "@/lib/utils";
import type { MapStyle } from "@/types";
import { Icon } from "@/components/ui/icon";

type ControlCardProps = {
  authenticated: boolean;
  athleteName: string | null;
  athleteAvatar: string | null;
  from: string;
  to: string;
  sport: string;
  sportOptions: string[];
  sportCounts: Record<string, number>;
  loading: boolean;
  mapStyle: MapStyle;
  onSportChange: (value: string) => void;
  onMapStyleChange: (value: MapStyle) => void;
  onLoadRange: (range: { from: string; to: string }) => void;
  /** Erste geladene Aktivität; nur bei "All time" gesetzt. */
  firstActivity?: string | null;
  onLogout: () => void;
  onSaveImage: () => void;
};

const MAP_STYLE_LABELS: Record<MapStyle, string> = {
  dark: "Dark Map",
  positron: "Light Map",
  satellite: "Satellite",
};

function initials(name: string | null): string {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Konto-Menü: wer eingeloggt ist und Logout; schließt bei Escape und Klick daneben. */
/** Strava-Profilbild, sonst (oder wenn es nicht lädt) die Initialen. */
function Avatar({ name, src }: { name: string | null; src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="bg-secondary size-8 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="bg-secondary text-secondary-foreground grid size-8 place-items-center rounded-full text-xs font-semibold">
      {initials(name)}
    </span>
  );
}

const legalPillClass =
  "bg-card/80 text-foreground hover:bg-card focus-visible:ring-ring/50 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2";

const legalLinkClass =
  "text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 shrink-0 rounded-sm px-1 text-xs transition-colors outline-none focus-visible:ring-2";

function AccountMenu({
  athleteName,
  athleteAvatar,
  onLogout,
}: {
  athleteName: string | null;
  athleteAvatar: string | null;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Bewusst nicht "relative": das Menü richtet sich an der Leiste aus,
  // wie Datum und Sportart.
  return (
    <div ref={rootRef}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Account: ${athleteName || "Athlete"}`}
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar name={athleteName} src={athleteAvatar} />
      </Button>

      {open ? (
        <div
          id="account-menu"
          className="bg-popover text-popover-foreground border-border absolute right-0 bottom-full mb-1.5 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border p-3 shadow-[0_2px_8px_var(--map-ctrl-shadow)]"
        >
          <div className="flex items-center gap-3">
            <Avatar name={athleteName} src={athleteAvatar} />
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs">Signed in as</p>
              <p className="truncate text-sm font-semibold">
                {athleteName || "Athlete"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Log out"
              title="Log out"
              className="text-muted-foreground hover:text-foreground"
              onClick={onLogout}
            >
              <Icon name="logout" />
            </Button>
          </div>
          <div className="border-border mt-3 flex items-center justify-between gap-3 border-t pt-3">
            <div className="-ml-1 flex items-center gap-1">
              <a href="/impressum" className={legalLinkClass}>
                Imprint
              </a>
              <a href="/datenschutz" className={legalLinkClass}>
                Privacy
              </a>
            </div>
            <PoweredByStrava mono className="text-muted-foreground h-3" />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ControlCard({
  authenticated,
  athleteName,
  athleteAvatar,
  from,
  to,
  sport,
  sportOptions,
  sportCounts,
  loading,
  mapStyle,
  onSportChange,
  onMapStyleChange,
  onLoadRange,
  firstActivity,
  onLogout,
  onSaveImage,
}: ControlCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  // Abstand der Stil-Liste so wählen, dass sie wie die anderen Popover
  // 5 px über der Leiste steht, egal in welcher Zeile der Knopf sitzt.
  const [styleOffset, setStyleOffset] = useState(5);

  const mapStyleSelect = (
    <Select
      value={mapStyle}
      onValueChange={(value) => onMapStyleChange(value as MapStyle)}
      onOpenChange={(open) => {
        if (!open) return;
        const trigger = document.getElementById("map-style");
        const bar = trigger?.closest<HTMLElement>("[data-slot=card]");
        if (trigger && bar) {
          setStyleOffset(
            trigger.getBoundingClientRect().top -
              bar.getBoundingClientRect().top +
              5,
          );
        }
      }}
    >
      <SelectTrigger
        id="map-style"
        aria-label="Map style"
        className="w-auto shrink-0 gap-2 max-sm:[&>[data-slot=icon]:last-child]:hidden"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Icon name="layers" className="text-muted-foreground" />
          <span className="hidden lg:inline">
            <SelectValue />
          </span>
        </span>
      </SelectTrigger>
      <SelectContent
        side="top"
        align="start"
        sideOffset={styleOffset}
        className="border-border rounded-xl p-0.5 shadow-[0_2px_8px_var(--map-ctrl-shadow)] data-[side=top]:translate-y-0"
      >
        {(Object.keys(MAP_STYLE_LABELS) as MapStyle[]).map((value) => (
          <SelectItem key={value} value={value}>
            {MAP_STYLE_LABELS[value]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const barClass =
    "bg-card text-card-foreground border-border fixed bottom-3 left-1/2 z-[1000] -translate-x-1/2 rounded-2xl border shadow-[0_2px_8px_var(--map-ctrl-shadow)] md:bottom-4";

  if (!authenticated) {
    // Leere Karte: ein Satz, ein Knopf. Unter der Box stehen leise der Hinweis auf
    // die Beispielrouten und rechts Impressum und Datenschutz.
    return (
      <div className="fixed bottom-3 left-1/2 z-[1000] flex w-[min(calc(100%-1.5rem),34rem)] -translate-x-1/2 flex-col items-center gap-2 md:bottom-4">
        <div
          data-slot="card"
          className="bg-card text-card-foreground border-border flex w-full flex-col gap-4 rounded-2xl border p-4 shadow-[0_2px_8px_var(--map-ctrl-shadow)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pl-5"
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="text-lg leading-snug font-semibold text-balance">
              All your routes on one map
            </h1>
            <p className="text-muted-foreground text-sm">
              Connect Strava and pick a period.
            </p>
          </div>
          <div className="shrink-0">
            <ConnectWithStrava />
          </div>
        </div>
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-muted-foreground px-1 text-xs [text-shadow:0_0_3px_var(--background),0_0_6px_var(--background)]">
            Sample routes in the background.
          </span>
          <div className="flex items-center gap-2">
            <a href="/impressum" className={legalPillClass}>
              Imprint
            </a>
            <a href="/datenschutz" className={legalPillClass}>
              Privacy
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (collapsed) {
    return (
      <div data-slot="card" className={cn(barClass, "p-1.5")}>
        <Button
          variant="ghost"
          className="h-10 gap-2.5 px-3 font-semibold"
          aria-expanded={false}
          aria-label={`Expand controls: ${formatRange(from, to, firstActivity)}`}
          onClick={() => setCollapsed(false)}
        >
          <Icon name="tune" className="text-muted-foreground" />
          <span className="tabular-nums">{formatRange(from, to, firstActivity)}</span>
          <SportIcon
            sportType={parseSports(sport).length === 1 ? sport : ALL_SPORTS}
            className="text-muted-foreground"
          />
        </Button>
      </div>
    );
  }

  return (
    <div
      id="route-controls"
      data-slot="card"
      className={cn(
        barClass,
        "flex w-[min(calc(100%-1.5rem),30rem)] flex-wrap items-center gap-2 p-2 md:w-auto md:max-w-[calc(100%-2rem)] md:flex-nowrap"
      )}
    >
      <DateRangeField
        from={from}
        to={to}
        onLoadRange={onLoadRange}
        firstActivity={firstActivity}
        className="flex-1 md:w-auto md:flex-none"
      />

      {/* mobil neben dem Zeitraum, am Desktop ganz rechts */}
      <Button
        variant="field"
        size="icon"
        className="shrink-0 md:order-last"
        aria-label="Collapse controls"
        title="Collapse controls"
        aria-expanded
        aria-controls="route-controls"
        onClick={() => setCollapsed(true)}
      >
        <Icon name="collapse" className="text-muted-foreground size-6" />
      </Button>

      <div className="flex w-full items-center gap-2 md:contents">
        <SportPicker
          value={sport}
          options={sportOptions}
          counts={sportCounts}
          loading={loading}
          onChange={onSportChange}
          className="flex-1 md:w-auto md:max-w-56 md:flex-none"
        />

        {mapStyleSelect}

        <span
          className="bg-border hidden h-6 w-px md:block"
          aria-hidden="true"
        />

        <Button
          data-slot="save-fab"
          variant="field"
          size="icon"
          aria-label="Share image"
          title="Share image"
          disabled={loading}
          onClick={onSaveImage}
        >
          <Icon name="share" className="text-muted-foreground" />
        </Button>

        <AccountMenu
          athleteName={athleteName}
          athleteAvatar={athleteAvatar}
          onLogout={onLogout}
        />
      </div>
    </div>
  );
}
