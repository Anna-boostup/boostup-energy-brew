import { 
  Menu, 
  X
} from "lucide-react";
import { useState, useEffect, lazy, Suspense } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useContent } from "@/context/ContentContext";
import { useLocation, useNavigate } from "react-router-dom";

// Sub-components
import Logo from "./header/Logo";
import DesktopNav from "./header/DesktopNav";
import SocialLinks from "./header/SocialLinks";
import AuthButton from "./header/AuthButton";
import CartButton from "./header/CartButton";
import MobileMenu from "./header/MobileMenu";
import LanguageToggle from "./LanguageToggle";

const CartModal = lazy(() => import("./CartModal"));
const BrandCartDrawer = lazy(() => import("./boostup/CartDrawer").then(module => ({ default: module.CartDrawer })));

interface HeaderProps {
  variant?: 'default' | 'simple';
}

const Header = ({ variant = 'default' }: HeaderProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { cartCount } = useCart();
  const { user, profile } = useAuth();
  const { content: SITE_CONTENT } = useContent();
  const location = useLocation();
  const navigate = useNavigate();
  const brandedAccountCart = typeof window !== "undefined" &&
    [
      "preview.drinkboostup.cz",
      "www.preview.drinkboostup.cz",
      "test.drinkboostup.cz",
      "www.test.drinkboostup.cz",
    ].includes(window.location.hostname) &&
    /^\/(account|company-account)(\/|$)/.test(location.pathname);
  const handleCartOpen = (open: boolean) => {
    if (open && brandedAccountCart) setIsMenuOpen(false);
    setIsCartOpen(open);
  };

  // Close mobile menu on navigation
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location]);

  // Handle openCart state from navigation (e.g. back from checkout)
  useEffect(() => {
    if (location.state && (location.state as any).openCart) {
      setIsCartOpen(true);
      // Clear the state to prevent accidental re-opening on refresh
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);

  return (
    <header className={`fixed top-0 left-0 right-0 ${brandedAccountCart ? "z-40" : "z-[100]"} border-b transition-all duration-300 ${
      isMenuOpen 
        ? 'bg-background border-border h-[100dvh] overflow-y-auto' 
        : 'bg-background/95 backdrop-blur-sm border-border/50'
    }`}>
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Logo />

          {variant === 'default' && (
            <DesktopNav navigation={SITE_CONTENT.navigation} />
          )}

          <div className="hidden md:flex items-center gap-4">
            {variant === 'default' && (
              <SocialLinks social={SITE_CONTENT.social} />
            )}

            <LanguageToggle />

            <AuthButton user={user} profile={profile} />

            <CartButton cartCount={cartCount} setIsCartOpen={handleCartOpen} branded={brandedAccountCart} />
          </div>

          <div className="flex md:hidden items-center gap-2">
            <LanguageToggle />
            <CartButton cartCount={cartCount} setIsCartOpen={handleCartOpen} branded={brandedAccountCart} mobile />

            <button
              className="p-2"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? "Zavřít menu" : "Otevřít menu"}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <MobileMenu 
            variant={variant}
            navigation={SITE_CONTENT.navigation}
            social={SITE_CONTENT.social}
            user={user}
            profile={profile}
            cartCount={cartCount}
            setIsCartOpen={handleCartOpen}
            brandedCart={brandedAccountCart}
            setIsMenuOpen={setIsMenuOpen}
          />
        )}
      </div>
      {isCartOpen && (
        <Suspense fallback={null}>
          {brandedAccountCart ? (
            <BrandCartDrawer open={isCartOpen} onOpenChange={setIsCartOpen} />
          ) : (
            <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
          )}
        </Suspense>
      )}
    </header>
  );
};

export default Header;
