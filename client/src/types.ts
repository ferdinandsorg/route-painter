export type Activity = {
  id: number;
  name: string;
  sport_type: string;
  start_date: string;
  distance: number;
  /** Höhenmeter bergauf (Strava: total_elevation_gain); fehlt bei Demo-Routen. */
  elevation?: number | null;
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
  athleteAvatar: string | null;
};

export type MapStyle = "dark" | "positron" | "satellite";

export type AnimationProgress = {
  drawn: number;
  total: number;
  current: Activity | null;
  animating: boolean;
  /** Wie weit die bisher gezeichneten Routen vom Hotspot aus reichen (km). */
  radiusKm: number;
};
