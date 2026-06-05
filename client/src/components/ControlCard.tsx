import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatSportLabel, SportIcon } from "@/lib/sportIcons";
import type { MapStyle } from "@/types";

type ControlCardProps = {
  authenticated: boolean;
  athleteName: string | null;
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
};

export function ControlCard({
  authenticated,
  athleteName,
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
}: ControlCardProps) {
  return (
    <Card className="fixed bottom-4 left-1/2 z-[1000] w-[min(1100px,calc(100vw-2rem))] -translate-x-1/2">
      <CardContent className="flex flex-col gap-3 px-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {authenticated ? (
            <>
              <p className="text-muted-foreground text-sm">
                Eingeloggt als{" "}
                <span className="text-foreground font-medium">
                  {athleteName || "Athlete"}
                </span>
              </p>
              <Button variant="secondary" size="sm" onClick={onLogout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <p className="text-muted-foreground text-sm">
                Bitte zuerst einloggen.
              </p>
              <Button asChild size="sm">
                <a href="/auth">Mit Strava einloggen</a>
              </Button>
            </>
          )}
        </div>

        {authenticated ? (
          <>
            <div className="border-border flex flex-wrap items-end gap-3 border-t pt-3">
              <div className="space-y-2">
                <Label htmlFor="from">Von</Label>
                <Input
                  id="from"
                  type="date"
                  value={from}
                  onChange={(event) => onFromChange(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="to">Bis</Label>
                <Input
                  id="to"
                  type="date"
                  value={to}
                  onChange={(event) => onToChange(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Sportart</Label>
                <Select value={sport} onValueChange={onSportChange}>
                  <SelectTrigger className="min-w-[180px]">
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <SportIcon sportType={sport} />
                      <SelectValue placeholder="Alle" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      value="all"
                      icon={<SportIcon sportType="all" />}
                    >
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
              </div>

              <div className="space-y-2">
                <Label>Kartenstil</Label>
                <Select
                  value={mapStyle}
                  onValueChange={(value) => onMapStyleChange(value as MapStyle)}
                >
                  <SelectTrigger className="min-w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dark">Dark Map</SelectItem>
                    <SelectItem value="positron">Light Map</SelectItem>
                    <SelectItem value="osm">OSM Standard</SelectItem>
                    <SelectItem value="satellite">Satellit</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button disabled={loading} onClick={onLoad}>
                {loading ? "Lade…" : "Routen laden"}
              </Button>
            </div>

            <Badge variant="outline">Zeitzone: {timezone}</Badge>
          </>
        ) : (
          <div className="border-border flex flex-wrap items-end gap-3 border-t pt-3">
            <div className="space-y-2">
              <Label>Kartenstil</Label>
              <Select
                value={mapStyle}
                onValueChange={(value) => onMapStyleChange(value as MapStyle)}
              >
                <SelectTrigger className="min-w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Dark Map</SelectItem>
                  <SelectItem value="positron">Light Map</SelectItem>
                  <SelectItem value="osm">OSM Standard</SelectItem>
                  <SelectItem value="satellite">Satellit</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
