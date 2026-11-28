import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { SEO } from "@/components/SEO";
import { Nav } from "@/components/boostup/Nav";
import { HeroStory } from "@/components/boostup/HeroStory";
import { FlavorShop } from "@/components/boostup/FlavorShop";
import { Benefits } from "@/components/boostup/Benefits";
import { Why, Faq, FinalCta, Footer } from "@/components/boostup/Closing";
import { CartDrawer } from "@/components/boostup/CartDrawer";
import "@/styles/boostup-home.css";

const Index = () => {
  const [cartOpen, setCartOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const state = location.state as { openCart?: boolean } | null;
    if (state?.openCart) {
      setCartOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  return (
    <div className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep">
      <SEO
        title="BoostUp Pure Shot — Přírodní energie a čisté soustředění"
        description="Funkční 60ml shot pro mentální výkon. Stimulanty, adaptogeny, vitamíny a minerály. Vyvinuto s odborníky z Mendelovy univerzity v Brně."
      />
      <Nav onOpenCart={() => setCartOpen(true)} />
      <main>
        <HeroStory />
        <FlavorShop onAddedToCart={() => setCartOpen(true)} />
        <Benefits />
        <Why />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </div>
  );
};

export default Index;
