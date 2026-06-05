import { cn } from "@/lib/utils";

const iconModules = import.meta.glob<string>("../assets/activeicons/*.svg", {
  eager: true,
  query: "?raw",
  import: "default",
});

const SPORT_ICON_SLUGS: Record<string, string> = {
  AlpineSki: "alpine_skiing",
  BackcountrySki: "freestyle_skiing",
  Badminton: "playing_badminton",
  Canoeing: "boat",
  Crossfit: "barbells_01",
  EBikeRide: "bicycle",
  Elliptical: "elliptical_training",
  EMountainBikeRide: "biking",
  Golf: "playing_golf",
  GravelRide: "biking",
  Handcycle: "bicycle",
  HighIntensityIntervalTraining: "jump_rope_activity",
  Hike: "hiking",
  IceSkate: "figure_skating",
  InlineSkate: "speed_skating",
  Kayaking: "kayaking",
  Kitesurf: "surfing",
  MountainBikeRide: "biking",
  NordicSki: "cross_country_skiing",
  Pickleball: "tennis_racket",
  Pilates: "plank_pose",
  Racquetball: "tennis_racket",
  Ride: "biking",
  RockClimbing: "rock_climbing",
  RollerSki: "cross_country_skiing",
  Rowing: "rowing_machine",
  Run: "run",
  Sail: "sailing",
  Skateboard: "skateboarding",
  Snowboard: "freestyle_skiing",
  Snowshoe: "hiking",
  Soccer: "playing_soccer",
  Squash: "tennis_racket",
  StairStepper: "climbing_stairs",
  StandUpPaddling: "sup",
  Surfing: "surfing",
  Swim: "swimming",
  TableTennis: "table_tennis",
  Tennis: "playing_tennis",
  TrailRun: "marathon",
  Velomobile: "biking",
  VirtualRide: "treadmill_running",
  VirtualRow: "rowing_machine",
  VirtualRun: "treadmill_running",
  Walk: "walk",
  WeightTraining: "dumbbells",
  Wheelchair: "walk",
  Windsurf: "surfing",
  Workout: "fitness",
  Yoga: "tree_pose",
  Basketball: "playing_basketball",
  Volleyball: "playing_volleyball",
  Cricket: "playing_baseball",
  Padel: "tennis_racket",
  Dance: "dancing",
};

const DEFAULT_ICON_SLUG = "fitness";

function normalizeIconSvg(svg: string): string {
  return svg.replace(
    /preserveAspectRatio="none"/g,
    'preserveAspectRatio="xMidYMid meet"'
  );
}

function getIconSvg(slug: string): string | undefined {
  const raw = iconModules[`../assets/activeicons/${slug}.svg`];
  return raw ? normalizeIconSvg(raw) : undefined;
}

export function getSportIconSlug(sportType: string): string {
  const normalized = sportType.trim();
  if (!normalized || normalized.toLowerCase() === "all") {
    return DEFAULT_ICON_SLUG;
  }

  return SPORT_ICON_SLUGS[normalized] ?? DEFAULT_ICON_SLUG;
}

export function formatSportLabel(sportType: string): string {
  if (!sportType || sportType.toLowerCase() === "all") {
    return "Alle";
  }

  return sportType
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
}

type SportIconProps = {
  sportType: string;
  className?: string;
};

export function SportIcon({ sportType, className }: SportIconProps) {
  const slug = getSportIconSlug(sportType);
  const svg = getIconSvg(slug) ?? getIconSvg(DEFAULT_ICON_SLUG);

  if (!svg) {
    return null;
  }

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-4 shrink-0 text-current [&_svg]:size-full",
        className
      )}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
