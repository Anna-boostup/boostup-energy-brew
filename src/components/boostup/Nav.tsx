import { useState } from "react";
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

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-forest/70 bg-cream/95 backdrop-blur-md">
      <nav aria-label="Hlavní navigace" className="mx-auto flex h-[72px] max-w-[1728px] items-center gap-2 px-4 sm:px-5 xl:h-[98px] xl:gap-6 lg:px-8">
        <a href="#top" className="shrink-0 text-forest" aria-label="BoostUp – domů">
          <Logo className="h-4 min-[360px]:h-5 sm:h-6 xl:h-9" />
        </a>
        <span aria-hidden className="ml-auto hidden h-[2px] min-w-6 max-w-[152px] flex-1 bg-forest xl:block" />
        <ul className="hidden shrink-0 items-center gap-1 xl:flex 2xl:gap-4">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-full px-3 py-2 text-base font-medium text-forest transition-colors hover:bg-lime/50 2xl:text-lg">{l.label}</a>
            </li>
          ))}
        </ul>
        <span aria-hidden className="hidden h-[2px] min-w-6 max-w-[152px] flex-1 bg-forest xl:block" />
        <div className="ml-auto flex shrink-0 items-center gap-1.5 xl:ml-0">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} className="relative size-11 rounded-full text-forest-deep hover:bg-lime/50" aria-label={`Košík, ${count} položek`} title="Košík">
            <ShoppingBag className="size-5" />
            {count > 0 && <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">{count}</span>}
          </Button>
          <Button asChild variant="lime" size="lg" className="h-11 px-3 text-sm min-[360px]:px-4 sm:h-12 sm:px-6 sm:text-base xl:h-14 xl:min-w-40 2xl:min-w-48 2xl:text-lg [&_svg]:hidden min-[360px]:[&_svg]:block">
            <a href="#koupit">Koupit <ArrowRight /></a>
          </Button>
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild>
              <Button variant="forest" size="icon" className="size-11 rounded-full xl:hidden" aria-label="Otevřít menu" title="Menu"><Menu className="size-5" /></Button>
            </SheetTrigger>
            <SheetContent side="right" aria-describedby={undefined} className="flex w-full max-w-sm flex-col overflow-y-auto border-l-2 border-forest-deep bg-cream px-6 pb-8 pt-10 text-forest sm:max-w-sm [&>button]:grid [&>button]:size-10 [&>button]:place-items-center [&>button]:rounded-full [&>button]:border-2 [&>button]:border-forest-deep [&>button]:bg-lime [&>button]:opacity-100">
              <SheetTitle className="text-forest"><Logo className="h-7" /><span className="sr-only">Menu BoostUp</span></SheetTitle>
              <ul className="mt-8 flex flex-col divide-y divide-forest/20">
                {LINKS.map((l) => <li key={l.href}><a href={l.href} onClick={() => setMenu(false)} className="flex items-center justify-between gap-4 py-4 text-xl font-bold text-forest hover:text-forest-deep">{l.label}<ArrowRight aria-hidden className="size-5" /></a></li>)}
              </ul>
              <Button asChild variant="lime" size="lg" className="mt-6 w-full"><a href="#koupit" onClick={() => setMenu(false)}>Koupit BoostUp <ArrowRight /></a></Button>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
