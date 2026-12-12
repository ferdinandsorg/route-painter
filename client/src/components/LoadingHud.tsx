import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { AnimationProgress } from "@/types";

type LoadingHudProps = {
  /** Meldet, ob die Karte gerade zu sehen ist (für die Kartenknöpfe). */
  onVisibleChange?: (visible: boolean) => void;
  loadingData: boolean;
  dataProgress: number;
  progress: AnimationProgress;
  error: string | null;
  onSkip: () => void;
  onRetry: () => void;
};

function formatKm(km: number): string {
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString("en-GB")} km`;
}

/**
 * Ladekarte oben: groß die Routenzahl, klein Umkreis und aktuelle Route,
 * darunter der Balken mit "Überspringen" daneben. Der Zeitraum steht schon
 * in der Leiste unten und wird hier nicht wiederholt.
 */
export function LoadingHud({
  loadingData,
  dataProgress,
  progress,
  error,
  onSkip,
  onRetry,
  onVisibleChange,
}: LoadingHudProps) {
  const busy = !error && (loadingData || progress.animating);
  const empty = !busy && !error && progress.total === 0;
  // Fehler und "nichts gefunden" bleiben stehen; ein Ergebnis blendet aus.
  const sticky = Boolean(error) || empty;
  const [visible, setVisible] = useState(busy || sticky);

  useEffect(() => {
    if (busy || sticky) {
      setVisible(true);
      return;
    }
    const timeout = window.setTimeout(() => setVisible(false), 2200);
    return () => window.clearTimeout(timeout);
  }, [busy, sticky]);

  useEffect(() => {
    onVisibleChange?.(visible);
  }, [visible, onVisibleChange]);

  const drawnFraction =
    progress.total > 0 ? Math.min(1, progress.drawn / progress.total) : 0;
  const shownDrawn = busy ? drawnFraction : empty || error ? 0 : 1;
  const shownLoaded = loadingData ? dataProgress : error ? 0 : 1;
  const showBar = !error && !empty;

  let title: React.ReactNode;
  let detail: React.ReactNode = null;
  // Rechts neben dem Titel, in derselben Zeile (Umkreis der Routen).
  let aside: React.ReactNode = null;

  if (error) {
    title = "Loading failed";
    detail = <span className="truncate">{error}</span>;
  } else if (loadingData) {
    title = "Loading activities";
    detail = <span>{Math.round(dataProgress * 100)} %</span>;
  } else if (empty) {
    title = "No routes in this period";
    detail = <span>Pick another period below.</span>;
  } else {
    title = (
      <>
        {progress.drawn}
        {busy && progress.total > progress.drawn ? (
          <span className="text-muted-foreground"> / {progress.total}</span>
        ) : null}{" "}
        routes
      </>
    );
    aside = <>Radius {formatKm(progress.radiusKm)}</>;
    detail =
      busy && progress.current ? (
        <span className="text-foreground truncate">
          {progress.current.name}
        </span>
      ) : null;
  }

  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed top-3 left-1/2 z-[1000] w-[min(calc(100%-1.5rem),30rem)] md:w-[360px] -translate-x-1/2 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none md:top-4",
        visible ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"
      )}
    >
      <div
        className={cn(
          "bg-card text-card-foreground border-border relative rounded-xl border px-4 py-3 shadow-[0_2px_8px_var(--map-ctrl-shadow)]",
          visible && "pointer-events-auto",
          // Lichtstreifen am Rand, solange geladen oder gezeichnet wird.
          busy && "border-beam"
        )}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate text-base leading-snug font-semibold tabular-nums">
                {title}
              </p>
              {aside ? (
                <p className="text-muted-foreground shrink-0 text-sm tabular-nums">
                  {aside}
                </p>
              ) : null}
            </div>
            {detail ? (
              <p className="text-muted-foreground flex min-w-0 flex-col text-sm tabular-nums">
                {detail}
              </p>
            ) : null}
          </div>
          {error ? (
            <Button size="sm" variant="outline" onClick={onRetry}>
              <Icon name="replay" />
              Try again
            </Button>
          ) : null}
        </div>

        {showBar ? (
          <div className="mt-2.5 flex items-center gap-3">
            {/* hell = geladen, orange = gezeichnet; skaliert statt Breite */}
            <div className="bg-muted relative h-1.5 flex-1 overflow-hidden rounded-full">
              <div
                className="bg-muted-foreground/35 absolute inset-0 origin-left rounded-full transition-transform duration-500 ease-out motion-reduce:transition-none"
                style={{ transform: `scaleX(${shownLoaded})` }}
              />
              <div
                className="bg-primary absolute inset-0 origin-left rounded-full transition-transform duration-200 ease-linear motion-reduce:transition-none"
                style={{ transform: `scaleX(${shownDrawn})` }}
              />
            </div>
            {busy ? (
              <button
                type="button"
                onClick={onSkip}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 active:text-foreground -my-1 -mr-1 rounded-sm px-1 py-1 text-sm transition-colors outline-none focus-visible:ring-2"
              >
                Skip
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
