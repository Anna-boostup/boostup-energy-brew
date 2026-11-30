import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Benefits } from "@/components/boostup/Benefits";
import { PhotoGalleryFrame } from "@/components/boostup/PhotoGallery";
import { Footer } from "@/components/boostup/Closing";
import TermsOfService from "@/pages/legal/TermsOfService";
import PrivacyPolicy from "@/pages/legal/PrivacyPolicy";
import CookiesPolicy from "@/pages/legal/CookiesPolicy";
import ShippingAndPayment from "@/pages/legal/ShippingAndPayment";

const emblaMock = vi.hoisted(() => ({
  scrollTo: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  clickAllowed: vi.fn(() => true),
  selectedScrollSnap: vi.fn(() => 0),
}));

vi.mock("embla-carousel-react", () => ({
  default: () => [() => {}, emblaMock],
}));

describe("BoostUp homepage interactions, Instagram link, and Lovable support pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
      }
    );
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("opens and closes all 4 #kdy moment blocks cleanly without sticking", () => {
    const { container } = render(<Benefits />);
    const tiles = container.querySelectorAll<HTMLElement>(".moment-tile");
    expect(tiles).toHaveLength(4);

    // 2. blok (Kreativní blok) je na začátku otevřený
    expect(tiles[1]?.getAttribute("data-revealed")).toBe("true");
    expect(container.querySelectorAll('.moment-tile[data-revealed="true"]')).toHaveLength(1);

    // Kliknutí na 1., 3., 4. i 2. blok vždy otevře právě ten jeden blok (nikdy nezůstávají viset dva)
    for (const idx of [0, 2, 3, 1]) {
      fireEvent.click(tiles[idx]!);
      expect(tiles[idx]?.getAttribute("data-revealed")).toBe("true");
      expect(container.querySelectorAll('.moment-tile[data-revealed="true"]')).toHaveLength(1);
    }

    // Opětovné kliknutí na otevřený blok jej zavře
    fireEvent.click(tiles[1]!);
    expect(container.querySelectorAll('.moment-tile[data-revealed="true"]')).toHaveLength(0);
  });

  it("selects side photos on click in Community gallery and opens lightbox when clicking active photo", () => {
    const { container } = render(<PhotoGalleryFrame />);
    const thirdFigure = container.querySelector<HTMLElement>('figure[data-idx="2"]');
    expect(thirdFigure).toBeTruthy();

    // 1. klik na vedlejší fotku ji vybere a posune karusel na index 2
    fireEvent.click(thirdFigure!);
    expect(emblaMock.scrollTo).toHaveBeenCalledWith(2, false);
    expect(thirdFigure?.querySelector("img")?.getAttribute("aria-hidden")).toBe("false");

    // 2. klik na již aktivní fotku otevře zvětšený náhled (Dialog)
    fireEvent.click(thirdFigure!);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("uses https://www.instagram.com/drink_boost_up/ in Footer", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );
    const ig = screen.getByRole("link", { name: "Instagram" });
    expect(ig).toHaveAttribute("href", "https://www.instagram.com/drink_boost_up/");
  });

  it.each([
    ["Obchodní podmínky", TermsOfService, "VŠEOBECNÉ OBCHODNÍ PODMÍNKY"],
    ["Ochrana soukromí", PrivacyPolicy, "OCHRANA OSOBNÍCH ÚDAJŮ"],
    ["Cookies", CookiesPolicy, "Zásady používání cookies"],
    ["Doprava a platba", ShippingAndPayment, "Doprava a platba"],
  ])("renders %s support page in Lovable boostup-v2 design", (_label, Comp, headingText) => {
    const { container } = render(
      <HelmetProvider>
        <MemoryRouter>
          <Comp />
        </MemoryRouter>
      </HelmetProvider>
    );
    expect(container.querySelector("main.boostup-v2")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Zpět na BoostUp/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: headingText })).toBeInTheDocument();
  });
});
