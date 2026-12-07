import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import type { RouteProperties } from "@/lib/routePath";
import { formatSportLabel, SportIcon } from "@/lib/sportIcons";

const dateTimeFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "long",
  timeStyle: "short",
});

type RoutePopupProps = {
  activity: RouteProperties;
  /** Die Karte zeigt gerade nur diese Sportart. */
  sportActive?: boolean;
  /** Filtert nach der Sportart (oder hebt den Filter wieder auf). */
  onSportClick?: () => void;
  onClose: () => void;
};

/**
 * Popup einer Route: Titel und Datum als ein Block, die Sportart darunter,
 * der Link zu Strava unter einer Linie. Aufbau wie das Datums-Popover:
 * Innenabstand rundum, Trennlinie innerhalb des Abstands.
 */
export function RoutePopupCard({
  activity,
  sportActive = false,
  onSportClick,
  onClose,
}: RoutePopupProps) {
  const sportLabel = formatSportLabel(activity.sport_type);
  const sportContent = (
    <>
      <SportIcon sportType={activity.sport_type} className="size-4" />
      {sportLabel}
      {sportActive ? <Icon name="close" className="-mr-0.5 size-3.5" /> : null}
    </>
  );

  return (
    <div className="bg-card text-card-foreground border-border w-[min(18rem,calc(100vw-2rem))] rounded-xl border p-4 shadow-[0_2px_8px_var(--map-ctrl-shadow)]">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug font-semibold [overflow-wrap:anywhere]">
            {activity.name}
          </p>
          <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
            {dateTimeFormat.format(new Date(activity.start_date))}
          </p>
        </div>
        {/* klein und leise in der Ecke, Trefferfläche bleibt 28 px */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="text-muted-foreground hover:text-foreground hover:bg-accent active:bg-accent focus-visible:ring-ring/50 -mt-1.5 -mr-1.5 grid size-7 shrink-0 place-items-center rounded-md transition-colors outline-none focus-visible:ring-2"
        >
          <Icon name="close" className="size-4" />
        </button>
      </div>

      {onSportClick ? (
        // Klick filtert die Karte auf diese Sportart, im selben Zeitraum.
        <Badge
          asChild
          variant={sportActive ? "default" : "secondary"}
          className="mt-3 gap-1.5"
        >
          <button
            type="button"
            onClick={onSportClick}
            aria-pressed={sportActive}
            title={
              sportActive
                ? "Alle Sportarten zeigen"
                : `Nur ${sportLabel} zeigen`
            }
            className="focus-visible:ring-ring/50 cursor-pointer outline-none hover:opacity-80 focus-visible:ring-2 active:opacity-70"
          >
            {sportContent}
          </button>
        </Badge>
      ) : (
        <Badge variant="secondary" className="mt-3 gap-1.5">
          {sportContent}
        </Badge>
      )}

      <div className="border-border mt-3 border-t pt-3">
        {/* Strava-Vorgabe: genau "View on Strava", fett und in #FC5200. */}
        <a
          href={`https://www.strava.com/activities/${activity.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-strava focus-visible:ring-ring/50 inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-2"
        >
          View on Strava
          <Icon name="open-in-new" className="size-4" />
        </a>
      </div>
    </div>
  );
}
