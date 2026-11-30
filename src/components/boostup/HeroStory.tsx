import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import bottles from "@/assets/boostup-hero-bottles-lime.jpeg.asset.json";

const ABOUT = [
  { q: "Co to je?", a: "Funkční 60ml shot kombinující stimulanty, adaptogeny, vitamíny, minerály a další funkční látky. Ready-to-drink, bez míchání.", dot: "bg-lime text-forest" },
  { q: "Pro koho?", a: "Pro všechny, kdo hledají rovnováhu mezi energií a soustředěním.", dot: "bg-wine text-blush" },
  { q: "Kdy se hodí?", a: "Při práci, studiu nebo tvorbě, kdy nejde jen o rychlé nakopnutí, ale o kvalitní flow a stabilní tempo.", dot: "bg-ember text-cream" },
  { q: "Věda v receptuře", a: "Vlastní receptura je vyvíjená a vyráběná na Mendelově univerzitě v Brně.", dot: "bg-forest text-lime", highlight: true },
];

export function HeroStory() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-hero-in]", { y: 50, opacity: 0, duration: 1.1, stagger: 0.1, ease: "expo.out", delay: 0.15 });
        gsap.from("[data-bottle]", { y: 80, opacity: 0, duration: 1.4, ease: "expo.out", delay: 0.4 });
        gsap.from("[data-about-item]", { y: 40, opacity: 0, duration: 0.9, stagger: 0.1, ease: "expo.out", delay: 0.7 });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="top" className="relative overflow-x-clip bg-cream pb-20 pt-28 min-[480px]:pt-32 md:pt-40">
      <div className="mx-auto max-w-6xl px-5 text-center lg:px-8">
        <h1 className="display-xl !text-[clamp(2.4rem,7.2vw,6.5rem)] !leading-[1.2] text-forest" data-hero-in>
          <span className="relative inline-block">
            PIJ V
            <svg aria-hidden viewBox="0 0 320 130" preserveAspectRatio="none" className="pointer-events-none absolute -left-[16%] -top-[20%] h-[140%] w-[132%] text-wine" fill="none">
              <path d="M196 14C140 4 60 10 26 40 2 62 14 98 70 112c60 15 170 12 222-14 30-16 26-50-6-70C252 8 190 4 132 10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>{" "}
          MALÝM.
          <br />
          MYSLI VE{" "}
          <span className="relative inline-block">
            VELKÝM.
            <svg aria-hidden viewBox="0 0 400 20" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.18em] left-0 h-[0.2em] w-[102%] text-lime" fill="none">
              <path d="M3 12C90 6 220 4 397 9" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className="mx-auto mt-10 max-w-xl md:max-w-3xl text-lg text-forest md:text-xl" data-hero-in>
          Funkční 60ml shot navržený pro soustředění a mentální výkon při práci, studiu i dalších mentálně náročných činnostech. S promyšleným složením, ve kterém povzbuzení funguje v harmonii s klidem.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3" data-hero-in>
          <Button asChild variant="lime" size="xl">
            <a href="#koupit">Koupit BoostUp <ArrowRight /></a>
          </Button>
          <Button asChild variant="lime" size="xl" className="bg-cream">
            <a href="#boostup">Objev BoostUp <ArrowRight /></a>
          </Button>
        </div>

        <div className="relative mx-auto mt-16 w-full" data-bottle>
          <div aria-hidden className="absolute inset-0 translate-x-[6px] translate-y-[6px] rounded-card bg-lime" />
          <img
            src={bottles.url}
            alt="Lahvičky BoostUp Pure Shot všech čtyř příchutí na limetkovém pozadí"
            className="relative w-full rounded-card border-2 border-forest"
            fetchPriority="high"
          />
        </div>
      </div>

      <span id="boostup" className="block scroll-mt-24" aria-hidden />
      <ul className="mx-auto mt-12 grid max-w-6xl gap-4 px-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {ABOUT.map((item, i) => (
          <li
            key={item.q}
            data-about-item
            className={`rounded-card border-2 border-forest p-6 text-left ${item.highlight ? "bg-lime shadow-[6px_6px_0_var(--forest)]" : "bg-cream"}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-forest">0{i + 1}</span>
              <span aria-hidden className={`grid size-8 place-items-center rounded-full ${item.dot}`}><Leaf className="size-3.5" /></span>
            </div>
            <h3 className="mt-8 title-card text-forest">{item.q}</h3>
            <p className="mt-2 text-base leading-snug text-forest">{item.a}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
