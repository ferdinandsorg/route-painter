import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Offizielle Strava-Grafiken aus den Brand-Paketen von
 * developers.strava.com, unverändert in client/public/strava/ abgelegt.
 * Fehlt eine Datei noch, greift ein schlichter Ersatz, damit die App
 * nicht ohne Login-Knopf dasteht.
 */
const CONNECT_BUTTON = "/strava/btn_strava_connect_with_orange.svg";
const POWERED_BY = {
  light: "/strava/api_logo_pwrdBy_strava_horiz_orange.svg",
  dark: "/strava/api_logo_pwrdBy_strava_horiz_white.svg",
} as const;

/** "Connect with Strava": führt über /auth zu strava.com/oauth/authorize. */
export function ConnectWithStrava() {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <Button asChild>
        <a href="/auth">Connect with Strava</a>
      </Button>
    );
  }

  return (
    <a
      href="/auth"
      className="focus-visible:ring-ring/50 block shrink-0 rounded-md transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 active:opacity-80 motion-reduce:transition-none"
    >
      {/* Unverändert, nur proportional auf die Höhe der übrigen Felder */}
      <img
        src={CONNECT_BUTTON}
        alt="Connect with Strava"
        height={40}
        className="block h-10 w-auto"
        onError={() => setMissing(true)}
      />
    </a>
  );
}

/** "Powered by Strava", getrennt vom App-Namen und kleiner als dieser. */
export function PoweredByStrava({
  dark = false,
  mono = false,
  className,
}: {
  dark?: boolean;
  /** Einfarbig in der Textfarbe (currentColor) statt Orange/Weiß. */
  mono?: boolean;
  className?: string;
}) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;

  if (mono) {
    return (
      <span
        role="img"
        aria-label="Powered by Strava"
        className={cn("block aspect-[365/37] h-4 bg-current", className)}
        style={{
          maskImage: `url(${POWERED_BY.dark})`,
          WebkitMaskImage: `url(${POWERED_BY.dark})`,
          maskSize: "contain",
          WebkitMaskSize: "contain",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
        }}
      />
    );
  }

  return (
    <img
      src={dark ? POWERED_BY.dark : POWERED_BY.light}
      alt="Powered by Strava"
      className={cn("block h-4 w-auto", className)}
      onError={() => setMissing(true)}
    />
  );
}
