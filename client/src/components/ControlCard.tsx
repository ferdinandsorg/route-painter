import { useEffect, useRef, useState } from "react";

import { DateRangeField } from "@/components/DateRangeField";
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
  mapStyle: MapStyle;
  loading: boolean;
  timezone: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onSportChange: (value: string) => void;
  onMapStyleChange: (value: MapStyle) => void;
  onLoad: () => void;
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

/** Konto-Menü: Name, Zeitzone, Logout; schließt bei Escape und Klick daneben. */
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

function AccountMenu({
  athleteName,
  athleteAvatar,
  timezone,
  onLogout,
}: {
  athleteName: string | null;
  athleteAvatar: string | null;
  timezone: string;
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
          className="bg-popover text-popover-foreground border-border absolute right-0 bottom-full mb-3 w-64 rounded-xl border p-3 shadow-[0_2px_8px_var(--map-ctrl-shadow)]"
        >
          <p className="text-muted-foreground text-sm">
            Eingeloggt als{" "}
            <span className="text-foreground font-medium">
              {athleteName || "Athlete"}
            </span>
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            Zeitzone: {timezone}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={onLogout}
          >
            <Icon name="logout" />
            Logout
          </Button>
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
  mapStyle,
  loading,
  timezone,
  onFromChange,
  onToChange,
  onSportChange,
  onMapStyleChange,
  onLoad,
  onLogout,
  onSaveImage,
}: ControlCardProps) {
  const [collapsed, setCollapsed] = useState(false);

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
    return (
      <div
        data-slot="card"
        className={cn(barClass, "flex items-center gap-2 p-2")}
      >
        <Button asChild>
          <a href="/auth">Mit Strava einloggen</a>
        </Button>
        {mapStyleSelect}
      </div>
    );
  }

  if (collapsed) {
    return (
      <div data-slot="card" className={cn(barClass, "p-1.5")}>
        <Button
          variant="ghost"
          className="h-10 gap-2.5 px-3 font-medium"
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
        onFromChange={onFromChange}
        onToChange={onToChange}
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
            </SelectItem>
            {sportOptions.map((option) => (
              <SelectItem
                key={option}
                value={option}
                icon={<SportIcon sportType={option} />}
              >
                {formatSportLabel(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {mapStyleSelect}

        <span className="bg-border hidden h-6 w-px md:block" aria-hidden="true" />

        <Button className="shrink-0" disabled={loading} onClick={onLoad}>
          {loading ? (
            "Lade…"
          ) : (
            <>
              <span className="sm:hidden">Laden</span>
              <span className="hidden sm:inline">Routen laden</span>
            </>
          )}
        </Button>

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
          timezone={timezone}
          onLogout={onLogout}
        />

      </div>
    </div>
  );
}
