import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, Check, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_FLAVOR, FLAVORS, PACKS, formatCzk, unitPrice, type FlavorId } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { LabelDialog } from "./LabelDialog";
import { cn } from "@/lib/utils";

const CZ: Record<string, string> = {
  ginger: "Jablko + zázvor",
  apple: "Jablko + skořice",
  currant: "Černý rybíz",
  berry: "Malina",
};

export function FlavorShop() {
  const [idx, setIdx] = useState(0);
  const [mix, setMix] = useState(false);
  const [packId, setPackId] = useState("p12");
  const [subscription, setSubscription] = useState(false);
  const [qty, setQty] = useState(1);
  const busy = useRef(false);
  const bottle = useRef<HTMLImageElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const dir = useRef(1);
  const first = useRef(true);
  const { add } = useCart();
  const [mixCounts, setMixCounts] = useState<Record<string, number>>({});

  const flavor = FLAVORS[idx] ?? DEFAULT_FLAVOR;
  const pack = PACKS.find((p) => p.id === packId)!;
  const price = unitPrice(pack, subscription);
  const mixTotal = Object.values(mixCounts).reduce((a, b) => a + b, 0);
  const mixReady = !mix || mixTotal === pack.count;
  const spread = (count: number) => {
    const base = Math.floor(count / FLAVORS.length);
    let rest = count - base * FLAVORS.length;
    setMixCounts(Object.fromEntries(FLAVORS.map((f) => [f.id, base + (rest-- > 0 ? 1 : 0)])));
  };
  const bump = (id: string, d: number) =>
    setMixCounts((m) => {
      const cur = m[id] ?? 0;
      if (d > 0 && mixTotal >= pack.count) return m;
      return { ...m, [id]: Math.max(0, cur + d) };
    });
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const go = (next: number) => {
    const n = (next + FLAVORS.length) % FLAVORS.length;
    if (n === idx || busy.current) return;
    setMix(false);
    dir.current = next > idx || (idx === FLAVORS.length - 1 && n === 0) ? 1 : -1;
    if (reduced()) return setIdx(n);
    busy.current = true;
    const d = dir.current;
    gsap
      .timeline({ onComplete: () => setIdx(n) })
      .to(bottle.current, { xPercent: -80 * d, rotate: -18 * d, opacity: 0, duration: 0.4, ease: "power3.in" }, 0)
      .to(title.current, { y: -40, opacity: 0, duration: 0.3, ease: "power2.in" }, 0);
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const d = dir.current;
    gsap
      .timeline({ onComplete: () => void (busy.current = false) })
      .fromTo(
        bottle.current,
        { xPercent: 80 * d, rotate: 18 * d, opacity: 0, scale: 0.9 },
        { xPercent: 0, rotate: 0, opacity: 1, scale: 1, duration: 0.9, ease: "expo.out" },
      )
      .fromTo(title.current, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out" }, 0.1);
  }, [idx]);

  const style = {
    "--flavor-bg": flavor.theme.bg,
    "--flavor-fg": flavor.theme.fg,
    "--flavor-accent": flavor.theme.accent,
  } as CSSProperties;

  return (
    <section id="prichute" style={style} className="flavor-surface relative overflow-hidden">
      <div className="relative mx-auto max-w-7xl px-5 pb-10 pt-12 lg:px-8">
        <div className="mt-4 grid items-center gap-8 lg:grid-cols-12">
          {/* Stage */}
          <div className="relative flex min-h-[420px] items-center justify-center lg:col-span-5 lg:min-h-[min(560px,70vh)]">
            <div className="absolute aspect-square w-[85%] max-w-[480px] rounded-full bg-flavor-accent opacity-90 transition-colors duration-700" />
            <div className="absolute aspect-square w-[105%] max-w-[600px] rounded-full border-2 border-dashed border-current opacity-20" />
            <img
              ref={bottle}
              src={flavor.image}
              alt={`BoostUp Pure Shot ${flavor.name}`}
              className="bottle-shadow relative h-[380px] object-contain lg:h-[min(520px,64vh)]"
            />
            <button
              onClick={() => go(idx - 1)}
              aria-label="Předchozí příchuť"
              className="absolute left-0 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border-2 border-current transition hover:bg-flavor-fg hover:text-flavor-bg"
            >
              <ArrowLeft className="size-5" />
            </button>
            <button
              onClick={() => go(idx + 1)}
              aria-label="Další příchuť"
              className="absolute right-0 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border-2 border-current transition hover:bg-flavor-fg hover:text-flavor-bg"
            >
              <ArrowRight className="size-5" />
            </button>
          </div>

          {/* Info + configurator */}
          <div id="koupit" className="scroll-mt-24 lg:col-span-7">
            <div ref={title}>
              <h3 className="display-md">{mix ? "Mix příchutí" : flavor.name}</h3>
              <p className="mt-1 text-lg font-semibold opacity-80">{mix ? "Namíchej si vlastní kombinaci" : CZ[flavor.id]}</p>
              <div className="mt-2"><LabelDialog flavorId={flavor.id} /></div>
            </div>

            <div className="mt-4 rounded-card border-2 border-forest bg-cream p-4 text-forest-deep md:p-5">
              <p className="text-lg font-extrabold text-forest">Příchuť:</p>
              <div role="tablist" aria-label="Příchutě" className="mt-2 flex flex-wrap gap-2">
                {FLAVORS.map((f, i) => (
                  <Button
                    variant="ghost"
                    key={f.id}
                    role="tab"
                    aria-selected={i === idx && !mix}
                    onClick={() => go(i)}
                    className={cn(
                      "flex h-auto items-center gap-1.5 rounded-full border-2 px-3 py-2 text-sm font-semibold transition-all hover:bg-forest/10",
                      i === idx && !mix ? "border-2 border-forest bg-forest/10" : "border-forest/20 hover:border-forest/50",
                    )}
                  >
                    <span className="size-3 shrink-0 rounded-full ring-2 ring-current/20" style={{ background: f.id === "ginger" ? "var(--forest)" : f.theme.bg }} />
                    <span className="truncate">{f.name}</span>
                  </Button>
                ))}
              </div>
              <div className="mt-2 flex">
                <Button
                  variant="ghost"
                  aria-pressed={mix}
                  onClick={() => { if (!mix) spread(pack.count); setMix((m) => !m); }}
                  className={cn(
                    "flex h-auto items-center justify-center gap-1.5 rounded-full border-2 px-3 py-2 text-sm font-semibold transition-all hover:bg-forest/10",
                    mix ? "border-2 border-forest bg-forest/10" : "border-forest/20 hover:border-forest/50",
                  )}
                >
                  {mix && <Check className="size-3" />} Mix příchutí
                </Button>
              </div>

              {mix && (
                <div className="mt-4 border-y-2 border-forest/20 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold uppercase tracking-normal">Namíchej si vlastní mix</p>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-bold", mixReady ? "bg-forest text-lime" : "bg-cream text-ember")}>
                      Vybráno: {mixTotal} / {pack.count} ks
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                    {FLAVORS.map((f) => (
                      <div key={f.id} className="flex items-center justify-between gap-3 py-1">
                        <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                          <span className="size-3 shrink-0 rounded-full" style={{ background: f.theme.bg }} />
                          <span className="truncate">{f.name}</span>
                        </span>
                        <span className="flex shrink-0 items-center rounded-full border-2 border-forest/30 bg-cream p-0.5">
                          <Button variant="ghost" size="icon" className="size-9 rounded-full hover:bg-lime" aria-label={`Méně ${f.name}`} disabled={!mixCounts[f.id]} onClick={() => bump(f.id, -1)}><Minus /></Button>
                          <span className="w-7 text-center text-sm font-bold tabular-nums" aria-live="polite">{mixCounts[f.id] ?? 0}</span>
                          <Button variant="ghost" size="icon" className="size-9 rounded-full hover:bg-lime" aria-label={`Více ${f.name}`} disabled={mixTotal >= pack.count} onClick={() => bump(f.id, 1)}><Plus /></Button>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-5 text-lg font-extrabold text-forest">Balení:</p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-3">
                {PACKS.map((p) => {
                  const active = p.id === packId;
                  const perShot = formatCzk(Math.round((unitPrice(p, subscription) / p.count) * 100) / 100);
                  return (
                    <Button
                      variant="ghost"
                      key={p.id}
                      aria-pressed={active}
                      onClick={() => { setPackId(p.id); if (mix) spread(p.count); }}
                      className={cn(
                        "relative grid h-auto grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 whitespace-normal rounded-card border-2 px-5 py-5 text-left text-forest-deep transition-all hover:bg-forest/10 sm:flex sm:flex-col sm:justify-center sm:gap-1 sm:px-2 sm:py-4 sm:text-center",
                        active ? "border-forest bg-forest/10" : "border-forest/20 bg-cream hover:border-forest/50",
                      )}
                    >
                      {p.freeShipping && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ember px-1.5 py-0.5 text-xs font-extrabold uppercase tracking-normal text-cream">
                          Doprava zdarma
                        </span>
                      )}
                      <span className="text-sm font-bold uppercase tracking-normal">{p.name}</span>
                      <span className="text-2xl font-extrabold leading-none">{p.count}×</span>
                      <span className="text-sm font-semibold">{formatCzk(unitPrice(p, subscription))}</span>
                      <span className={cn("mt-1 rounded-full px-2.5 py-0.5 text-sm font-bold", active ? "bg-forest text-lime" : "bg-forest/10 text-forest-deep/90")}>
                        {perShot} / shot
                      </span>
                    </Button>
                  );
                })}
              </div>

              <p className="mt-5 text-lg font-extrabold text-forest">Možnosti nákupu:</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm font-semibold">
                {[
                  { v: false, l: "Jednorázově" },
                  { v: true, l: "Předplatné" },
                ].map((o) => {
                  const on = subscription === o.v;
                  return (
                    <Button
                      variant="ghost"
                      key={o.l}
                      role="radio"
                      aria-checked={on}
                      onClick={() => setSubscription(o.v)}
                      className={cn("flex h-auto flex-wrap items-center justify-start gap-2 whitespace-normal rounded-card border-2 px-3 py-3 text-left transition hover:bg-forest/10", on ? "border-2 border-forest bg-forest/10" : "border-forest/20 hover:border-forest/50")}
                    >
                      <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border", on ? "border-forest" : "border-forest/30")}>
                        {on && <span className="size-2 rounded-full bg-forest" />}
                      </span>
                      {o.l}
                      {o.v && <span className="rounded-full bg-lime px-2 py-0.5 text-sm font-bold">sleva −10 %</span>}
                    </Button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="flex shrink-0 items-center gap-1 rounded-full border-2 border-forest/30 p-0.5">
                  <Button variant="ghost" size="icon" className="size-10 rounded-full" aria-label="Méně" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus /></Button>
                  <span className="w-6 text-center font-bold" aria-live="polite">
                    {qty}
                  </span>
                  <Button variant="ghost" size="icon" className="size-10 rounded-full" aria-label="Více" onClick={() => setQty((q) => q + 1)}><Plus /></Button>
                </div>
                <Button
                  variant="lime"
                  size="lg"
                  className="min-w-[200px] flex-1"
                  disabled={!mixReady}
                  onClick={() =>
                    add({
                      flavor: mix ? "mix" : (flavor.id as FlavorId),
                      packId,
                      subscription,
                      qty,
                      ...(mix ? { mix: { ...mixCounts } as Partial<Record<FlavorId, number>> } : {}),
                    })
                  }
                >
                  {mixReady ? <>Do košíku · {formatCzk(price * qty)} <ArrowRight /></> : `Doplň ještě ${pack.count - mixTotal} ks`}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
