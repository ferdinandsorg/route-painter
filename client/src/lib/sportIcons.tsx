import accessibleForward from "@material-symbols/svg-500/rounded/accessible_forward.svg";
import badminton from "@material-symbols/svg-500/rounded/badminton.svg";
import directionsBike from "@material-symbols/svg-500/rounded/directions_bike.svg";
import directionsRun from "@material-symbols/svg-500/rounded/directions_run.svg";
import directionsWalk from "@material-symbols/svg-500/rounded/directions_walk.svg";
import downhillSkiing from "@material-symbols/svg-500/rounded/downhill_skiing.svg";
import electricBike from "@material-symbols/svg-500/rounded/electric_bike.svg";
import exercise from "@material-symbols/svg-500/rounded/exercise.svg";
import fitnessCenter from "@material-symbols/svg-500/rounded/fitness_center.svg";
import hiking from "@material-symbols/svg-500/rounded/hiking.svg";
import iceSkating from "@material-symbols/svg-500/rounded/ice_skating.svg";
import kayaking from "@material-symbols/svg-500/rounded/kayaking.svg";
import kitesurfing from "@material-symbols/svg-500/rounded/kitesurfing.svg";
import landscape from "@material-symbols/svg-500/rounded/landscape.svg";
import nordicWalking from "@material-symbols/svg-500/rounded/nordic_walking.svg";
import padel from "@material-symbols/svg-500/rounded/padel.svg";
import pickleball from "@material-symbols/svg-500/rounded/pickleball.svg";
import pool from "@material-symbols/svg-500/rounded/pool.svg";
import rollerSkating from "@material-symbols/svg-500/rounded/roller_skating.svg";
import rowing from "@material-symbols/svg-500/rounded/rowing.svg";
import sailing from "@material-symbols/svg-500/rounded/sailing.svg";
import selfImprovement from "@material-symbols/svg-500/rounded/self_improvement.svg";
import skateboarding from "@material-symbols/svg-500/rounded/skateboarding.svg";
import snowboarding from "@material-symbols/svg-500/rounded/snowboarding.svg";
import snowshoeing from "@material-symbols/svg-500/rounded/snowshoeing.svg";
import gridView from "@material-symbols/svg-500/rounded/grid_view.svg";
import sportsBasketball from "@material-symbols/svg-500/rounded/sports_basketball.svg";
import sportsCricket from "@material-symbols/svg-500/rounded/sports_cricket.svg";
import sportsGolf from "@material-symbols/svg-500/rounded/sports_golf.svg";
import sportsGymnastics from "@material-symbols/svg-500/rounded/sports_gymnastics.svg";
import sportsMartialArts from "@material-symbols/svg-500/rounded/sports_martial_arts.svg";
import sportsSoccer from "@material-symbols/svg-500/rounded/sports_soccer.svg";
import sportsTennis from "@material-symbols/svg-500/rounded/sports_tennis.svg";
import sportsVolleyball from "@material-symbols/svg-500/rounded/sports_volleyball.svg";
import sprint from "@material-symbols/svg-500/rounded/sprint.svg";
import stairs from "@material-symbols/svg-500/rounded/stairs.svg";
import surfing from "@material-symbols/svg-500/rounded/surfing.svg";

import { MaskIcon } from "@/components/ui/icon";

/**
 * Strava `sport_type` → Material Symbol (rounded, Apache 2.0).
 * Die SVGs werden als Maske gezeichnet, damit sie `currentColor` erben.
 * Wo es keine eigene Sportart gibt, steht das nächstverwandte Symbol.
 */
const SPORT_ICONS: Record<string, string> = {
  // Rad
  Ride: directionsBike,
  GravelRide: directionsBike,
  MountainBikeRide: directionsBike,
  EBikeRide: electricBike,
  EMountainBikeRide: electricBike,
  Handcycle: accessibleForward,
  Velomobile: directionsBike,
  VirtualRide: directionsBike,
  // Laufen und Gehen
  Run: directionsRun,
  TrailRun: sprint,
  VirtualRun: directionsRun,
  Walk: directionsWalk,
  Hike: hiking,
  Snowshoe: snowshoeing,
  Wheelchair: accessibleForward,
  // Wasser
  Swim: pool,
  Kayaking: kayaking,
  Canoeing: kayaking,
  Rowing: rowing,
  VirtualRow: rowing,
  StandUpPaddling: kayaking,
  Sail: sailing,
  Surfing: surfing,
  Windsurf: surfing,
  Kitesurf: kitesurfing,
  // Winter und Rollen
  AlpineSki: downhillSkiing,
  BackcountrySki: downhillSkiing,
  NordicSki: nordicWalking,
  RollerSki: nordicWalking,
  Snowboard: snowboarding,
  IceSkate: iceSkating,
  InlineSkate: rollerSkating,
  Skateboard: skateboarding,
  // Halle und Training
  Workout: exercise,
  WeightTraining: fitnessCenter,
  Crossfit: fitnessCenter,
  HighIntensityIntervalTraining: exercise,
  Elliptical: exercise,
  StairStepper: stairs,
  Pilates: sportsGymnastics,
  Yoga: selfImprovement,
  Dance: sportsMartialArts,
  RockClimbing: landscape,
  // Ballsport
  Golf: sportsGolf,
  Soccer: sportsSoccer,
  Basketball: sportsBasketball,
  Volleyball: sportsVolleyball,
  Cricket: sportsCricket,
  Tennis: sportsTennis,
  Padel: padel,
  Pickleball: pickleball,
  Squash: sportsTennis,
  Racquetball: sportsTennis,
  Badminton: badminton,
  TableTennis: sportsTennis,
};

export function getSportIcon(sportType: string): string {
  const key = sportType.trim();
  // "Alle" ist eine Auswahl, keine Sportart: Raster statt Sportsymbol.
  if (!key || key.toLowerCase() === "all") return gridView;
  return SPORT_ICONS[key] ?? exercise;
}

/** Kürzere Namen, wo Stravas Bezeichnung umständlich ist. */
const SPORT_LABELS: Record<string, string> = {
  MountainBikeRide: "Mountain Bike",
  EMountainBikeRide: "E-Mountain Bike",
  EBikeRide: "E-Bike Ride",
};

export function formatSportLabel(sportType: string): string {
  if (!sportType || sportType.toLowerCase() === "all") {
    return "All";
  }
  const label = SPORT_LABELS[sportType.trim()];
  if (label) return label;

  return sportType
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
}

type SportIconProps = {
  sportType: string;
  className?: string;
};

export function SportIcon({ sportType, className }: SportIconProps) {
  return <MaskIcon src={getSportIcon(sportType)} className={className} />;
}
