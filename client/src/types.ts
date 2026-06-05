export type Activity = {
  id: number;
  name: string;
  sport_type: string;
  start_date: string;
  distance: number;
  polyline: string;
};

export type Athlete = {
  id: number;
  firstname?: string;
  lastname?: string;
};

export type MeResponse = {
  authenticated: boolean;
  athlete: Athlete | null;
  athleteName: string | null;
};

export type MapStyle = "dark" | "positron" | "osm" | "satellite";
