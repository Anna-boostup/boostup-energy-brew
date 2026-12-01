import { ArrowUpRight, Leaf } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
const sketch = { url: "/boostup/boostup-nacrt-v2.webp" };
const m1 = { url: "/boostup/boostup-moment-desk.webp" };
const m2 = { url: "/boostup/boostup-moment-pile.webp" };
const m3 = { url: "/boostup/boostup-moment-outdoors.webp" };
const m4 = { url: "/boostup/boostup-moment-flavors.webp" };

// Illustrative situations. Quotes are placeholders until real interview quotes arrive.
const MOMENTS = [
  { image: m1.url, title: "Zkouškové", quote: "„Před zkouškou potřebuju vydržet u učení, ne jen přečíst první kapitolu.“", who: "studentka, Brno" },
  { image: m2.url, title: "Stabilní výkon", quote: "„I po několika hodinách u počítače potřebuju přemýšlet stejně kvalitně jako ráno.“", who: "projektová manažerka" },
  { image: m3.url, title: "Den D", quote: "„Pitch před investory. Potřeboval jsem být v klidu a zároveň ve střehu.“", who: "zakladatel startupu" },
  { image: m4.url, title: "Deadline", quote: "„Po obědě mě často čekají ty nejnáročnější úkoly. Shot si dávám místo třetího kafe.“", who: "vývojář" },
];

// Ingredient groups from the product labels
const LAYERS = [
  { title: "POVZBUZENÍ", note: "Kofein · taurin", details: "Podle etikety obsahuje jeden 60ml shot 180 mg kofeinu a 500 mg taurinu.", ingredients: ["Kofein (bezvodý) · 180 mg", "Taurin · 500 mg"] },
  { title: "SOUSTŘEDĚNÍ", note: "N-acetyl-L-tyrosin (NALT) · cholin · Lion’s Mane", details: "Podle etikety obsahuje jeden 60ml shot 500 mg N-acetyl-L-tyrosinu, 200 mg cholinu a 250 mg Lion’s Mane.", ingredients: ["N-acetyl-L-tyrosin · 500 mg", "Cholin L-bitartrát · 200 mg", "Lion’s Mane · 250 mg"] },
  { title: "ROVNOVÁHA", note: "Rhodiola · cordyceps", details: "Podle etikety obsahuje jeden 60ml shot 20 mg extraktu z rhodioly rosea 10:1 a 100 mg cordycepsu BIO.", ingredients: ["Rhodiola rosea extrakt 10:1 · 20 mg", "Cordyceps BIO · 100 mg"] },
  { title: "VÝŽIVA", note: "Koenzym Q10 · vitaminy B1, B2, B3, B5, B6, B9, B12 a C · hořčík", details: "Vitamín C přispívá k normální funkci imunitního systému. Vitamíny B2, B3, B5, B6, B9, B12 a C přispívají ke snížení míry únavy a vyčerpání. Doplňuje je koenzym Q10 a hořčík. Množství v jednom 60ml shotu:", ingredients: ["Vitamin B1 · 1,4 mg", "Vitamin B2 · 1,3 mg", "Niacin (B3) · 4,7 mg NE", "Kyselina pantothenová (B5) · 2,1 mg", "Vitamin B6 · 1,5 mg", "Kyselina listová (B9) · 67,6 µg", "Vitamin B12 · 2,3 µg", "Vitamin C · 300 mg", "Koenzym Q10 · 40 mg", "Hořčík · 40 mg"] },
 ] as const;

function LayerCard({ layer, onOpen }: { layer: (typeof LAYERS)[number]; onOpen: (el: HTMLButtonElement) => void }) {
  return (
    <div className="relative z-10 flex min-h-[170px] flex-col rounded-card border-2 border-forest bg-bu-cream p-4 lg:min-h-[190px]">
      <div className="flex items-start justify-between gap-3">
        <Leaf aria-hidden className="size-4 text-forest" />
        <Button variant="secondary" size="icon" aria-label={`Více o vrstvě ${layer.title}`} title={`Více o vrstvě ${layer.title}`} onClick={(event) => onOpen(event.currentTarget)} className="size-10 shrink-0 rounded-full border-2 border-forest-deep bg-bu-lime text-forest shadow-none">
          <ArrowUpRight className="size-3.5" />
        </Button>
      </div>
      <h3 className="mt-5 border-b border-forest/60 pb-2 title-card">{layer.title}</h3>
      <p className="mt-3 text-base leading-snug text-forest-deep/90">{layer.note}</p>
    </div>
  );
}

export function Benefits() {
  const [activeLayer, setActiveLayer] = useState<(typeof LAYERS)[number] | null>(null);
  const [pinnedMoment, setPinnedMoment] = useState<number | null>(1);
  const [hoveredMoment, setHoveredMoment] = useState<number | null>(null);
  const closedByClickRef = useRef<number | null>(null);
  const layerTrigger = useRef<HTMLButtonElement | null>(null);
  const open = (l: (typeof LAYERS)[number]) => (el: HTMLButtonElement) => { layerTrigger.current = el; setActiveLayer(l); };
  const revealedMoment = hoveredMoment !== null ? hoveredMoment : pinnedMoment;

  return (
    <section className="relative bg-bu-cream text-forest">
      <div id="kdy" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-14 lg:px-8 lg:py-20">
        <h2 className="display-md text-forest">
          Ne víc kofeinu.<br /><span className="relative inline-block">Lepší průběh.
            <svg aria-hidden viewBox="0 0 400 20" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.25em] left-[20%] h-[0.2em] w-[85%] text-bu-lime" fill="none"><path d="M3 12C90 6 220 4 397 9" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
          </span>
        </h2>
        <p className="mt-7 max-w-md md:max-w-3xl text-lg text-forest-deep/80">Vedle kofeinu hrají v receptuře roli i další složky: NALT (forma tyrosinu), cholin potřebný k tvorbě acetylcholinu a Lion’s Mane zkoumaný v souvislosti s kognicí. Recepturu jsme proto postavili na povzbuzení i potřebách mentálně náročných činností.</p>
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
          {MOMENTS.map((m, k) => {
            const isRevealed = revealedMoment === k;
            return (
              <li key={m.title} className="min-w-0">
                <figure
                  className="moment-tile relative isolate cursor-pointer select-none"
                  data-revealed={isRevealed ? "true" : undefined}
                  role="button"
                  tabIndex={0}
                  aria-label={m.title}
                  aria-expanded={isRevealed}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse" && closedByClickRef.current !== k) {
                      setHoveredMoment(k);
                    }
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") {
                      if (closedByClickRef.current === k) closedByClickRef.current = null;
                      setHoveredMoment((prev) => (prev === k ? null : prev));
                    }
                  }}
                  onClick={(event) => {
                    const nativeEvt = event.nativeEvent as PointerEvent;
                    const isMouse = typeof nativeEvt.pointerType === "string" ? nativeEvt.pointerType === "mouse" : true;
                    if (!isMouse) {
                      setHoveredMoment(null);
                      setPinnedMoment((prev) => (prev === k ? null : k));
                      return;
                    }
                    if (pinnedMoment === k) {
                      closedByClickRef.current = k;
                      setHoveredMoment(null);
                      setPinnedMoment(null);
                    } else {
                      closedByClickRef.current = null;
                      setPinnedMoment(k);
                      setHoveredMoment(k);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setHoveredMoment(null);
                      setPinnedMoment((prev) => (prev === k ? null : k));
                    }
                  }}
                >
                  <img src={m.image} alt={`Ilustrační fotografie: ${m.title}`} loading="lazy" decoding="async" className="moment-photo absolute inset-0 size-full rounded-card border-2 border-forest object-cover" />
                  <figcaption className="moment-cover relative flex h-full flex-col rounded-card border-2 border-forest bg-bu-cream p-5 text-forest">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] opacity-70"><span>0{k + 1}</span><span>Tvůj shot pro:</span></p>
                    <h3 className="mt-1 title-card">{m.title}</h3>
                    <p className="mt-auto pt-8 text-base font-semibold leading-snug text-forest-deep">{m.quote}</p>
                    <p className="mt-3 text-sm text-forest-deep/70">— {m.who}</p>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Čtyři vrstvy — složení v kostce */}
      <div id="slozeni" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 pt-6 lg:px-8">
        <h2 className="display-md text-forest">Čtyři vrstvy.<br />Síla v <span className="relative inline-block">synergii.
            <svg aria-hidden viewBox="0 0 400 20" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.25em] left-[20%] h-[0.2em] w-[85%] text-bu-lime" fill="none"><path d="M3 12C90 6 220 4 397 9" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
          </span></h2>
        <p className="mt-6 max-w-2xl text-lg text-forest-deep/80">Čtyři pilíře jedné komplexní receptury, ve které má složení stejnou váhu jako výsledný účinek.</p>
        <div className="mt-10 grid items-center gap-6 md:grid-cols-[1fr_1.1fr_1fr] lg:gap-8">
          {/* Na mobilu (jedno sloupcové skládání nad sebou) mají všechny mezery 24 px,
              aby rozestupy karet působily jednotně; od md výš zůstává původních 16 px. */}
          <div className="grid gap-6 md:grid-rows-2 md:gap-4">
            <LayerCard layer={LAYERS[0]} onOpen={open(LAYERS[0])} />
            <LayerCard layer={LAYERS[2]} onOpen={open(LAYERS[2])} />
          </div>
          <div className="order-first relative mx-auto aspect-[1084/1451] w-full max-w-[340px] md:order-none lg:max-w-[400px]">
            <img src={sketch.url} alt="Lahvička BoostUp — napůl technický náčrt, napůl skutečná lahvička" loading="lazy" decoding="async" className="absolute inset-0 size-full object-contain" />
          </div>
          <div className="grid gap-6 md:grid-rows-2 md:gap-4">
            <LayerCard layer={LAYERS[1]} onOpen={open(LAYERS[1])} />
            <LayerCard layer={LAYERS[3]} onOpen={open(LAYERS[3])} />
          </div>
        </div>
      </div>
      <Dialog open={activeLayer !== null} onOpenChange={(open) => { if (!open) setActiveLayer(null); }}>
        <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); layerTrigger.current?.focus({ preventScroll: true }); }} className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-card border-2 border-forest bg-bu-cream text-forest">
          {activeLayer && <>
            <DialogHeader>
              <Leaf aria-hidden className="mb-3 size-6 text-forest" />
              <DialogTitle className="text-2xl font-extrabold leading-tight tracking-normal">{activeLayer.title}</DialogTitle>
              <DialogDescription className="pt-2 text-base text-forest-deep/85">{activeLayer.note}</DialogDescription>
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
