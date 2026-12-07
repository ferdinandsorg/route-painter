import { useEffect, useState } from "react";
import { useMap } from "react-map-gl/maplibre";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const buttonClass =
  "text-card-foreground hover:bg-accent active:bg-accent focus-visible:ring-ring/50 grid size-10 place-items-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset";

/**
 * Zoom und Nordausrichtung im Stil der übrigen Oberfläche (statt der
 * MapLibre-Standardknöpfe). Der Kompass erscheint nur, wenn die Karte
 * gedreht oder geneigt ist.
 */
export function MapControls() {
  const { current: map } = useMap();
  const [bearing, setBearing] = useState(0);
  const [pitch, setPitch] = useState(0);

  useEffect(() => {
    if (!map) return;
    const update = () => {
      setBearing(map.getBearing());
      setPitch(map.getPitch());
    };
    update();
    map.on("rotate", update);
    map.on("pitch", update);
    return () => {
      map.off("rotate", update);
      map.off("pitch", update);
    };
  }, [map]);

  const rotated = Math.abs(bearing) > 0.5 || pitch > 0.5;

  return (
    <div
      data-slot="map-controls"
      className="absolute top-3 right-3 z-10 flex flex-col gap-2 md:top-4 md:right-4"
    >
      <div className="bg-card border-border flex flex-col overflow-hidden rounded-xl border shadow-[0_2px_8px_var(--map-ctrl-shadow)]">
        <button
          type="button"
          aria-label="Hineinzoomen"
          title="Hineinzoomen"
          className={buttonClass}
          onClick={() => map?.zoomIn()}
        >
          <Icon name="add" />
        </button>
        <span className="bg-border mx-2 h-px" aria-hidden="true" />
        <button
          type="button"
          aria-label="Herauszoomen"
          title="Herauszoomen"
          className={buttonClass}
          onClick={() => map?.zoomOut()}
        >
          <Icon name="remove" />
        </button>
      </div>

      {rotated ? (
        <button
          type="button"
          aria-label="Karte nach Norden ausrichten"
          title="Nach Norden ausrichten"
          className={cn(
            buttonClass,
            "bg-card border-border rounded-xl border shadow-[0_2px_8px_var(--map-ctrl-shadow)]"
          )}
          onClick={() => map?.resetNorthPitch()}
        >
          {/* Nadel zeigt nach Norden, dreht also gegen die Karte */}
          <span
            className="grid place-items-center"
            style={{ transform: `rotate(${-bearing}deg)` }}
          >
            <Icon name="navigation" className="text-primary" />
          </span>
        </button>
      ) : null}
    </div>
  );
}
