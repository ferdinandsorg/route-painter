import { useEffect, useRef, useState } from "react";

import { DateRangeField } from "@/components/DateRangeField";
import { ConnectWithStrava, PoweredByStrava } from "@/components/StravaBrand";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRange } from "@/lib/format";
import { isDarkMapStyle } from "@/lib/mapStyles";
import { formatSportLabel, SportIcon } from "@/lib/sportIcons";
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
  onLogout: () => void;
  onSaveImage: () => void;
};

const MAP_STYLE_LABELS: Record<MapStyle, string> = {
  dark: "Dark Map",
  positron: "Light Map",
  satellite: "Satellit",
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

/** Routenzahl hinter der Sportart; steht auch im geschlossenen Feld. */
function RouteCount({ value }: { value: number }) {
  return (
    <span className="text-muted-foreground ml-2 tabular-nums">
      <span className="sr-only">, Routen: </span>
      {value}
    </span>
  );
}

function AccountMenu({
  athleteName,
  athleteAvatar,
  dark,
  onLogout,
}: {
  athleteName: string | null;
  athleteAvatar: string | null;
  dark: boolean;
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

  return (
    <div ref={rootRef} className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Konto: ${athleteName || "Athlete"}`}
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar name={athleteName} src={athleteAvatar} />
      </Button>

      {open ? (
        <div
          id="account-menu"
          className="bg-popover text-popover-foreground border-border absolute right-0 bottom-full mb-3 w-60 rounded-xl border p-3 shadow-[0_2px_8px_var(--map-ctrl-shadow)]"
        >
          <div className="flex items-center gap-3">
            <Avatar name={athleteName} src={athleteAvatar} />
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs">Eingeloggt als</p>
              <p className="truncate text-sm font-semibold">
                {athleteName || "Athlete"}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={onLogout}
          >
            <Icon name="logout" />
            Logout
          </Button>
          <div className="border-border mt-3 flex items-center justify-between gap-3 border-t pt-3">
            <PoweredByStrava dark={dark} className="h-3" />
            <div className="flex items-center gap-1">
              <a href="/impressum" className={legalLinkClass}>
                Impressum
              </a>
              <a href="/datenschutz" className={legalLinkClass}>
                Datenschutz
              </a>
            </div>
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
  onLogout,
  onSaveImage,
}: ControlCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const totalRoutes = Object.values(sportCounts).reduce((a, b) => a + b, 0);
  // Beim Laden ist die Liste leer: die gewählte Sportart bleibt trotzdem
  // stehen, nur die Zahlen fehlen, bis alles da ist.
  const options =
    sport !== "all" && !sportOptions.includes(sport)
      ? [...sportOptions, sport].sort()
      : sportOptions;

  const mapStyleSelect = (
    <Select
      value={mapStyle}
      onValueChange={(value) => onMapStyleChange(value as MapStyle)}
    >
      <SelectTrigger
        id="map-style"
        aria-label="Kartenstil"
        className="w-auto shrink-0 gap-2 max-sm:[&>[data-slot=icon]:last-child]:hidden"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Icon name="layers" className="text-muted-foreground" />
          <span className="hidden lg:inline">
            <SelectValue />
          </span>
        </span>
      </SelectTrigger>
      <SelectContent>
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
              Deine Routen auf einer Karte
            </h1>
            <p className="text-muted-foreground text-sm">
              Verbinde Strava und wähle einen Zeitraum.
            </p>
          </div>
          <div className="shrink-0">
            <ConnectWithStrava />
          </div>
        </div>
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-muted-foreground px-1 text-xs [text-shadow:0_0_3px_var(--background),0_0_6px_var(--background)]">
            Im Hintergrund laufen Beispielrouten.
          </span>
          <div className="flex items-center gap-2">
            <a href="/impressum" className={legalPillClass}>
              Impressum
            </a>
            <a href="/datenschutz" className={legalPillClass}>
              Datenschutz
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
          aria-label={`Leiste aufklappen: ${formatRange(from, to)}`}
          onClick={() => setCollapsed(false)}
        >
          <Icon name="tune" className="text-muted-foreground" />
          <span className="tabular-nums">{formatRange(from, to)}</span>
          <SportIcon sportType={sport} className="text-muted-foreground" />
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
        className="flex-1 md:w-auto md:flex-none"
      />

      {/* mobil neben dem Zeitraum, am Desktop ganz rechts */}
      <Button
        variant="secondary"
        size="icon"
        className="shrink-0 md:order-last"
        aria-label="Leiste einklappen"
        title="Leiste einklappen"
        aria-expanded
        aria-controls="route-controls"
        onClick={() => setCollapsed(true)}
      >
        <Icon name="collapse" />
      </Button>

      <div className="flex w-full items-center gap-2 md:contents">
        <Label htmlFor="sport" className="sr-only">
          Sportart
        </Label>
        <Select value={sport} onValueChange={onSportChange}>
          <SelectTrigger
            id="sport"
            className="min-w-0 flex-1 gap-2 max-sm:[&>[data-slot=icon]:last-child]:hidden md:w-auto md:max-w-48 md:flex-none"
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <SportIcon sportType={sport} className="text-muted-foreground" />
              <span className="min-w-0 truncate">
                <SelectValue placeholder="Alle" />
              </span>
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" icon={<SportIcon sportType="all" />}>
              Alle
              {loading ? null : <RouteCount value={totalRoutes} />}
            </SelectItem>
            {options.map((option) => (
              <SelectItem
                key={option}
                value={option}
                icon={<SportIcon sportType={option} />}
              >
                {formatSportLabel(option)}
                {loading ? null : (
                  <RouteCount value={sportCounts[option] ?? 0} />
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {mapStyleSelect}

        <span
          className="bg-border hidden h-6 w-px md:block"
          aria-hidden="true"
        />

        <Button
          data-slot="save-fab"
          variant="secondary"
          size="icon"
          aria-label="Als Bild speichern"
          title="Als Bild speichern"
          onClick={onSaveImage}
        >
          <Icon name="download" />
        </Button>

        <AccountMenu
          athleteName={athleteName}
          athleteAvatar={athleteAvatar}
          dark={isDarkMapStyle(mapStyle)}
          onLogout={onLogout}
        />
      </div>
    </div>
  );
}
