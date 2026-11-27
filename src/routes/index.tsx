import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/boostup/Nav";
import { HeroStory } from "@/components/boostup/HeroStory";
import { Benefits } from "@/components/boostup/Benefits";
import { FlavorShop } from "@/components/boostup/FlavorShop";
import { Why, Faq, FinalCta, Footer } from "@/components/boostup/Closing";
import { CartDrawer } from "@/components/boostup/CartDrawer";
import { CartProvider } from "@/lib/cart";
import cover from "@/assets/boostup-four-bottles-cropped.png.asset.json";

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
      { property: "og:image", content: cover.url },
      { name: "twitter:image", content: cover.url },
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
