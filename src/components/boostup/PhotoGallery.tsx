import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { BOOSTUP_GALLERY_PHOTOS } from "@/lib/boostup-products";
import { cn } from "@/lib/utils";

const INTERVAL = 4500;
const reduce = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Auto-advancing photo strip with clickable tiles, swipe sync, lightbox, and manual arrows. */
export function PhotoGalleryFrame({ className }: { className?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const pointerDownRef = useRef(false);
  const userDragActiveRef = useRef(false);
  const [viewportRef, carousel] = useEmblaCarousel({
    align: "center",
    // Keep the strip inside its real bounds so photo 01 starts flush-left under
    // "BOOSTUP V AKCI." without an empty gap on the left or right.
    containScroll: "keepSnaps",
    watchFocus: false,
  });

  const n = BOOSTUP_GALLERY_PHOTOS.length;
  const go = (d: number) => {
    if (n) setI((v) => (v + d + n) % n);
  };

  useEffect(() => {
    const element = frame.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry?.isIntersecting ?? false);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || paused || lightboxOpen || reduce() || n < 2) return;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, visible, lightboxOpen, n]);

  // Sync Embla drag/swipe snap selection back into React state ONLY during real
  // user pointer dragging (so clamped edge snaps on 01..03 never overwrite clicks).
  useEffect(() => {
    if (!carousel || typeof carousel.on !== "function") return;
    const onPointerDown = () => {
      pointerDownRef.current = true;
    };
    const onScroll = () => {
      if (pointerDownRef.current) {
        userDragActiveRef.current = true;
      }
    };
    const onPointerUp = () => {
      pointerDownRef.current = false;
    };
    const onSettle = () => {
      userDragActiveRef.current = false;
    };
    const onSelect = () => {
      if (userDragActiveRef.current && typeof carousel.selectedScrollSnap === "function") {
        setI(carousel.selectedScrollSnap());
      }
    };
    carousel.on("pointerDown", onPointerDown);
    carousel.on("scroll", onScroll);
    carousel.on("pointerUp", onPointerUp);
    carousel.on("settle", onSettle);
    carousel.on("select", onSelect);
    return () => {
      carousel.off?.("pointerDown", onPointerDown);
      carousel.off?.("scroll", onScroll);
      carousel.off?.("pointerUp", onPointerUp);
      carousel.off?.("settle", onSettle);
      carousel.off?.("select", onSelect);
    };
  }, [carousel]);

  // Move the track with a transform; never scroll an element or its ancestors.
  useEffect(() => {
    userDragActiveRef.current = false;
    carousel?.scrollTo(i, reduce());
  }, [i, carousel]);

  const handlePhotoClick = (k: number) => {
    if (k === i) {
      setLightboxOpen(true);
    } else {
      setI(k);
    }
  };

  return (
    <div
      ref={frame}
      className={cn("relative", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div ref={viewportRef} className="-mt-2 touch-pan-y pinch-zoom overflow-hidden pt-2">
        <div className="flex gap-4 px-5 pb-5 lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]">
          {BOOSTUP_GALLERY_PHOTOS.map((src, k) => (
            <figure
              key={src}
              data-idx={k}
              role="button"
              tabIndex={0}
              aria-label={
                k === i
                  ? `Zvětšit fotku komunity ${k + 1} z ${n}`
                  : `Vybrat fotku komunity ${k + 1} z ${n}`
              }
              onClick={() => handlePhotoClick(k)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handlePhotoClick(k);
                }
              }}
              className={cn(
                "relative h-44 w-32 shrink-0 cursor-pointer select-none snap-center overflow-hidden rounded-card border-2 border-forest transition-all duration-500 [transition-timing-function:var(--bu-ease-brand)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest md:h-60 md:w-44",
                k === i
                  ? "-translate-y-2 opacity-100 shadow-[6px_6px_0_var(--bu-lime)]"
                  : "opacity-55 hover:opacity-85"
              )}
            >
              <img
                src={src}
                alt={k === i ? `BoostUp fotka ${k + 1} z ${n}` : ""}
                aria-hidden={k !== i}
                loading={k < 5 ? "eager" : "lazy"}
                className="pointer-events-none size-full object-cover"
              />
            </figure>
          ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 lg:px-8">
        <span
          className="font-semibold tabular-nums tracking-widest text-forest-deep/85"
          aria-live="polite"
        >
          {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </span>
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            type="button"
            onClick={() => go(-1)}
            aria-label="Předchozí fotka"
            className="bu-hover-lift grid size-11 place-items-center !rounded-full border-2 border-forest p-0 text-forest transition-colors hover:bg-forest hover:text-bu-lime [&_svg]:size-5"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => go(1)}
            aria-label="Další fotka"
            className="bu-hover-lift group grid size-12 place-items-center !rounded-full border-2 border-forest-deep bg-bu-lime p-0 text-forest transition-colors hover:bg-ember hover:text-forest-deep [&_svg]:size-5"
          >
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
          </Button>
        </div>
      </div>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              go(-1);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              go(1);
            }
          }}
          className="boostup-v2 w-[calc(100%-2rem)] max-w-2xl rounded-card border-2 border-forest bg-bu-cream p-4 text-forest-deep sm:p-6"
        >
          <DialogTitle className="sr-only">
            BoostUp v akci — fotka {i + 1} z {n}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Náhled fotografie z komunity BoostUp. Šipkami můžete listovat mezi fotkami.
          </DialogDescription>
          <div className="mt-2 flex flex-col items-center gap-4">
            <img
              src={BOOSTUP_GALLERY_PHOTOS[i]}
              alt={`BoostUp fotka ${i + 1} z ${n}`}
              className="max-h-[72dvh] w-auto rounded-card border-2 border-forest object-contain"
            />
            <div className="flex w-full items-center justify-between pt-1">
              <span className="font-semibold tabular-nums tracking-widest text-forest-deep/85">
                {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              </span>
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Předchozí fotka v náhledu"
                  className="grid size-10 place-items-center !rounded-full border-2 border-forest p-0 text-forest hover:bg-forest hover:text-bu-lime"
                >
                  <ArrowLeft className="size-5" />
                </Button>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Další fotka v náhledu"
                  className="grid size-10 place-items-center !rounded-full border-2 border-forest-deep bg-bu-lime p-0 text-forest hover:bg-ember hover:text-forest-deep"
                >
                  <ArrowRight className="size-5" />
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
