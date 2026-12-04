
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RouteProperties } from "@/lib/routePath";
import { formatSportLabel, SportIcon } from "@/lib/sportIcons";
import { Icon } from "@/components/ui/icon";

const dateTimeFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "long",
  timeStyle: "short",
});

type RoutePopupProps = {
  activity: RouteProperties;
  onClose: () => void;
};

export function RoutePopupCard({ activity, onClose }: RoutePopupProps) {
  return (
    <Card className="w-[240px] gap-0 py-0 shadow-md">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 px-4 py-3">
        <CardTitle className="pr-1 text-sm leading-snug font-semibold">
          {activity.name}
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-foreground size-7 shrink-0"
          onClick={onClose}
          aria-label="Schließen"
        >
          <Icon name="close" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-2 px-4 pb-3">
        <p className="text-muted-foreground text-xs">
          {dateTimeFormat.format(new Date(activity.start_date))}
        </p>
        <Badge variant="secondary" className="gap-1.5">
          <SportIcon sportType={activity.sport_type} className="size-4" />
          {formatSportLabel(activity.sport_type)}
        </Badge>
      </CardContent>

      <CardFooter className="border-border border-t px-4 py-3">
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
      </CardFooter>
    </Card>
  );
}
