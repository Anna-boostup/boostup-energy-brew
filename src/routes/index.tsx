import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/boostup/Nav";
import { HeroStory } from "@/components/boostup/HeroStory";
import { Benefits } from "@/components/boostup/Benefits";
import { FlavorShop } from "@/components/boostup/FlavorShop";
import { Why, Faq, FinalCta, Footer } from "@/components/boostup/Closing";
import { CartDrawer } from "@/components/boostup/CartDrawer";
import { CartProvider } from "@/lib/cart";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BoostUp Pure Shot — Brain. Body. Balance." },
      {
        name: "description",
        content: "Funkční 60ml shot pro soustředění a energii až na 6 hodin. Ginger Twist, Apple Spice, Currant Pop, Berry Riot.",
      },
      { property: "og:title", content: "BoostUp Pure Shot — Brain. Body. Balance." },
      { property: "og:description", content: "Funkční shot pro mentální výkon. Síla 2,5 espressa v 60 ml." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <CartProvider>
      <Nav />
      <main>
        <HeroStory />
        <FlavorShop />
        <Benefits />
        <Why />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <CartDrawer />
    </CartProvider>
  );
}
