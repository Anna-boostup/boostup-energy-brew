import { Link } from "react-router-dom";
import "@/styles/boostup-home.css";
import { ArrowRight, Minus, Plus, ShoppingBag, Truck, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useCart, type CartItem } from "@/context/CartContext";
import { useOptionalInventoryFlavors } from "@/context/InventoryContext";
import { useSubscriptionDiscount } from "@/hooks/useSubscriptionDiscount";
import {
  BOOSTUP_FREE_SHIPPING_FROM,
  BOOSTUP_PACKS,
  formatCzk,
  getBoostupFlavor,
  hasBoostupFreeShipping,
  remainingForBoostupFreeShipping,
} from "@/lib/boostup-products";

const LEGACY_NAMES: Record<string, string> = {
  lemon: "Lemon Blast",
  red: "Red Rush",
  silky: "Silky Leaf",
};

export function CartLineCard({
  item,
  compact = false,
}: {
  item: CartItem;
  compact?: boolean;
}) {
  const { updateQuantity, removeFromCart } = useCart();
  const flavors = useOptionalInventoryFlavors();
  const { pct: subDiscountPct } = useSubscriptionDiscount();
  const idKey = item.cartItemId || item.id;
  const packDef = BOOSTUP_PACKS.find((p) => p.count === item.pack);
  const fl =
    item.flavorMode === "mix" || !item.flavor ? undefined : getBoostupFlavor(item.flavor, flavors);

  const displayTitle =
    item.flavorMode === "mix"
      ? "Mix příchutí"
      : fl
        ? fl.name
        : item.name;

  const mixSummary = item.mixConfiguration
    ? Object.entries(item.mixConfiguration)
        .filter(([, count]) => (count ?? 0) > 0)
        .map(([key, count]) => {
          const bf = getBoostupFlavor(key, flavors);
          return `${count}× ${bf ? bf.name : (LEGACY_NAMES[key] ?? key)}`;
        })
        .join(" · ")
    : "";

  const unitPrice = item.subscriptionInterval
    ? Math.round(item.price * (1 - subDiscountPct / 100))
    : item.price;
  const linePrice = unitPrice * item.quantity;

  return (
    <div className="flex gap-4 rounded-card border-2 border-forest bg-bu-cream p-3 text-forest-deep">
      <div className="flex h-24 w-16 shrink-0 items-end justify-center rounded-[14px] bg-bu-lime/40 p-1">
        {fl ? (
          <img src={fl.image} alt={fl.name} className="h-20 object-contain" />
        ) : item.flavorMode === "mix" ? (
          <div className="flex -space-x-3">
            {flavors.slice(0, 3).map((f) => (
              <img key={f.id} src={f.image} alt="" className="h-14 object-contain" />
            ))}
          </div>
        ) : (
          <img
            src={item.image || "/hero-vse.webp"}
            alt={item.name}
            className="h-20 object-contain"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="title-card !text-base text-forest">{displayTitle}</p>
            <p className="text-sm text-forest-deep/75">
              {packDef ? `${packDef.name} · ${packDef.count}× 60 ml` : `${item.pack ?? 1}× 60 ml`}
              {item.subscriptionInterval ? ` · předplatné −${subDiscountPct} %` : ""}
            </p>
            {mixSummary && <p className="text-sm text-forest-deep/75">{mixSummary}</p>}
          </div>
          {!compact && (
            <button
              type="button"
              onClick={() => removeFromCart(idKey)}
              aria-label="Odebrat"
              className="grid size-8 shrink-0 place-items-center rounded-full text-forest-deep/70 transition-colors hover:bg-ember hover:text-bu-cream"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between pt-2">
          {compact ? (
            <span className="text-sm font-semibold text-forest-deep/75">
              {item.quantity}× balení
            </span>
          ) : (
            <div className="flex items-center gap-1 rounded-[10px] border-2 border-forest/20 px-1">
              <button
                type="button"
                className="p-1.5"
                aria-label="Méně"
                onClick={() =>
                  item.quantity <= 1
                    ? removeFromCart(idKey)
                    : updateQuantity(idKey, item.quantity - 1)
                }
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-5 text-center text-sm font-bold">{item.quantity}</span>
              <button
                type="button"
                className="p-1.5"
                aria-label="Více"
                onClick={() => updateQuantity(idKey, item.quantity + 1)}
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          )}
          <span className="text-base font-extrabold text-forest">{formatCzk(linePrice)}</span>
        </div>
      </div>
    </div>
  );
}

export function FreeShippingBar({
  total,
  packCounts,
}: {
  total: number;
  packCounts: number[];
}) {
  const free = hasBoostupFreeShipping(total, packCounts);
  const pct = free ? 100 : Math.min(100, (total / BOOSTUP_FREE_SHIPPING_FROM) * 100);
  return (
    <div className="rounded-card border-2 border-forest bg-bu-lime/40 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
        <Truck className="size-4 shrink-0" />
        {free
          ? "Máš dopravu zdarma."
          : `Do dopravy zdarma ti chybí ${formatCzk(remainingForBoostupFreeShipping(total))}.`}
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-bu-cream">
        <div
          className="h-full rounded-full bg-forest transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function CartDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { cart, cartTotal, cartCount } = useCart();

  const ignoreHeaderCartClick = (e: Event) => {
    const origTarget = (e as CustomEvent<{ originalEvent?: Event }>)?.detail?.originalEvent?.target;
    const el =
      origTarget instanceof Element
        ? origTarget
        : e.target instanceof Element
          ? e.target
          : null;
    if (el?.closest('[data-testid="header-cart-btn"]')) {
      e.preventDefault();
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        onPointerDownOutside={ignoreHeaderCartClick}
        onInteractOutside={ignoreHeaderCartClick}
        className="boostup-v2 flex w-full flex-col border-l-2 border-forest bg-bu-cream p-0 text-forest-deep sm:max-w-md [&>button:last-child]:hidden"
      >
        <div className="flex items-start justify-between border-b-2 border-forest px-6 pb-5 pt-7">
          <div>
            <SheetTitle className="display-md text-forest">Košík</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-forest-deep/75">
              {cartCount === 0 ? "Zatím tu nic není" : `${cartCount} balení v košíku`}
            </SheetDescription>
          </div>
          <SheetClose asChild>
            <button
              type="button"
              aria-label="Zavřít košík"
              className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-forest-deep bg-bu-lime text-forest-deep transition-colors hover:bg-ember hover:text-bu-cream"
            >
              <X className="size-5" />
            </button>
          </SheetClose>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center rounded-card border-2 border-dashed border-forest/40 px-6 py-12 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-bu-lime text-forest">
                <ShoppingBag className="size-6" />
              </span>
              <p className="title-card mt-4 text-forest">Košík je prázdný</p>
              <p className="mt-2 text-base text-forest-deep/75">
                Vyber si příchuť a balení v kalkulačce.
              </p>
              <Button
                asChild
                variant="bu-lime"
                size="lg"
                className="mt-6"
                onClick={() => onOpenChange(false)}
              >
                <a href="/#koupit">
                  Vybrat BoostUp <ArrowRight />
                </a>
              </Button>
            </div>
          ) : (
            <>
              <FreeShippingBar
                total={cartTotal}
                packCounts={cart.map((it) => it.pack ?? 1)}
              />
              {cart.map((it) => (
                <CartLineCard key={it.cartItemId || it.id} item={it} />
              ))}
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="space-y-4 border-t-2 border-forest p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-bold uppercase tracking-[0.1em] text-forest-deep/75">
                Mezisoučet
              </span>
              <span className="text-2xl font-extrabold text-forest">{formatCzk(cartTotal)}</span>
            </div>
            <Button
              asChild
              data-testid="cart-drawer-checkout-btn"
              variant="bu-lime"
              size="xl"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              <Link to="/checkout">
                Pokračovat k pokladně <ArrowRight />
              </Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
