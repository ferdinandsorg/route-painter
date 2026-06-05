import { ExternalLink, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RouteFeatureProperties } from "@/lib/geojson";
import { formatSportLabel, SportIcon } from "@/lib/sportIcons";

type RoutePopupProps = {
  activity: RouteFeatureProperties;
  onClose: () => void;
};

export function RoutePopupCard({ activity, onClose }: RoutePopupProps) {
  return (
    <Card className="w-[240px] gap-0 py-0 shadow-xl">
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
          <X className="size-4" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-2 px-4 pb-3">
        <p className="text-muted-foreground text-xs">
          {new Date(activity.start_date).toLocaleString()}
        </p>
        <Badge variant="secondary" className="gap-1.5">
          <SportIcon sportType={activity.sport_type} className="size-3.5" />
          {formatSportLabel(activity.sport_type)}
        </Badge>
      </CardContent>

      <CardFooter className="border-border border-t px-4 py-3">
        <Button asChild size="sm" className="w-full gap-2">
          <a
            href={`https://www.strava.com/activities/${activity.id}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="size-4" />
            Auf Strava öffnen
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}
