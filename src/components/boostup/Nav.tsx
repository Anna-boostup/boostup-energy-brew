import { useEffect, useState } from "react";
import { ArrowRight, Mail, Menu, ShoppingBag, User, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

const ANCHOR_LINKS = [
  { href: "#prichute", label: "Příchutě", mobileLabel: "Příchutě & produkty" },
  { href: "#kdy", label: "Kdy", mobileLabel: "Kdy" },
  { href: "#slozeni", label: "Složení", mobileLabel: "Složení" },
  { href: "#proc", label: "Proč BoostUp", mobileLabel: "Proč BoostUp" },
  { href: "#faq", label: "FAQ", mobileLabel: "FAQ" },
  { href: "#firmy", label: "Pro firmy", mobileLabel: "Pro firmy" },
];

export function Nav({ onOpenCart }: { onOpenCart: () => void }) {
  const { cartCount } = useCart();
  const { user, profile } = useAuth();
  const [menu, setMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!profile || profile.role !== "admin") {
      setUnreadCount(0);
      return;
    }

    const fetchUnreadCount = async () => {
      try {
        const { count } = await supabase
          .from("messages")
          .select("*", { count: "exact", head: true })
          .eq("is_read", false);
        setUnreadCount(count || 0);
      } catch {
        // Non-critical
      }
    };

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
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

  return (
    <header
      data-site-header
      className="fixed inset-x-0 top-0 z-40 border-b-2 border-forest bg-bu-cream/95 backdrop-blur-md"
    >
      <nav
        aria-label="Hlavní navigace"
        className="mx-auto flex h-[72px] max-w-7xl items-center gap-2 px-4 sm:px-5 lg:px-8 xl:gap-5"
      >
        <a href="#top" className="shrink-0 text-forest" aria-label="BoostUp – domů">
          <Logo className="h-4 min-[360px]:h-5 sm:h-6 xl:h-7" />
        </a>

        <ul className="ml-auto hidden items-center gap-0.5 xl:flex">
          {ANCHOR_LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="rounded-full px-3 py-2 text-sm font-medium text-forest transition-colors hover:bg-bu-lime/50"
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <Link
              to="/blog"
              className="rounded-full px-3 py-2 text-sm font-medium text-forest transition-colors hover:bg-bu-lime/50"
            >
              Blog
            </Link>
          </li>
        </ul>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 xl:ml-0">
          <Button
            asChild
            variant="bu-lime"
            size="lg"
            className="h-11 px-3 text-sm min-[360px]:px-4 sm:h-12 sm:px-6 sm:text-base [&_svg]:hidden min-[360px]:[&_svg]:block"
          >
            <a href="#koupit">
              Koupit <ArrowRight />
            </a>
          </Button>

          {profile?.role === "admin" && (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative hidden size-11 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:inline-flex"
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
            className="hidden size-11 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:inline-flex"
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
            className="relative size-11 !rounded-full text-forest-deep hover:bg-bu-lime/50"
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

          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild>
              <Button
                variant="forest"
                size="icon"
                className="size-11 !rounded-full xl:hidden"
                aria-label="Otevřít menu"
                title="Menu"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              aria-describedby={undefined}
              className="boostup-v2 flex w-full max-w-sm flex-col overflow-y-auto border-l-2 border-forest-deep bg-bu-cream px-6 pb-8 pt-8 text-forest sm:max-w-sm [&>button:last-child]:hidden"
            >
              <div className="flex items-center justify-between">
                <SheetTitle className="text-forest">
                  <Logo className="h-7" />
                  <span className="sr-only">Menu BoostUp</span>
                </SheetTitle>
                <SheetClose asChild>
                  <button
                    type="button"
                    aria-label="Zavřít menu"
                    className="grid size-10 place-items-center rounded-full border-2 border-forest-deep bg-bu-lime text-forest-deep transition-colors hover:bg-ember hover:text-bu-cream"
                  >
                    <X className="size-5" />
                  </button>
                </SheetClose>
              </div>

              <nav aria-label="Mobilní navigace" className="mt-8">
                <ul className="flex flex-col divide-y divide-forest/20">
                  {ANCHOR_LINKS.map((l) => (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        onClick={() => setMenu(false)}
                        className="flex items-center justify-between gap-4 py-4 text-xl font-bold text-forest hover:text-forest-deep"
                      >
                        {l.mobileLabel}
                        <ArrowRight aria-hidden className="size-5" />
                      </a>
                    </li>
                  ))}
                  <li>
                    <Link
                      to="/blog"
                      onClick={() => setMenu(false)}
                      className="flex items-center justify-between gap-4 py-4 text-xl font-bold text-forest hover:text-forest-deep"
                    >
                      Blog
                      <ArrowRight aria-hidden className="size-5" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={accountHref}
                      onClick={() => setMenu(false)}
                      className="flex items-center justify-between gap-4 py-4 text-xl font-bold text-forest hover:text-forest-deep"
                    >
                      <span className="flex items-center gap-2.5">
                        <User className="size-5" />
                        {accountLabel}
                      </span>
                      <ArrowRight aria-hidden className="size-5" />
                    </Link>
                  </li>
                </ul>
              </nav>

              <Button asChild variant="bu-lime" size="lg" className="mt-6 w-full">
                <a href="#koupit" onClick={() => setMenu(false)}>
                  Koupit BoostUp <ArrowRight />
                </a>
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
