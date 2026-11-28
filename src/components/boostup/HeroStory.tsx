import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";

const FOUR_BOTTLES_URL = "/boostup/boostup-four-bottles-cropped.png";

const ABOUT = [
  {
    q: "Co to je?",
    a: "Funkční 60ml shot pro mentální výkon. Stimulanty, adaptogeny, vitamíny a minerály.",
    dot: "bg-bu-lime text-forest",
  },
  {
    q: "Pro koho?",
    a: "Pro dny plné termínů, rozhodování a práce hlavou.",
    dot: "bg-wine text-blush",
  },
  {
    q: "K čemu?",
    a: "Na chvíle, kdy potřebuješ mentálně zabrat a držet svoje tempo.",
    dot: "bg-ember text-bu-cream",
  },
  {
    q: "Mendelka",
    a: "Vyvinuto s odborníky z Mendelovy univerzity. Ready-to-drink, bez míchání.",
    dot: "bg-forest text-bu-lime",
    highlight: true,
  },
];

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function HeroStory() {
  const reducedMotion = useReducedMotion();

  return (
    <section id="top" className="relative overflow-x-clip bg-bu-cream pb-20 pt-32 md:pt-40">
      <div className="mx-auto max-w-6xl px-5 text-center lg:px-8">
        <motion.h1
          initial={reducedMotion ? false : { y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.1, ease: EXPO_OUT, delay: 0.15 }}
          className="display-xl !text-[clamp(2.4rem,7.2vw,6.5rem)] !leading-[1.12] text-forest"
        >
          <span className="relative inline-block">
            PIJ V
            <svg
              aria-hidden
              viewBox="0 0 320 130"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -left-[16%] -top-[20%] h-[140%] w-[132%] text-wine"
              fill="none"
            >
              <path
                d="M196 14C140 4 60 10 26 40 2 62 14 98 70 112c60 15 170 12 222-14 30-16 26-50-6-70C252 8 190 4 132 10"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>{" "}
          MALÝM.
          <br />
          MYSLI VE{" "}
          <span className="relative inline-block">
            VELKÝM.
            <svg
              aria-hidden
              viewBox="0 0 400 20"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -bottom-[0.18em] left-0 h-[0.2em] w-[102%] text-bu-lime"
              fill="none"
            >
              <path
                d="M3 12C90 6 220 4 397 9"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </motion.h1>

        <motion.p
          initial={reducedMotion ? false : { y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.1, ease: EXPO_OUT, delay: 0.25 }}
          className="mx-auto mt-10 max-w-xl text-lg text-forest md:text-xl"
        >
          Funkční 60ml shot pro mentální výkon. Stimulanty, adaptogeny, vitamíny a minerály.
        </motion.p>

        <motion.div
          initial={reducedMotion ? false : { y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.1, ease: EXPO_OUT, delay: 0.35 }}
          className="mt-8 flex flex-wrap justify-center gap-3"
        >
          <Button asChild variant="bu-lime" size="xl">
            <a href="#koupit">
              Koupit BoostUp <ArrowRight />
            </a>
          </Button>
          <Button asChild variant="bu-lime" size="xl" className="bg-bu-cream">
            <a href="#boostup">
              Objev BoostUp <ArrowRight />
            </a>
          </Button>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : { y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.4, ease: EXPO_OUT, delay: 0.4 }}
          className="relative mx-auto mt-16 w-full"
        >
          <div
            aria-hidden
            className="absolute inset-0 translate-x-[6px] translate-y-[6px] rounded-card bg-bu-lime"
          />
          <img
            src={FOUR_BOTTLES_URL}
            alt="Čtyři lahvičky BoostUp Pure Shot: Apple Spice, Berry Riot, Currant Pop a Ginger Twist"
            className="relative w-full rounded-card border-2 border-forest"
            {...({ fetchPriority: "high" } as any)}
          />
        </motion.div>
      </div>

      <span id="boostup" className="block scroll-mt-24" aria-hidden />
      <ul className="mx-auto mt-12 grid max-w-6xl gap-4 px-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {ABOUT.map((item, i) => (
          <motion.li
            key={item.q}
            initial={reducedMotion ? false : { y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.9, ease: EXPO_OUT, delay: 0.7 + i * 0.1 }}
            className={`rounded-card border-2 border-forest p-6 text-left ${
              item.highlight ? "bg-bu-lime shadow-[6px_6px_0_#3A572C]" : "bg-bu-cream"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-forest">0{i + 1}</span>
              <span aria-hidden className={`grid size-8 place-items-center rounded-full ${item.dot}`}>
                <Leaf className="size-3.5" />
              </span>
            </div>
            <h2 className="title-card mt-8 text-forest">{item.q}</h2>
            <p className="mt-2 text-base leading-snug text-forest">{item.a}</p>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
