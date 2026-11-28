import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, User, Mail } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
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
        const { cartCount } = await supabase
          .from("messages")
          .select("*", { cartCount: "exact", head: true })
          .eq("is_read", false);
        setUnreadCount(cartCount || 0);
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

  return (
    <header data-site-header className="fixed inset-x-0 top-0 z-40 border-b border-forest/70 bg-bu-cream/95 backdrop-blur-md">
      <nav aria-label="Hlavní navigace" className="mx-auto flex min-h-[72px] max-w-[1728px] flex-wrap items-center gap-x-2 gap-y-0 px-4 pt-3 sm:px-5 xl:h-[98px] xl:flex-nowrap xl:gap-6 xl:pt-0 lg:px-8">
        <a href="#top" className="shrink-0 text-forest" aria-label="BoostUp – domů">
          <Logo className="h-4 min-[360px]:h-5 sm:h-6 xl:h-9" />
        </a>
        <span aria-hidden className="ml-auto hidden h-[2px] min-w-6 max-w-[152px] flex-1 bg-forest xl:block" />
        <ul className="order-last grid w-full grid-cols-3 items-center gap-x-1 gap-y-0 py-2 min-[480px]:flex min-[480px]:justify-between xl:order-none xl:w-auto xl:shrink-0 xl:gap-1 xl:py-0 2xl:gap-4">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="block whitespace-nowrap rounded-full px-2 py-2 text-center text-sm font-medium text-forest transition-colors hover:bg-bu-lime/50 xl:px-3 xl:text-base 2xl:text-lg">{l.label}</a>
            </li>
          ))}
        </ul>
        <span aria-hidden className="hidden h-[2px] min-w-6 max-w-[152px] flex-1 bg-forest xl:block" />
        <div className="ml-auto flex shrink-0 items-center gap-1.5 xl:ml-0">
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
            className="inline-flex size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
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
            className="relative size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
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
          <Button asChild variant="bu-lime" size="lg" className="h-11 px-3 text-sm min-[360px]:px-4 sm:h-12 sm:px-6 sm:text-base xl:h-14 xl:min-w-40 2xl:min-w-48 2xl:text-lg [&_svg]:hidden min-[360px]:[&_svg]:block">
            <a href="#koupit">Koupit <ArrowRight /></a>
          </Button>
        </div>
      </nav>
    </header>
  );
}