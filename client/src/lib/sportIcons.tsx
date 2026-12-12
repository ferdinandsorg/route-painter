import accessibleForward from "@/assets/icons/accessible_forward.svg";
import badminton from "@/assets/icons/badminton.svg";
import directionsBike from "@/assets/icons/directions_bike.svg";
import directionsRun from "@/assets/icons/directions_run.svg";
import directionsWalk from "@/assets/icons/directions_walk.svg";
import downhillSkiing from "@/assets/icons/downhill_skiing.svg";
import exercise from "@/assets/icons/exercise.svg";
import fitnessCenter from "@/assets/icons/fitness_center.svg";
import hiking from "@/assets/icons/hiking.svg";
import iceSkating from "@/assets/icons/ice_skating.svg";
import kayaking from "@/assets/icons/kayaking.svg";
import kitesurfing from "@/assets/icons/kitesurfing.svg";
import landscape from "@/assets/icons/landscape.svg";
import nordicWalking from "@/assets/icons/nordic_walking.svg";
import padel from "@/assets/icons/padel.svg";
import pickleball from "@/assets/icons/pickleball.svg";
import pool from "@/assets/icons/pool.svg";
import rollerSkating from "@/assets/icons/roller_skating.svg";
import rowing from "@/assets/icons/rowing.svg";
import sailing from "@/assets/icons/sailing.svg";
import selfImprovement from "@/assets/icons/self_improvement.svg";
import skateboarding from "@/assets/icons/skateboarding.svg";
import snowboarding from "@/assets/icons/snowboarding.svg";
import snowshoeing from "@/assets/icons/snowshoeing.svg";
import pedalBike from "@/assets/icons/pedal_bike.svg";
import allActivities from "@/assets/icons/all-activities.svg";
import timer from "@/assets/icons/timer.svg";
import sportsAndOutdoors from "@/assets/icons/sports_and_outdoors.svg";
import sportsBasketball from "@/assets/icons/sports_basketball.svg";
import sportsCricket from "@/assets/icons/sports_cricket.svg";
import sportsGolf from "@/assets/icons/sports_golf.svg";
import sportsGymnastics from "@/assets/icons/sports_gymnastics.svg";
import sportsMartialArts from "@/assets/icons/sports_martial_arts.svg";
import sportsTennis from "@/assets/icons/sports_tennis.svg";
import sportsVolleyball from "@/assets/icons/sports_volleyball.svg";
import stairs from "@/assets/icons/stairs.svg";
import surfing from "@/assets/icons/surfing.svg";

import eBikeRide from "@/assets/sport-icons/e-bike-ride.svg";
import eMountainBike from "@/assets/sport-icons/e-mountain-bike.svg";
import gravelRide from "@/assets/sport-icons/gravel-ride.svg";
import mountainBike from "@/assets/sport-icons/mountain-bike.svg";
import trailRun from "@/assets/sport-icons/trail-run.svg";
import virtualRide from "@/assets/sport-icons/virtual-ride.svg";
import virtualRun from "@/assets/sport-icons/virtual-run.svg";
import { MaskIcon } from "@/components/ui/icon";

/**
 * Strava `sport_type` → Material Symbol (Sharp, Weight 500, Optical Size 24,
 * Apache 2.0; src/assets/icons).
 * Die SVGs werden als Maske gezeichnet, damit sie `currentColor` erben.
 * Wo es keine eigene Sportart gibt, steht das nächstverwandte Symbol.
 * Rad- und Laufvarianten sind eigene Icons aus Figma (Datei "Route Painter",
 * Seite Icons), im Stil Sharp, 24 px.
 */
const SPORT_ICONS: Record<string, string> = {
  // Rad
  Ride: directionsBike,
  GravelRide: gravelRide,
  MountainBikeRide: mountainBike,
  EBikeRide: eBikeRide,
  EMountainBikeRide: eMountainBike,
  Handcycle: accessibleForward,
  Velomobile: pedalBike,
  VirtualRide: virtualRide,
  // Laufen und Gehen
  Run: directionsRun,
  TrailRun: trailRun,
  VirtualRun: virtualRun,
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
  HighIntensityIntervalTraining: timer,
  Elliptical: exercise,
  StairStepper: stairs,
  Pilates: sportsGymnastics,
  Yoga: selfImprovement,
  Dance: sportsMartialArts,
  RockClimbing: landscape,
  // Ballsport
  Golf: sportsGolf,
  Soccer: sportsAndOutdoors,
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
  // "Alle" ist eine Auswahl, keine Sportart: eigenes Icon "All activities".
  if (!key || key.toLowerCase() === "all") return allActivities;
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
