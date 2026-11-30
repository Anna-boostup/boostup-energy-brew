import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BOOSTUP_PACKS,
  DEFAULT_BOOSTUP_FLAVOR,
  formatCzk,
  getPackBasePrice,
  unitPrice,
  type BoostupFlavorId,
} from "@/lib/boostup-products";
import { useCart } from "@/context/CartContext";
import { useContent } from "@/context/ContentContext";
import { useInventory } from "@/context/InventoryContext";
import { LabelDialog } from "./LabelDialog";
import { cn } from "@/lib/utils";

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function FlavorShop({ onAddedToCart }: { onAddedToCart: () => void }) {
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [mix, setMix] = useState(false);
  const [packId, setPackId] = useState<"p3" | "p12" | "p21">("p12");
  const [subscription, setSubscription] = useState(false);
  const [qty, setQty] = useState(1);
  const [mixCounts, setMixCounts] = useState<Record<string, number>>({});
  const reducedMotion = useReducedMotion();

  const { addToCart } = useCart();
  const { content } = useContent();
  const { flavors, products, getStock } = useInventory();

  const safeIdx = flavors.length > 0 ? idx % flavors.length : 0;
  const flavor = flavors[safeIdx] ?? flavors[0] ?? DEFAULT_BOOSTUP_FLAVOR;
  const pack = BOOSTUP_PACKS.find((p) => p.id === packId) ?? BOOSTUP_PACKS[1];
  const basePackPrice = getPackBasePrice(pack, content?.pricing);
  const effectivePrice = unitPrice(basePackPrice, subscription);
  const mixTotal = flavors.reduce((sum, f) => sum + (mixCounts[f.id] ?? 0), 0);
  const mixReady = !mix || mixTotal === pack.count;

  const spread = (count: number) => {
    const len = Math.max(1, flavors.length);
    const base = Math.floor(count / len);
    let rest = count - base * len;
    setMixCounts(
      Object.fromEntries(flavors.map((f) => [f.id, base + (rest-- > 0 ? 1 : 0)]))
    );
  };

  const bump = (id: string, d: number) =>
    setMixCounts((m) => {
      const cur = m[id] ?? 0;
      if (d > 0 && mixTotal >= pack.count) return m;
      return { ...m, [id]: Math.max(0, cur + d) };
    });

  const go = (next: number) => {
    if (flavors.length === 0) return;
    const n = (next + flavors.length) % flavors.length;
    if (n === safeIdx) return;
    setMix(false);
    setDir(next > safeIdx || (safeIdx === flavors.length - 1 && n === 0) ? 1 : -1);
    setIdx(n);
  };

  // Optional inventory check when the new SKUs are registered in Supabase `inventory`
  const isOutOfStock = (() => {
    if (!mixReady) return false;
    if (mix) {
      return flavors.some((f) => {
        const needed = (mixCounts[f.id] ?? 0) * qty;
        if (needed <= 0) return false;
        const row = products.find((p) => p.sku === f.id);
        if (!row) return false;
        return row.is_active === false || getStock(f.id) < needed;
      });
    }
    const row = products.find((p) => p.sku === flavor.id);
    if (!row) return false;
    return row.is_active === false || getStock(flavor.id) < pack.count * qty;
  })();

  const salesDisabled = content?.isSalesEnabled === false;

  const handleAdd = () => {
    if (!mixReady || isOutOfStock || salesDisabled) return;

    const cleanMix: Partial<Record<BoostupFlavorId, number>> = {};
    if (mix) {
      flavors.forEach((f) => {
        const c = mixCounts[f.id] ?? 0;
        if (c > 0) cleanMix[f.id] = c;
      });
    }

    const mixSuffix = mix
      ? "-" + flavors.map((f) => `${f.id}${mixCounts[f.id] ?? 0}`).join("-")
      : "";

    addToCart({
      id: mix ? `mix-${pack.count}${mixSuffix}` : `${flavor.id}-${pack.count}`,
      name: mix
        ? `BoostUp ${pack.count}x Pack (MIX)`
        : `BoostUp ${pack.count}x Pack (${flavor.name})`,
      price: basePackPrice,
      quantity: qty,
      flavor: mix ? "MIX" : flavor.id,
      pack: pack.count,
      flavorMode: mix ? "mix" : "single",
      image: mix ? "/boostup/boostup-four-bottles-cropped.png" : flavor.image,
      mixConfiguration: mix ? cleanMix : undefined,
      subscriptionInterval: subscription ? "monthly" : undefined,
    });

    onAddedToCart();
  };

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
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={flavor.id}
                src={flavor.image}
                alt={`BoostUp Pure Shot ${flavor.name}`}
                initial={
                  reducedMotion ? false : { x: `${80 * dir}%`, rotate: 18 * dir, opacity: 0, scale: 0.9 }
                }
                animate={{ x: "0%", rotate: 0, opacity: 1, scale: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { x: `${-80 * dir}%`, rotate: -18 * dir, opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.65, ease: EXPO_OUT }}
                className="bottle-shadow relative h-[380px] object-contain lg:h-[min(520px,64vh)]"
              />
            </AnimatePresence>
            <button
              type="button"
              onClick={() => go(safeIdx - 1)}
              aria-label="Předchozí příchuť"
              className="absolute left-0 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border-2 border-current transition hover:bg-flavor-fg hover:text-flavor-bg"
            >
              <ArrowLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(safeIdx + 1)}
              aria-label="Další příchuť"
              className="absolute right-0 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border-2 border-current transition hover:bg-flavor-fg hover:text-flavor-bg"
            >
              <ArrowRight className="size-5" />
            </button>
          </div>

          {/* Info + configurator */}
          <div id="koupit" className="scroll-mt-24 lg:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mix ? "mix" : flavor.id}
                initial={reducedMotion ? false : { y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { y: -20, opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: EXPO_OUT }}
              >
                <h2 className="display-md">{mix ? "Mix příchutí" : flavor.name}</h2>
                <p className="mt-1 text-lg font-semibold opacity-80">
                  {mix ? "Namíchej si vlastní kombinaci" : flavor.subtitleCz}
                </p>
                <div className="mt-2">
                  <LabelDialog flavorId={flavor.id} />
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-4 rounded-card border-2 border-forest bg-bu-cream p-4 text-forest-deep md:p-5">
              <p className="text-lg font-extrabold text-forest">Příchuť:</p>
              <div role="tablist" aria-label="Příchutě" className="mt-2 flex flex-wrap gap-2">
                {flavors.map((f, i) => (
                  <Button
                    type="button"
                    variant="ghost"
                    key={f.id}
                    role="tab"
                    aria-selected={i === safeIdx && !mix}
                    onClick={() => go(i)}
                    className={cn(
                      "flex h-auto items-center gap-1.5 !rounded-card border-2 px-3 py-2 text-sm font-semibold text-forest-deep transition-all hover:bg-forest/10 hover:text-forest-deep",
                      i === safeIdx && !mix
                        ? "border-2 border-forest bg-forest/10"
                        : "border-forest/20 hover:border-forest/50"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-full"
                      style={{ background: f.id === "ginger" ? "var(--bu-forest)" : f.theme.bg }}
                    />
                    <span className="truncate">{f.name}</span>
                  </Button>
                ))}
              </div>
              <div className="mt-2 flex">
                <Button
                  type="button"
                  variant="ghost"
                  aria-pressed={mix}
                  onClick={() => {
                    if (!mix) spread(pack.count);
                    setMix((m) => !m);
                  }}
                  className={cn(
                    "flex h-auto items-center justify-center gap-1.5 !rounded-card border-2 px-3 py-2 text-sm font-semibold text-forest-deep transition-all hover:bg-forest/10 hover:text-forest-deep",
                    mix
                      ? "border-2 border-forest bg-forest/10"
                      : "border-forest/20 hover:border-forest/50"
                  )}
                >
                  {mix && <Check className="size-3" />} Mix příchutí
                </Button>
              </div>

              {mix && (
                <div className="mt-4 border-y-2 border-forest/20 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold uppercase tracking-normal">
                      Namíchej si vlastní mix
                    </p>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-sm font-bold",
                        mixReady ? "bg-forest text-bu-lime" : "bg-bu-cream text-ember"
                      )}
                    >
                      Vybráno: {mixTotal} / {pack.count} ks
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                    {flavors.map((f) => (
                      <div key={f.id} className="flex items-center justify-between gap-3 py-1">
                        <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                          <span
                            className="size-3 shrink-0 rounded-full"
                            style={{ background: f.theme.bg }}
                          />
                          <span className="truncate">{f.name}</span>
                        </span>
                        <span className="flex shrink-0 items-center rounded-full border-2 border-forest/30 bg-bu-cream p-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-9 !rounded-full text-forest-deep hover:bg-bu-lime"
                            aria-label={`Méně ${f.name}`}
                            disabled={!mixCounts[f.id]}
                            onClick={() => bump(f.id, -1)}
                          >
                            <Minus />
                          </Button>
                          <span
                            className="w-7 text-center text-sm font-bold tabular-nums"
                            aria-live="polite"
                          >
                            {mixCounts[f.id] ?? 0}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-9 !rounded-full text-forest-deep hover:bg-bu-lime"
                            aria-label={`Více ${f.name}`}
                            disabled={mixTotal >= pack.count}
                            onClick={() => bump(f.id, 1)}
                          >
                            <Plus />
                          </Button>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-5 text-lg font-extrabold text-forest">Balení:</p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-3">
                {BOOSTUP_PACKS.map((p) => {
                  const active = p.id === packId;
                  const pBase = getPackBasePrice(p, content?.pricing);
                  const pEffective = unitPrice(pBase, subscription);
                  const perShot = formatCzk(Math.round((pEffective / p.count) * 100) / 100);
                  return (
                    <Button
                      type="button"
                      variant="ghost"
                      key={p.id}
                      aria-pressed={active}
                      onClick={() => {
                        setPackId(p.id);
                        if (mix) spread(p.count);
                      }}
                      className={cn(
                        "relative grid h-auto grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 whitespace-normal !rounded-card border-2 px-5 py-5 text-left text-forest-deep transition-all hover:bg-forest/10 hover:text-forest-deep sm:flex sm:flex-col sm:justify-center sm:gap-1 sm:px-2 sm:py-4 sm:text-center",
                        active
                          ? "border-forest bg-forest/10"
                          : "border-forest/20 bg-bu-cream hover:border-forest/50"
                      )}
                    >
                      {p.freeShipping && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#C43B16] px-2 pt-1 pb-0.5 text-xs font-extrabold uppercase leading-tight tracking-normal text-bu-cream">
                          Doprava zdarma
                        </span>
                      )}
                      <span className="text-sm font-bold uppercase tracking-normal">{p.name}</span>
                      <span className="text-2xl font-extrabold leading-none">{p.count}×</span>
                      <span className="text-sm font-semibold">{formatCzk(pEffective)}</span>
                      <span
                        className={cn(
                          "mt-1 rounded-full px-2.5 py-0.5 text-sm font-bold",
                          active ? "bg-forest text-bu-lime" : "bg-forest/10 text-forest-deep/90"
                        )}
                      >
                        {perShot} / shot
                      </span>
                    </Button>
                  );
                })}
              </div>

              <p className="mt-5 text-lg font-extrabold text-forest">Možnosti nákupu:</p>
              <div
                role="radiogroup"
                aria-label="Možnosti nákupu"
                className="mt-2 grid grid-cols-2 gap-2 text-sm font-semibold"
              >
                {[
                  { v: false, l: "Jednorázově", testId: "purchase-type-onetime" },
                  { v: true, l: "Předplatné", testId: "purchase-type-subscription" },
                ].map((o) => {
                  const on = subscription === o.v;
                  return (
                    <Button
                      type="button"
                      variant="ghost"
                      key={o.l}
                      data-testid={o.testId}
                      role="radio"
                      aria-checked={on}
                      onClick={() => setSubscription(o.v)}
                      className={cn(
                        "flex h-auto flex-wrap items-center justify-start gap-2 whitespace-normal !rounded-card border-2 px-3 py-3 text-left text-forest-deep transition hover:bg-forest/10 hover:text-forest-deep",
                        on
                          ? "border-2 border-forest bg-forest/10"
                          : "border-forest/20 hover:border-forest/50"
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-4 shrink-0 place-items-center rounded-full border",
                          on ? "border-forest" : "border-forest/30"
                        )}
                      >
                        {on && <span className="size-2 rounded-full bg-forest" />}
                      </span>
                      {o.l}
                      {o.v && (
                        <span className="rounded-full bg-bu-lime px-2 py-0.5 text-sm font-bold text-forest-deep">
                          sleva −10 %
                        </span>
                      )}
                    </Button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="flex shrink-0 items-center gap-1 rounded-full border-2 border-forest/30 p-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-10 !rounded-full text-forest-deep hover:bg-bu-lime"
                    aria-label="Méně"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                  >
                    <Minus />
                  </Button>
                  <span className="w-6 text-center font-bold" aria-live="polite">
                    {qty}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-10 !rounded-full text-forest-deep hover:bg-bu-lime"
                    aria-label="Více"
                    onClick={() => setQty((q) => q + 1)}
                  >
                    <Plus />
                  </Button>
                </div>
                <Button
                  data-testid="add-to-cart-hero-btn"
                  type="button"
                  variant="bu-lime"
                  size="lg"
                  className="min-w-[200px] flex-1"
                  disabled={!mixReady || isOutOfStock || salesDisabled}
                  onClick={handleAdd}
                >
                  {salesDisabled ? (
                    "Prodej pozastaven"
                  ) : isOutOfStock ? (
                    "Vyprodáno"
                  ) : mixReady ? (
                    <>
                      Do košíku · {formatCzk(effectivePrice * qty)} <ArrowRight />
                    </>
                  ) : (
                    `Doplň ještě ${pack.count - mixTotal} ks`
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
