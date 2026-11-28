import { ArrowRight, ShoppingBag } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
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

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-forest/70 bg-cream/95 backdrop-blur-md">
      <nav aria-label="Hlavní navigace" className="mx-auto flex min-h-[72px] max-w-[1728px] flex-wrap items-center gap-x-2 gap-y-0 px-4 pt-3 sm:px-5 xl:h-[98px] xl:flex-nowrap xl:gap-6 xl:pt-0 lg:px-8">
        <a href="#top" className="shrink-0 text-forest" aria-label="BoostUp – domů">
          <Logo className="h-4 min-[360px]:h-5 sm:h-6 xl:h-9" />
        </a>
        <span aria-hidden className="ml-auto hidden h-[2px] min-w-6 max-w-[152px] flex-1 bg-forest xl:block" />
        <ul className="order-last grid w-full grid-cols-3 items-center gap-x-1 gap-y-0 py-2 min-[480px]:flex min-[480px]:justify-between xl:order-none xl:w-auto xl:shrink-0 xl:gap-1 xl:py-0 2xl:gap-4">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="block whitespace-nowrap rounded-full px-2 py-2 text-center text-sm font-medium text-forest transition-colors hover:bg-lime/50 xl:px-3 xl:text-base 2xl:text-lg">{l.label}</a>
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
        </div>
      </nav>
    </header>
  );
}
