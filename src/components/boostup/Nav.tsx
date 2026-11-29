import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, ShoppingBag, User, Mail } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

const LINKS = [
  { href: "#prichute", label: "Příchutě" },
  { href: "#kdy", label: "Kdy" },
  { href: "#slozeni", label: "Složení" },
  { href: "#proc", label: "Proč BoostUp" },
  { href: "#faq", label: "FAQ" },
  { href: "#firmy", label: "Pro firmy" },
];

export function Nav({ onOpenCart }: { onOpenCart: () => void }) {
  const { cartCount } = useCart();
  const { user, profile } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!profile || profile.role !== "admin") {
      setUnreadCount(0);
      return;
    }
    const fetchUnread = async () => {
      try {
        const { count } = await supabase
          .from("messages")
          .select("*", { count: "exact", head: true })
          .eq("is_read", false);
        setUnreadCount(count || 0);
      } catch {
        // ignore
      }
    };
    fetchUnread();
    const id = setInterval(fetchUnread, 60000);
    return () => clearInterval(id);
  }, [profile]);

  const accountHref = user
    ? profile?.role === "admin"
      ? "/admin"
      : profile?.account_type === "company"
        ? "/company-account"
        : "/account"
    : "/login";

  const accountLabel = user
    ? profile?.role === "admin"
      ? "Admin Menu"
      : profile?.account_type === "company"
        ? "Firemní účet"
        : "Můj profil"
    : "Přihlásit se";
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeMobileMenu = () => {
      if (desktop.matches) setMenu(false);
    };
    desktop.addEventListener("change", closeMobileMenu);
    return () => desktop.removeEventListener("change", closeMobileMenu);
  }, []);

  const cartButton = (
    <div className="relative z-10 flex shrink-0 items-center gap-0.5 sm:gap-1">
          {profile?.role === "admin" && (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative hidden size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:inline-flex sm:size-11"
              aria-label="Zprávy"
              title="Zprávy"
            >
              <Link to="/admin/messages">
                <Mail className="size-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-bu-cream">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant="ghost"
            size="icon"
            data-testid="header-account-btn"
            className="relative z-10 inline-flex size-9 min-[380px]:size-10 shrink-0 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
            aria-label={accountLabel}
            title={accountLabel}
          >
            <Link to={accountHref}>
              <User className="size-5" />
            </Link>
          </Button>
          <Button
            data-testid="header-cart-btn"
            variant="ghost"
            size="icon"
            onClick={onOpenCart}
            className="relative size-9 min-[380px]:size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
            aria-label={`Košík, ${cartCount} položek`}
            title="Košík"
          >
            <ShoppingBag className="size-5" />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">
                {cartCount}
              </span>
            )}
          </Button>
        </div>
  );

  // Spodní linka má 2 px — totožnou tloušťku jako ohraničení CTA tlačítek v klidu.
  // Vnitřní výšky lišt jsou o 1 px nižší, aby celková výška lišty zůstala 65 / 73 / 99 px.
  return (
    <header data-site-header className="fixed inset-x-0 top-0 z-40 border-b-2 border-forest/70 bg-bu-cream/95 backdrop-blur-md">
      {/* Mobile: hamburger (left) – logo centred on the screen – cart (right) */}
      <nav aria-label="Hlavní navigace" className="relative flex h-[63px] items-center justify-between px-4 lg:hidden">
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="grid size-11 shrink-0 place-items-center rounded-full text-forest-deep transition-colors hover:bg-bu-lime/50"
              aria-label="Otevřít menu"
              aria-expanded={menu}
            >
              <Menu className="size-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="top" className="boostup-v2 boostup-v2 bg-bu-cream text-forest-deep lg:hidden [&>button]:text-forest-deep" aria-describedby={undefined}>
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <ul className="mt-10 flex flex-col gap-6 pb-6">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setMenu(false)}
                    className="block whitespace-nowrap rounded-full px-4 py-3 text-center text-base font-medium text-forest transition-colors hover:bg-bu-lime/50"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex justify-center">
              <Button asChild variant="bu-lime" size="lg">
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

      {/* Desktop: keep logo, links and actions in separate, non-overlapping flex columns. */}
      <nav
        aria-label="Hlavní navigace"
        className="relative mx-auto hidden h-[71px] max-w-[1728px] flex-nowrap items-center gap-x-6 px-8 lg:flex xl:h-[97px] xl:gap-x-8"
      >
        <a href="#top" className="shrink-0 text-forest" aria-label="BoostUp – domů">
          <Logo className="h-4 min-[360px]:h-5 md:h-5 lg:h-6 xl:h-9" />
        </a>
        {/*
          The central links use only the remaining width; the two decorative lines
          shrink before the controls can overlap. The flex gap guarantees breathing room.
        */}
        <div data-nav-links className="flex min-w-0 flex-1 items-center justify-center gap-2 xl:gap-4 2xl:gap-6">
          <span aria-hidden className="pointer-events-none h-[2px] min-w-0 max-w-[80px] flex-1 bg-forest xl:max-w-[152px]" />
          <ul className="flex shrink-0 items-center gap-0 xl:gap-1 2xl:gap-4">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="block whitespace-nowrap rounded-full px-1 py-2 text-center text-[11px] font-medium text-forest transition-colors hover:bg-bu-lime/50 lg:px-2 lg:text-sm xl:px-3 xl:text-base 2xl:text-lg">{l.label}</a>
              </li>
            ))}
          </ul>
          <span aria-hidden className="pointer-events-none h-[2px] min-w-0 max-w-[80px] flex-1 bg-forest xl:max-w-[152px]" />
        </div>
        <div data-nav-actions className="relative z-10 ml-auto flex shrink-0 items-center gap-1.5">
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {profile?.role === "admin" && (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative hidden size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:inline-flex sm:size-11"
              aria-label="Zprávy"
              title="Zprávy"
            >
              <Link to="/admin/messages">
                <Mail className="size-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-bu-cream">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant="ghost"
            size="icon"
            data-testid="header-account-btn"
            className="relative z-10 inline-flex size-9 min-[380px]:size-10 shrink-0 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
            aria-label={accountLabel}
            title={accountLabel}
          >
            <Link to={accountHref}>
              <User className="size-5" />
            </Link>
          </Button>
          <Button
            data-testid="header-cart-btn"
            variant="ghost"
            size="icon"
            onClick={onOpenCart}
            className="relative size-9 min-[380px]:size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
            aria-label={`Košík, ${cartCount} položek`}
            title="Košík"
          >
            <ShoppingBag className="size-5" />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">
                {cartCount}
              </span>
            )}
          </Button>
        </div>
          <Button asChild variant="bu-lime" size="lg" className="h-11 px-3 text-sm min-[360px]:px-4 sm:h-12 sm:px-6 sm:text-base xl:h-14 xl:min-w-40 2xl:min-w-48 2xl:text-lg [&_svg]:hidden min-[360px]:[&_svg]:block">
            <a href="#koupit">Koupit <ArrowRight /></a>
          </Button>
        </div>
      </nav>
    </header>
  );
}