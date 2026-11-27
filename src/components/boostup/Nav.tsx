import { useEffect, useState } from "react";
import { ArrowRight, Menu, ShoppingBag } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#prichute", label: "Příchutě" },
  { href: "#kdy", label: "Kdy" },
  { href: "#slozeni", label: "Složení" },
  { href: "#proc", label: "Proč BoostUp" },
  { href: "#faq", label: "FAQ" },
  { href: "#firmy", label: "Pro firmy" },
];

/** Thin horizontal rule used as a separator inside the bar. */
function Rule({ className }: { className?: string }) {
  return <span aria-hidden className={cn("h-[2px] w-16 shrink-0 rounded-full bg-forest xl:w-28", className)} />;
}

export function Nav() {
  const { count, setOpen } = useCart();
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHidden(y > last && y > 400);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b border-forest/70 bg-cream/95 backdrop-blur-md transition-transform duration-500",
        hidden && !menu && "-translate-y-full",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-5 md:h-[72px] lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4 lg:px-8">
        <a href="#top" className="text-forest" aria-label="BoostUp – domů">
          <Logo className="h-6 md:h-7" />
        </a>
        <div className="hidden items-center gap-4 lg:flex">
        <Rule />
        <ul className="flex items-center gap-1">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="rounded-full px-4 py-2 text-sm font-medium text-forest-deep transition-colors hover:bg-lime/50"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <Rule />
        </div>
        <div className="ml-auto lg:justify-self-end flex items-center gap-1.5">
          <button
            onClick={() => setOpen(true)}
            className="relative grid size-11 place-items-center rounded-full text-forest-deep transition-colors hover:bg-lime/50"
            aria-label={`Košík, ${count} položek`}
          >
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-cream">
                {count}
              </span>
            )}
          </button>
          <Button asChild variant="lime" size="lg" className="hidden sm:inline-flex">
            <a href="#koupit">Koupit <ArrowRight /></a>
          </Button>
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild>
              <button
                className="grid size-11 place-items-center rounded-full bg-forest text-cream lg:hidden"
                aria-label="Otevřít menu"
              >
                <Menu className="size-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="top" className="border-none bg-forest text-cream">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <ul className="mt-10 flex flex-col gap-2 pb-6">
                {LINKS.map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      onClick={() => setMenu(false)}
                      className="block py-2 text-4xl font-extrabold uppercase tracking-tight text-cream hover:text-lime"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
