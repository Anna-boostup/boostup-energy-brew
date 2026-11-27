import { HERO_FLAVOR } from "@/lib/hero";

/** Featured bottle stage — original artwork only, swap via src/lib/hero.ts. */
export function HeroBottle({ flavor = HERO_FLAVOR }: { flavor?: typeof HERO_FLAVOR }) {
  return (
    <div className="relative flex justify-center">
      <div
        data-orb
        className="absolute left-1/2 top-1/2 aspect-square h-[40vh] max-h-[540px] min-h-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime/90 lg:h-[62vh]"
      />
      <img
        data-bottle
        src={flavor.image}
        alt={`BoostUp Pure Shot ${flavor.name}, 60 ml`}
        className="bottle-shadow relative h-[46vh] max-h-[620px] min-h-[300px] w-auto object-contain lg:h-[72vh]"
        fetchPriority="high"
      />
      <span
        aria-hidden
        data-hero-layer=""
        className="annotation pointer-events-none absolute right-[4%] top-[12%] hidden rotate-[-6deg] text-ember sm:block"
      >
        {flavor.name}
        <svg viewBox="0 0 60 30" className="ml-1 inline-block h-6 w-12 -scale-x-100" fill="none">
          <path d="M2 4c18 2 34 10 46 22m0 0-8-2m8 2-1-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  );
}
