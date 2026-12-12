import calendarMonth from "@material-symbols/svg-500/rounded/calendar_month.svg";
import check from "@material-symbols/svg-500/rounded/check.svg";
import close from "@material-symbols/svg-500/rounded/close.svg";
import collapseContent from "@material-symbols/svg-500/rounded/collapse_content.svg";
import download from "@material-symbols/svg-500/rounded/download.svg";
import add from "@material-symbols/svg-500/rounded/add.svg";
import arrowDown from "@material-symbols/svg-500/rounded/keyboard_arrow_down.svg";
import arrowUp from "@material-symbols/svg-500/rounded/keyboard_arrow_up.svg";
import layers from "@material-symbols/svg-500/rounded/layers.svg";
import logout from "@material-symbols/svg-500/rounded/logout.svg";
import navigation from "@material-symbols/svg-500/rounded/navigation.svg";
import openInNew from "@material-symbols/svg-500/rounded/open_in_new.svg";
import remove from "@material-symbols/svg-500/rounded/remove.svg";
import replay from "@material-symbols/svg-500/rounded/replay.svg";
import iosShare from "@material-symbols/svg-500/rounded/ios_share.svg";
import tune from "@material-symbols/svg-500/rounded/tune.svg";

import { cn } from "@/lib/utils";

/**
 * Alle UI-Icons: Material Symbols, rounded, Gewicht 500 (passt zur
 * Systemschrift, die in der UI meist Medium/Semibold steht). Gezeichnet als Maske, damit sie `currentColor`
 * erben wie Text.
 */
const ICONS = {
  add,
  "arrow-down": arrowDown,
  "arrow-up": arrowUp,
  calendar: calendarMonth,
  check,
  close,
  collapse: collapseContent,
  download,
  layers,
  logout,
  navigation,
  "open-in-new": openInNew,
  remove,
  replay,
  share: iosShare,
  tune,
} as const;

export type IconName = keyof typeof ICONS;

type MaskIconProps = {
  src: string;
  className?: string;
};

/** Zeichnet ein beliebiges SVG als einfarbige Maske in `currentColor`. */
export function MaskIcon({ src, className }: MaskIconProps) {
  const url = `url("${src}")`;
  return (
    <span
      aria-hidden="true"
      data-slot="icon"
      className={cn("inline-block size-5 shrink-0 bg-current", className)}
      style={{
        maskImage: url,
        WebkitMaskImage: url,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

export function Icon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  return <MaskIcon src={ICONS[name]} className={className} />;
}
