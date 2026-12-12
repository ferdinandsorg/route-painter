import calendarMonth from "@/assets/icons/calendar_month.svg";
import check from "@/assets/icons/check.svg";
import close from "@/assets/icons/close.svg";
import collapseContent from "@/assets/icons/collapse_content.svg";
import download from "@/assets/icons/download.svg";
import add from "@/assets/icons/add.svg";
import arrowDown from "@/assets/icons/keyboard_arrow_down.svg";
import arrowUp from "@/assets/icons/keyboard_arrow_up.svg";
import layers from "@/assets/icons/layers.svg";
import logout from "@/assets/icons/logout.svg";
import navigation from "@/assets/icons/navigation.svg";
import openInNew from "@/assets/icons/open_in_new.svg";
import remove from "@/assets/icons/remove.svg";
import replay from "@/assets/icons/replay.svg";
import iosShare from "@/assets/icons/ios_share.svg";
import tune from "@/assets/icons/tune.svg";

import { cn } from "@/lib/utils";

/**
 * Alle UI-Icons: Material Symbols (Apache 2.0) in Sharp, Weight 500,
 * Fill 0, Grade 0, Optical Size 24, als SVG in src/assets/icons (aus Figma
 * exportiert). Gezeichnet als Maske, damit sie `currentColor` erben wie Text.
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
