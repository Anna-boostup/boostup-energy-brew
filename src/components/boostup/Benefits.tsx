import { ArrowUpRight, Leaf } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BOOSTUP_FLAVORS } from "@/lib/boostup-products";

const SKETCH_URL = "/boostup/bottle-sketch-light.png";

const MOMENTS = [
  {
    image: "/boostup/moment-1.webp",
    title: "Zkouškové",
    quote: "„Před zkouškou potřebuju vydržet u učení, ne jen přečíst první kapitolu.“",
    who: "studentka, Brno",
  },
  {
    image: "/boostup/moment-2.webp",
    title: "Kreativní blok",
    quote: "„Když dodělávám návrh pro klienta, chci mít hlavu čistou až do posledního exportu.“",
    who: "grafička",
  },
  {
    image: "/boostup/moment-3.webp",
    title: "Den D",
    quote: "„Pitch před investory. Potřeboval jsem být v klidu a zároveň ve střehu.“",
    who: "zakladatel startupu",
  },
  {
    image: "/boostup/moment-4.webp",
    title: "Deadline",
    quote: "„Sprint končí v pátek. Shot si dávám místo třetího kafe.“",
    who: "vývojář",
  },
];

const LAYERS = [
  {
    title: "Stimulanty",
    note: "Kofein · L-theanin · Taurin · N-acetyl-L-tyrosin",
    details:
      "Podle etikety obsahuje jeden 60ml shot 180 mg kofeinu, 100 mg L-theaninu, 500 mg taurinu a 500 mg N-acetyl-L-tyrosinu.",
    ingredients: [
      "Kofein (bezvodý) · 180 mg",
      "L-theanin · 100 mg",
      "Taurin · 500 mg",
      "N-acetyl-L-tyrosin · 500 mg",
    ],
  },
  {
    title: "Adaptogeny",
    note: "Rhodiola · Cordyceps · Lion’s Mane",
    details: "Rostlinné a houbové složky podle aktuální receptury. Jeden 60ml shot obsahuje:",
    ingredients: [
      "Rhodiola rosea extrakt 10:1 · 20 mg",
      "Cordyceps BIO · 100 mg",
      "Lion’s Mane · 250 mg",
    ],
  },
  {
    title: "Vitamíny",
    note: "Vitamíny B vč. niacinu · vitamín C · cholin · koenzym Q10",
    details:
      "Vitamín C přispívá k normální funkci imunitního systému. Vitamíny B2, B3, B5, B6, B9, B12 a C přispívají ke snížení míry únavy a vyčerpání. Doplňují je cholin a koenzym Q10. Množství v jednom 60ml shotu:",
    ingredients: [
      "Vitamin B1 · 1,4 mg",
      "Vitamin B2 · 1,3 mg",
      "Niacin (B3) · 4,7 mg NE",
      "Kyselina pantothenová (B5) · 2,1 mg",
      "Vitamin B6 · 1,5 mg",
      "Kyselina listová (B9) · 67,6 µg",
      "Vitamin B12 · 2,3 µg",
      "Vitamin C · 300 mg",
      "Cholin L-bitartrát · 200 mg",
      "Koenzym Q10 · 40 mg",
    ],
  },
  {
    title: "Minerály",
    note: "Hořčík",
    details:
      "Minerální vrstvu tvoří hořčík ve formě magnesium bisglycinátu (11 % referenční hodnoty příjmu v jednom 60ml shotu).",
    ingredients: ["Hořčík · 40 mg"],
  },
] as const;

function LayerCard({
  layer,
  onOpen,
}: {
  layer: (typeof LAYERS)[number];
  onOpen: (el: HTMLButtonElement) => void;
}) {
  return (
    <div className="relative z-10 flex min-h-[170px] flex-col rounded-card border-2 border-forest bg-bu-cream p-4 lg:min-h-[190px]">
      <div className="flex items-start justify-between gap-3">
        <Leaf aria-hidden className="size-4 text-forest" />
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={`Více o vrstvě ${layer.title}`}
          title={`Více o vrstvě ${layer.title}`}
          onClick={(event) => onOpen(event.currentTarget)}
          className="size-10 shrink-0 !rounded-full border-2 border-forest-deep bg-bu-lime text-forest shadow-none hover:bg-ember hover:text-bu-cream"
        >
          <ArrowUpRight className="size-3.5" />
        </Button>
      </div>
      <h3 className="title-card mt-5 border-b border-forest/60 pb-2">{layer.title}</h3>
      <p className="mt-3 text-base leading-snug text-forest-deep/90">{layer.note}</p>
    </div>
  );
}

export function Benefits() {
  const bottle = BOOSTUP_FLAVORS.find((flavor) => flavor.id === "berry");
  const [activeLayer, setActiveLayer] = useState<(typeof LAYERS)[number] | null>(null);
  const layerTrigger = useRef<HTMLButtonElement | null>(null);
  const open = (l: (typeof LAYERS)[number]) => (el: HTMLButtonElement) => {
    layerTrigger.current = el;
    setActiveLayer(l);
  };

  return (
    <section className="relative bg-bu-cream text-forest">
      <div id="kdy" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-14 lg:px-8 lg:py-20">
        <h2 className="display-md text-forest">
          Ne víc kofeinu.
          <br />
          <span className="relative inline-block">
            Lepší průběh.
            <svg
              aria-hidden
              viewBox="0 0 400 20"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -bottom-[0.25em] left-[20%] h-[0.2em] w-[85%] text-bu-lime"
              fill="none"
            >
              <path
                d="M3 12C90 6 220 4 397 9"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h2>
        <p className="mt-7 max-w-md text-lg text-forest-deep/80">
          Funkční 60ml shot pro chvíle, kdy chceš zůstat v tempu a dokončit, co máš rozdělané.
        </p>
        <p className="mt-6 text-sm text-forest-deep/80">Ilustrační situace · ukázkové citace</p>
        <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MOMENTS.map((m, k) => (
            <li key={m.title} className="min-w-0">
              {k === 0 ? (
                <figure className="relative flex min-h-[340px] flex-col justify-end pb-3 lg:min-h-[370px]">
                  <img
                    src={m.image}
                    alt="Ilustrační fotografie ke zkouškovému období"
                    loading="lazy"
                    className="absolute inset-x-0 top-0 h-[290px] w-full rounded-card border-2 border-forest object-cover lg:h-[310px]"
                  />
                  <figcaption className="relative ml-4 rounded-card bg-bu-lime p-4">
                    <h3 className="title-card text-forest">{m.title}</h3>
                    <p className="mt-3 text-base font-semibold leading-snug text-forest-deep">
                      {m.quote}
                    </p>
                    <p className="mt-3 text-sm text-forest-deep/85">— {m.who}</p>
                  </figcaption>
                </figure>
              ) : (
                <div className="flex h-full min-h-[280px] flex-col rounded-card border-2 border-forest bg-bu-cream p-5 lg:min-h-[370px]">
                  <span className="text-sm font-semibold text-forest-deep/80">
                    0{k + 1} · Kdy sáhnout po shotu
                  </span>
                  <h3 className="title-card mt-6 text-forest">{m.title}</h3>
                  <p className="mt-auto pt-8 text-base font-semibold leading-snug text-forest-deep">
                    {m.quote}
                  </p>
                  <p className="mt-3 text-sm text-forest-deep/80">— {m.who}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Čtyři vrstvy — složení v kostce */}
      <div id="slozeni" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 pt-6 lg:px-8">
        <h2 className="display-md text-forest">
          Čtyři vrstvy.
          <br />
          Jeden shot.
        </h2>
        <p className="mt-6 max-w-2xl text-base font-semibold leading-snug text-forest">
          Síla je v synergii — čtyři vrstvy, které spolu dávají smysl.
        </p>
        <div className="mt-10 grid items-center gap-6 md:grid-cols-[1fr_1.1fr_1fr] lg:gap-8">
          <div className="grid gap-4 md:grid-rows-2">
            <LayerCard layer={LAYERS[0]} onOpen={open(LAYERS[0])} />
            <LayerCard layer={LAYERS[2]} onOpen={open(LAYERS[2])} />
          </div>
          <div className="relative order-first mx-auto aspect-[507/681] w-full max-w-[340px] md:order-none lg:max-w-[400px]">
            <div
              aria-hidden
              className="absolute left-[50.9%] top-[47%] aspect-square w-[82.8%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-bu-lime/45 [clip-path:inset(0_0_0_51.7%)]"
            />
            <img
              src={SKETCH_URL}
              alt=""
              aria-hidden
              className="absolute inset-0 size-full [clip-path:inset(0_47.7%_0_0)]"
            />
            {bottle && (
              <img
                src={bottle.image}
                alt={`Lahvička BoostUp ${bottle.name} — napůl technický náčrt, napůl skutečná lahvička`}
                className="absolute left-[52.3%] top-[11.97%] h-[77.28%] w-auto max-w-none -translate-x-1/2 [clip-path:inset(0_0_0_50%)]"
              />
            )}
            <span
              aria-hidden
              className="absolute -inset-y-4 left-[52.3%] w-[2px] -translate-x-1/2 bg-forest"
            />
          </div>
          <div className="grid gap-4 md:grid-rows-2">
            <LayerCard layer={LAYERS[1]} onOpen={open(LAYERS[1])} />
            <LayerCard layer={LAYERS[3]} onOpen={open(LAYERS[3])} />
          </div>
        </div>
      </div>

      <Dialog
        open={activeLayer !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setActiveLayer(null);
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            layerTrigger.current?.focus({ preventScroll: true });
          }}
          className="boostup-v2 max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-card border-2 border-forest bg-bu-cream text-forest"
        >
          {activeLayer && (
            <>
              <DialogHeader>
                <Leaf aria-hidden className="mb-3 size-6 text-forest" />
                <DialogTitle className="text-2xl font-extrabold leading-tight tracking-normal text-forest">
                  {activeLayer.title}
                </DialogTitle>
                <DialogDescription className="pt-2 text-base text-forest-deep/70">
                  {activeLayer.note}
                </DialogDescription>
              </DialogHeader>
              <p className="text-sm leading-relaxed">{activeLayer.details}</p>
              <ul className="space-y-2 border-t border-forest/20 pt-4">
                {activeLayer.ingredients.map((ingredient) => (
                  <li key={ingredient} className="flex items-center gap-2 text-sm">
                    <Leaf aria-hidden className="size-3 text-forest/60" />
                    {ingredient}
                  </li>
                ))}
              </ul>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
