import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  renderShareImage,
  shareFileName,
  type ShareInput,
  type ShareVariant,
} from "@/lib/shareImage";
import { cn } from "@/lib/utils";

type ShareDialogProps = {
  input: ShareInput;
  onClose: () => void;
};

type Preview = { blob: Blob; url: string };

const VARIANTS: { id: ShareVariant; label: string }[] = [
  { id: "card", label: "Map with card" },
  { id: "sticker", label: "Transparent sticker" },
];

/**
 * Knöpfe auf dem dunklen Schleier: immer hell auf dunkel, egal ob die
 * Oberfläche gerade hell oder dunkel ist (wie der Schließen-Knopf).
 */
const DIALOG_BUTTON =
  "bg-white/10 text-white hover:bg-white/20 hover:text-white active:bg-white/25";

/** Schachbrett hinter dem transparenten Bild, wie bei Strava. */
const CHECKER =
  "bg-[conic-gradient(#3a3a3a_25%,#2a2a2a_0_50%,#3a3a3a_0_75%,#2a2a2a_0)] bg-[length:24px_24px]";

/**
 * Zeigt beide Teilen-Bilder nebeneinander; eins wird gewählt und dann
 * gespeichert oder (wo das Gerät es kann) direkt geteilt.
 */
export function ShareDialog({ input, onClose }: ShareDialogProps) {
  const [selected, setSelected] = useState<ShareVariant>("card");
  const [previews, setPreviews] = useState<Partial<Record<ShareVariant, Preview>>>({});
  const [failed, setFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  // Auf schmalen Bildschirmen liegen die Bilder in einem Wischstreifen:
  // gewählt ist das Bild, das gerade in der Mitte steht.
  function onStripScroll() {
    const strip = stripRef.current;
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;
    const center = strip.scrollLeft + strip.clientWidth / 2;
    let best: ShareVariant = selected;
    let bestDistance = Infinity;
    for (const child of Array.from(strip.children) as HTMLElement[]) {
      const distance = Math.abs(child.offsetLeft + child.offsetWidth / 2 - center);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = child.dataset.variant as ShareVariant;
      }
    }
    if (best !== selected) setSelected(best);
  }

  function choose(id: ShareVariant, element: HTMLElement) {
    setSelected(id);
    const strip = stripRef.current;
    if (strip && strip.scrollWidth > strip.clientWidth) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      element.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    setPreviews({});
    setFailed(false);
    // Nacheinander: die Karte rendert eine eigene, unsichtbare Karte.
    (async () => {
      for (const { id } of [...VARIANTS].reverse()) {
        try {
          const blob = await renderShareImage(id, input);
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          setPreviews((prev) => ({ ...prev, [id]: { blob, url } }));
        } catch (error) {
          console.error(error);
          if (!cancelled) setFailed(true);
        }
      }
    })();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [input]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const current = previews[selected];
  const fileName = shareFileName(selected, input);
  const file = current
    ? new File([current.blob], fileName, { type: "image/png" })
    : null;
  // Mit einer kleinen Probedatei prüfen, damit die Knöpfe schon stimmen,
  // bevor das Bild fertig ist (sonst stünde kurz "Save" statt "Share").
  const [canShare] = useState(
    () =>
      typeof navigator.canShare === "function" &&
      navigator.canShare({
        files: [new File(["probe"], "probe.png", { type: "image/png" })],
      })
  );

  // Auf dem Handy reicht ein Knopf: das Teilen-Menü kann das Bild auch
  // sichern (iOS: "Bild sichern") oder direkt an Instagram & Co. geben.
  const touch =
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches;
  const shareOnly = canShare && touch;

  function download() {
    if (!current) return;
    const link = document.createElement("a");
    link.href = current.url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      // Abbrechen im Teilen-Menü ist kein Fehler.
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        console.error(error);
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      className="fixed inset-0 z-[2000] flex flex-col bg-black/85 text-white backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-4 px-4 pt-4 md:px-6">
        <h2 id="share-title" className="text-lg font-semibold">
          Share image
        </h2>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-11 items-center justify-center rounded-full bg-white/10 outline-none hover:bg-white/20 active:bg-white/25 focus-visible:ring-2 focus-visible:ring-white"
        >
          <Icon name="close" />
        </button>
      </div>

      <div
        ref={stripRef}
        role="radiogroup"
        aria-label="Choose an image"
        onScroll={onStripScroll}
        className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 snap-x snap-mandatory items-center gap-3 overflow-x-auto px-[max(1rem,calc((100%-var(--share-w))/2))] py-6 [--share-w:min(80vw,calc((100dvh-12rem)*9/16))] [scrollbar-width:none] md:grid md:snap-none md:grid-cols-2 md:gap-8 md:overflow-visible md:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {VARIANTS.map(({ id, label }) => {
          const preview = previews[id];
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={label}
              data-variant={id}
              onClick={(event) => choose(id, event.currentTarget)}
              className={cn(
                "relative mx-auto aspect-[9/16] w-[var(--share-w)] shrink-0 snap-center overflow-hidden md:max-h-full md:w-full md:max-w-[22rem] rounded-2xl outline-none ring-offset-4 ring-offset-black transition-shadow focus-visible:ring-2 focus-visible:ring-white/60",
                active ? "ring-4 ring-white" : "ring-0",
                id === "sticker" ? CHECKER : "bg-white/5",
              )}
            >
              {preview ? (
                <img src={preview.url} alt="" className="size-full object-contain" />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-sm text-white/60">
                  {failed ? "Couldn’t create the image" : "Creating …"}
                </span>
              )}
              {active ? (
                <span className="absolute top-3 right-3 flex size-7 items-center justify-center rounded-full bg-white text-black">
                  <Icon name="check" className="size-5" />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-6">
        {shareOnly ? null : (
          <Button
            variant="ghost"
            size="lg"
            className={DIALOG_BUTTON}
            disabled={!current}
            onClick={download}
          >
            <Icon name="download" />
            Save
          </Button>
        )}
        {canShare ? (
          <Button
            variant="ghost"
            size="lg"
            className={DIALOG_BUTTON}
            disabled={!file}
            onClick={share}
          >
            <Icon name="share" />
            Share
          </Button>
        ) : null}
      </div>
    </div>
  );
}
