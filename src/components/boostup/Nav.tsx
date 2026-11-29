import { useEffect, useState } from "react";
import { ArrowRight, Menu, ShoppingBag } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";

const LINKS = [
  { href: "#prichute", label: "Příchutě" },
  { href: "#kdy", label: "Kdy" },
  { href: "#slozeni", label: "Složení" },
  { href: "#proc", label: "Proč BoostUp" },
  { href: "#faq", label: "FAQ" },
  { href: "#firmy", label: "Pro firmy" },
];

export function Nav() {
  const { count, setOpen } = useCart();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeMobileMenu = () => {
      if (desktop.matches) setMenu(false);
    };
    desktop.addEventListener("change", closeMobileMenu);
    return () => desktop.removeEventListener("change", closeMobileMenu);
  }, []);

  const cartButton = (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setOpen(true)}
      className="relative size-11 shrink-0 rounded-full text-forest-deep hover:bg-lime/50"
      aria-label={`Košík, ${count} položek`}
      title="Košík"
    >
      <ShoppingBag className="size-5" />
      {count > 0 && (
        <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">
          {count}
        </span>
      )}
    </Button>
  );

  // Spodní linka má 2 px — totožnou tloušťku jako ohraničení CTA tlačítek v klidu.
  // Vnitřní výšky lišt jsou o 1 px nižší, aby celková výška lišty zůstala 65 / 73 / 99 px.
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b-2 border-forest/70 bg-cream/95 backdrop-blur-md">
      {/* Mobile: hamburger (left) – logo centred on the screen – cart (right) */}
      <nav aria-label="Hlavní navigace" className="relative flex h-[63px] items-center justify-between px-4 md:hidden">
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="grid size-11 shrink-0 place-items-center rounded-full text-forest-deep transition-colors hover:bg-lime/50"
              aria-label="Otevřít menu"
              aria-expanded={menu}
            >
              <Menu className="size-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="top" className="bg-cream text-forest-deep md:hidden [&>button]:text-forest-deep" aria-describedby={undefined}>
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <ul className="mt-10 flex flex-col gap-6 pb-6">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setMenu(false)}
                    className="block whitespace-nowrap rounded-full px-4 py-3 text-center text-base font-medium text-forest transition-colors hover:bg-lime/50"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex justify-center">
              <Button asChild variant="lime" size="lg">
                <a href="#koupit" onClick={() => setMenu(false)}>Koupit <ArrowRight /></a>
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        <a
          href="#top"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-forest"
          aria-label="BoostUp – domů"
        >
          <Logo className="h-5 min-[360px]:h-6" />
        </a>

        {cartButton}
      </nav>

      {/* Desktop: logo left, links + lines pinned to the screen centre, cart + CTA right */}
      <nav
        aria-label="Hlavní navigace"
        className="relative mx-auto hidden min-h-[71px] max-w-[1728px] flex-wrap items-center gap-x-2 gap-y-0 px-4 pt-[11px] sm:px-5 md:flex xl:h-[97px] xl:flex-nowrap xl:gap-6 xl:pt-0 lg:px-8"
      >
        <a href="#top" className="shrink-0 text-forest" aria-label="BoostUp – domů">
          <Logo className="h-4 min-[360px]:h-5 sm:h-6 xl:h-9" />
        </a>
        {/*
          Centre group (links + decorative lines) is taken out of the flow at xl+ and pinned to the
          horizontal centre of the nav box, so logo width / cart+CTA width cannot push it sideways.
          Its width leaves room for the wider side group (cart + CTA, 210px at xl, 242px at 2xl)
          plus the 32px edge padding and a 16px gap: 2*(32+210+16)=516, 2*(32+242+16)=580.
          Below xl the wrapper is `display: contents`, so the links keep their own full-width row.
        */}
        <div className="contents xl:absolute xl:left-1/2 xl:top-1/2 xl:flex xl:w-[calc(100%-516px)] xl:max-w-[1004px] xl:-translate-x-1/2 xl:-translate-y-1/2 xl:items-center xl:justify-center xl:gap-6 2xl:w-[calc(100%-580px)]">
          <span aria-hidden className="hidden h-[2px] min-w-6 max-w-[152px] flex-1 bg-forest xl:block" />
          <ul className="order-last grid w-full grid-cols-3 items-center gap-x-1 gap-y-0 py-2 min-[480px]:flex min-[480px]:justify-between xl:order-none xl:w-auto xl:shrink-0 xl:gap-1 xl:py-0 2xl:gap-4">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="block whitespace-nowrap rounded-full px-2 py-2 text-center text-sm font-medium text-forest transition-colors hover:bg-lime/50 xl:px-3 xl:text-base 2xl:text-lg">{l.label}</a>
              </li>
            ))}
          </ul>
          <span aria-hidden className="hidden h-[2px] min-w-6 max-w-[152px] flex-1 bg-forest xl:block" />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} className="relative size-11 rounded-full text-forest-deep hover:bg-lime/50" aria-label={`Košík, ${count} položek`} title="Košík">
            <ShoppingBag className="size-5" />
            {count > 0 && <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">{count}</span>}
          </Button>
          <Button asChild variant="lime" size="lg" className="h-11 px-3 text-sm min-[360px]:px-4 sm:h-12 sm:px-6 sm:text-base xl:h-14 xl:min-w-40 2xl:min-w-48 2xl:text-lg [&_svg]:hidden min-[360px]:[&_svg]:block">
            <a href="#koupit">Koupit <ArrowRight /></a>
          </Button>
        </div>
      </nav>
    </header>
  );
}
