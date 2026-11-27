import { Link } from "@tanstack/react-router";
import type { FlavorId } from "@/lib/products";
import { ArrowRight, Minus, Plus, ShoppingBag, Truck, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { lineTotal, useCart, type CartLine } from "@/lib/cart";
import { FLAVORS, PACKS, formatCzk, getFlavor } from "@/lib/products";
import { FREE_SHIPPING_FROM, hasFreeShipping, remainingForFreeShipping } from "@/lib/shipping";

export function CartLineCard({ line, compact = false }: { line: CartLine; compact?: boolean }) {
  const { setQty, remove } = useCart();
  const pack = PACKS.find((p) => p.id === line.packId)!;
  const fl = line.flavor === "mix" ? null : getFlavor(line.flavor);
  return (
    <div className="flex gap-4 rounded-card border-2 border-forest bg-cream p-3">
      <div className="flex h-24 w-16 shrink-0 items-end justify-center rounded-[14px] bg-lime/40">
        {fl ? (
          <img src={fl.image} alt={fl.name} className="h-20 object-contain" />
        ) : (
          <div className="flex -space-x-3">
            {FLAVORS.slice(0, 3).map((f) => <img key={f.id} src={f.image} alt="" className="h-14 object-contain" />)}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="title-card !text-base text-forest">{fl ? fl.name : "Mix příchutí"}</p>
            <p className="text-sm text-forest-deep/75">
              {pack.name} · {pack.count}× 60 ml{line.subscription ? " · předplatné −10 %" : ""}
            </p>
            {line.mix && (
              <p className="text-sm text-forest-deep/75">
                {FLAVORS.filter((f) => line.mix?.[f.id as FlavorId]).map((f) => `${line.mix?.[f.id as FlavorId]}× ${f.name}`).join(" · ")}
              </p>
            )}
          </div>
          {!compact && (
            <button onClick={() => remove(line.key)} aria-label="Odebrat" className="grid size-8 shrink-0 place-items-center rounded-full text-forest-deep/70 transition-colors hover:bg-ember hover:text-cream">
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          {compact ? (
            <span className="text-sm font-semibold text-forest-deep/75">{line.qty}× balení</span>
          ) : (
            <div className="flex items-center gap-1 rounded-[10px] border-2 border-forest/20 px-1">
              <button className="p-1.5" aria-label="Méně" onClick={() => setQty(line.key, line.qty - 1)}><Minus className="size-3.5" /></button>
              <span className="w-5 text-center text-sm font-bold">{line.qty}</span>
              <button className="p-1.5" aria-label="Více" onClick={() => setQty(line.key, line.qty + 1)}><Plus className="size-3.5" /></button>
            </div>
          )}
          <span className="text-base font-extrabold text-forest">{formatCzk(lineTotal(line))}</span>
        </div>
      </div>
    </div>
  );
}

export function FreeShippingBar({ total, packIds }: { total: number; packIds: string[] }) {
  const free = hasFreeShipping(total, packIds);
  const pct = free ? 100 : Math.min(100, (total / FREE_SHIPPING_FROM) * 100);
  return (
    <div className="rounded-card border-2 border-forest bg-lime/40 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
        <Truck className="size-4 shrink-0" />
        {free ? "Máš dopravu zdarma." : `Do dopravy zdarma ti chybí ${formatCzk(remainingForFreeShipping(total))}.`}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream">
        <div className="h-full rounded-full bg-forest transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { lines, open, setOpen, total, count } = useCart();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="flex w-full flex-col border-l-2 border-forest bg-cream p-0 text-forest-deep sm:max-w-md">
        <div className="flex items-end justify-between border-b-2 border-forest px-6 pb-5 pt-8">
          <div>
            <SheetTitle className="display-md text-forest">Košík</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-forest-deep/75">{count === 0 ? "Zatím tu nic není" : `${count} ${count === 1 ? "balení" : "balení"} v košíku`}</SheetDescription>
          </div>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {lines.length === 0 ? (
            <div className="flex flex-col items-center rounded-card border-2 border-dashed border-forest/40 px-6 py-12 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-lime text-forest"><ShoppingBag className="size-6" /></span>
              <p className="mt-4 title-card text-forest">Košík je prázdný</p>
              <p className="mt-2 text-base text-forest-deep/75">Vyber si příchuť a balení v kalkulačce.</p>
              <Button asChild variant="lime" size="lg" className="mt-6" onClick={() => setOpen(false)}>
                <a href="/#koupit">Vybrat BoostUp <ArrowRight /></a>
              </Button>
            </div>
          ) : (
            <>
              <FreeShippingBar total={total} packIds={lines.map((l) => l.packId)} />
              {lines.map((l) => <CartLineCard key={l.key} line={l} />)}
            </>
          )}
        </div>
        {lines.length > 0 && (
          <div className="space-y-4 border-t-2 border-forest p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-bold uppercase tracking-[0.1em] text-forest-deep/75">Mezisoučet</span>
              <span className="text-2xl font-extrabold text-forest">{formatCzk(total)}</span>
            </div>
            <Button asChild variant="forest" size="xl" className="w-full" onClick={() => setOpen(false)}>
              <Link to="/pokladna">Pokračovat k pokladně <ArrowRight /></Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
