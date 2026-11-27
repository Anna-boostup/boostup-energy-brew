import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const modules = import.meta.glob<{ url: string }>("@/assets/gallery/*.asset.json", { eager: true, import: "default" });
// Photo 05 shows the retired label, so it stays uploaded but is not displayed.
const PHOTOS = Object.keys(modules)
  .filter((k) => !k.includes("boostup-photo-05"))
  .sort()
  .flatMap((k) => modules[k]?.url ? [modules[k].url] : []);

const INTERVAL = 4500;
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Auto-advancing photo strip with manual arrows. */
export function PhotoGalleryFrame({ className }: { className?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const [viewportRef, carousel] = useEmblaCarousel({
    align: "center", containScroll: "keepSnaps", watchFocus: false,
  });
  const n = PHOTOS.length;
  const go = (d: number) => { if (n) setI((v) => (v + d + n) % n); };

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry?.isIntersecting ?? false);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || paused || reduce() || n < 2) return;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, visible, n]);

  // Move the track with a transform; never scroll an element or its ancestors.
  useEffect(() => {
    carousel?.scrollTo(i, reduce());
  }, [i, carousel]);

  return (
    <div
      ref={frame}
      className={cn("relative", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        ref={viewportRef}
        className="-mt-2 overflow-hidden pt-2 touch-pan-y pinch-zoom"
      >
        <div className="flex gap-4 px-5 pb-5 lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]">
        {PHOTOS.map((src, k) => (
          <figure
            key={src}
            data-idx={k}
            className={cn(
              "relative h-44 w-32 shrink-0 snap-center overflow-hidden rounded-card border-2 border-forest transition-all duration-500 ease-[var(--ease-brand)] md:h-60 md:w-44",
              k === i ? "-translate-y-2 opacity-100 shadow-[6px_6px_0_var(--lime)]" : "opacity-55 hover:opacity-85",
            )}
          >
            <img
              src={src}
              alt={k === i ? `BoostUp fotka ${k + 1} z ${n}` : ""}
              aria-hidden={k !== i}
              loading={k < 5 ? "eager" : "lazy"}
              className="size-full object-cover"
            />
          </figure>
        ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 lg:px-8">
        <span className="font-semibold tabular-nums tracking-widest text-forest/70" aria-live="polite">
          {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </span>
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            type="button"
            onClick={() => go(-1)}
            aria-label="Předchozí fotka"
            className="hover-lift grid size-11 place-items-center rounded-full border-2 border-forest p-0 text-forest transition-colors hover:bg-forest hover:text-lime [&_svg]:size-5"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => go(1)}
            aria-label="Další fotka"
            className="hover-lift group grid size-12 place-items-center rounded-full border-2 border-forest-deep bg-lime p-0 text-forest transition-colors hover:bg-ember hover:text-forest-deep [&_svg]:size-5"
          >
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
