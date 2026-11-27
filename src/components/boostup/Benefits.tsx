import { ArrowUpRight, Leaf } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FLAVORS } from "@/lib/products";
import sketch from "@/assets/bottle-sketch-light.png.asset.json";
import m1 from "@/assets/moment-1.webp.asset.json";
import m2 from "@/assets/moment-2.webp.asset.json";
import m3 from "@/assets/moment-3.webp.asset.json";
import m4 from "@/assets/moment-4.webp.asset.json";

// Situations for the photo-reveal tiles. Quotes are placeholders until real interview quotes arrive.
const MOMENTS = [
  { image: m1.url, title: "Zkouškové", quote: "„Před zkouškou potřebuju vydržet u učení, ne jen přečíst první kapitolu.“", who: "studentka, Brno" },
  { image: m2.url, title: "Kreativní blok", quote: "„Když dodělávám návrh pro klienta, chci mít hlavu čistou až do posledního exportu.“", who: "grafička" },
  { image: m3.url, title: "Den D", quote: "„Pitch před investory. Potřeboval jsem být v klidu a zároveň ve střehu.“", who: "zakladatel startupu" },
  { image: m4.url, title: "Deadline", quote: "„Sprint končí v pátek. Shot si dávám místo třetího kafe.“", who: "vývojář" },
];

// Ingredient groups from the product labels
const LAYERS = [
  { title: "Stimulanty", note: "Kofein · L-theanin · Taurin · N-acetyl-L-tyrosin", details: "Podle etikety obsahuje jeden 60ml shot 180 mg kofeinu, 100 mg L-theaninu, 500 mg taurinu a 500 mg N-acetyl-L-tyrosinu.", ingredients: ["Kofein (bezvodý) · 180 mg", "L-theanin · 100 mg", "Taurin · 500 mg", "N-acetyl-L-tyrosin · 500 mg"] },
  { title: "Adaptogeny", note: "Rhodiola · Cordyceps · Lion’s Mane", details: "Rostlinné a houbové složky podle aktuální receptury. Jeden 60ml shot obsahuje:", ingredients: ["Rhodiola rosea extrakt 10:1 · 20 mg", "Cordyceps BIO · 100 mg", "Lion’s Mane · 250 mg"] },
  { title: "Vitamíny", note: "Vitamíny B vč. niacinu · vitamín C · cholin · koenzym Q10", details: "Vitamín C přispívá k normální funkci imunitního systému. Vitamíny B2, B3, B5, B6, B9, B12 a C přispívají ke snížení míry únavy a vyčerpání. Doplňují je cholin a koenzym Q10. Množství v jednom 60ml shotu:", ingredients: ["Vitamin B1 · 1,4 mg", "Vitamin B2 · 1,3 mg", "Niacin (B3) · 4,7 mg NE", "Kyselina pantothenová (B5) · 2,1 mg", "Vitamin B6 · 1,5 mg", "Kyselina listová (B9) · 67,6 µg", "Vitamin B12 · 2,3 µg", "Vitamin C · 300 mg", "Cholin L-bitartrát · 200 mg", "Koenzym Q10 · 40 mg"] },
  { title: "Minerály", note: "Hořčík", details: "Minerální vrstvu tvoří hořčík ve formě magnesium bisglycinátu (11 % referenční hodnoty příjmu v jednom 60ml shotu).", ingredients: ["Hořčík · 40 mg"] },
];

function LayerCard({ layer, onOpen }: { layer: (typeof LAYERS)[number]; onOpen: (el: HTMLButtonElement) => void }) {
  return (
    <div className="relative z-10 flex min-h-[170px] flex-col rounded-card border-2 border-forest bg-cream p-4 lg:min-h-[190px]">
      <div className="flex items-start justify-between gap-3">
        <Leaf aria-hidden className="size-4 text-forest" />
        <Button variant="secondary" size="icon" aria-label={`Více o vrstvě ${layer.title}`} title={`Více o vrstvě ${layer.title}`} onClick={(event) => onOpen(event.currentTarget)} className="size-8 shrink-0 rounded-full bg-lime text-forest shadow-none">
          <ArrowUpRight className="size-3.5" />
        </Button>
      </div>
      <h3 className="mt-auto border-b border-forest/60 pb-2 pt-5 title-card">{layer.title}</h3>
      <p className="mt-2 min-h-8 text-base leading-relaxed text-forest-deep/90">{layer.note}</p>
    </div>
  );
}

export function Benefits() {
  const bottle = FLAVORS.find((flavor) => flavor.id === "berry");
  const [activeLayer, setActiveLayer] = useState<(typeof LAYERS)[number] | null>(null);
  const [revealed, setRevealed] = useState<number | null>(null);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const layerTrigger = useRef<HTMLButtonElement | null>(null);
  const open = (l: (typeof LAYERS)[number]) => (el: HTMLButtonElement) => { layerTrigger.current = el; setActiveLayer(l); };
  return (
    <section className="relative bg-cream text-forest">
      <div id="kdy" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-14 lg:px-8 lg:py-20">
        <h2 className="display-md text-forest">
          Ne víc kofeinu.<br /><span className="relative inline-block">Lepší průběh.
            <svg aria-hidden viewBox="0 0 400 20" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.25em] left-[20%] h-[0.2em] w-[85%] text-lime" fill="none"><path d="M3 12C90 6 220 4 397 9" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
          </span>
        </h2>
        <p className="mt-7 max-w-md text-lg text-forest-deep/80">Funkční 60ml shot pro chvíle, kdy chceš zůstat v tempu a dokončit, co máš rozdělané.</p>
        <ul className="mt-10 grid grid-cols-1 gap-10 pb-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {MOMENTS.map((m, k) => {
            const on = !desktop || revealed === k;
            return (
              <li key={m.title}>
                <button
                  type="button"
                  disabled={!desktop}
                  aria-pressed={on}
                  aria-label={`${m.title}: ${on ? "skrýt fotku" : "ukázat fotku"}`}
                  onClick={() => setRevealed(on ? null : k)}
                  onMouseEnter={() => desktop && setRevealed(k)}
                  onMouseLeave={() => desktop && setRevealed(null)}
                  className="group relative block aspect-[4/5] w-full text-left focus-visible:outline-none"
                >
                  <span className={`absolute inset-0 overflow-hidden rounded-card border-2 border-forest bg-cream transition-transform duration-500 ease-[var(--ease-brand)] ${on ? "-rotate-2" : ""}`}>
                    <img src={m.image} alt="" loading="lazy" className={`size-full object-cover transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0"}`} />
                  </span>
                  <span className={`absolute inset-0 flex flex-col p-5 transition-opacity duration-300 ${on ? "opacity-0" : "opacity-100"}`}>
                    <span className="text-sm font-bold uppercase tracking-[0.1em] text-forest/70">0{k + 1} · Kdy sáhnout po shotu</span>
                    <span className="mt-3 title-card text-forest">{m.title}</span>
                    <span className="mt-auto text-base font-semibold leading-snug text-forest-deep">{m.quote}</span>
                    <span className="mt-2 text-sm text-forest-deep/70">— {m.who}</span>
                  </span>
                  <span aria-hidden={!on} className={`absolute -bottom-6 left-4 right-2 rounded-card bg-lime lg:right-[-10px] p-4 transition-all duration-500 ease-[var(--ease-brand)] ${on ? "translate-y-0 rotate-3 opacity-100" : "pointer-events-none translate-y-6 rotate-0 opacity-0"}`}>
                    <span className="block title-card !text-base text-forest">{m.title}</span>
                    <span className="mt-1 block text-sm font-semibold leading-snug text-forest-deep">{m.quote}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Čtyři vrstvy — složení v kostce */}
      <div id="slozeni" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 pt-6 lg:px-8">
        <h2 className="display-md text-forest">Čtyři vrstvy.<br />Jeden shot.</h2>
        <p className="mt-6 inline-block rounded-full border-2 border-forest px-5 py-2 text-base font-semibold text-forest">Síla je v synergii — čtyři vrstvy, které spolu dávají smysl.</p>
        <div className="mt-10 grid items-center gap-6 md:grid-cols-[1fr_1.1fr_1fr] lg:gap-8">
          <div className="grid gap-4">
            <LayerCard layer={LAYERS[0]!} onOpen={open(LAYERS[0]!)} />
            <LayerCard layer={LAYERS[2]!} onOpen={open(LAYERS[2]!)} />
          </div>
          <div className="relative mx-auto aspect-[507/681] w-full max-w-[340px] lg:max-w-[400px]">
            <div aria-hidden className="absolute left-[50.9%] top-[47%] aspect-square w-[82.8%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime/45 [clip-path:inset(0_0_0_51.7%)]" />
            <img src={sketch.url} alt="" aria-hidden className="absolute inset-0 size-full [clip-path:inset(0_47.7%_0_0)]" />
            {bottle && <img src={bottle.image} alt={`Lahvička BoostUp ${bottle.name} — napůl technický náčrt, napůl skutečná lahvička`} className="absolute left-[52.3%] top-[11.97%] h-[77.28%] w-auto max-w-none -translate-x-1/2 [clip-path:inset(0_0_0_50%)]" />}
            <span aria-hidden className="absolute -inset-y-4 left-[52.3%] w-[2px] -translate-x-1/2 bg-forest" />
          </div>
          <div className="grid gap-4">
            <LayerCard layer={LAYERS[1]!} onOpen={open(LAYERS[1]!)} />
            <LayerCard layer={LAYERS[3]!} onOpen={open(LAYERS[3]!)} />
          </div>
        </div>
      </div>
      <Dialog open={activeLayer !== null} onOpenChange={(open) => { if (!open) setActiveLayer(null); }}>
        <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); layerTrigger.current?.focus({ preventScroll: true }); }} className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-card border-2 border-forest bg-cream text-forest">
          {activeLayer && <>
            <DialogHeader>
              <Leaf aria-hidden className="mb-3 size-6 text-forest" />
              <DialogTitle className="text-2xl font-extrabold leading-tight tracking-normal">{activeLayer.title}</DialogTitle>
              <DialogDescription className="pt-2 text-base text-forest-deep/70">{activeLayer.note}</DialogDescription>
            </DialogHeader>
            <p className="text-sm leading-relaxed">{activeLayer.details}</p>
            <ul className="space-y-2 border-t border-forest/20 pt-4">
              {activeLayer.ingredients.map((ingredient) => <li key={ingredient} className="flex items-center gap-2 text-sm"><Leaf aria-hidden className="size-3 text-forest/60" />{ingredient}</li>)}
            </ul>
          </>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
