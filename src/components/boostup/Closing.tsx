import { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { PhotoGalleryFrame } from "./PhotoGallery";

const TOAST_URL = "/boostup/boostup-toast-cutout.webp";
const VOJTA_URL = "/boostup/vojta-hlavicka.webp";

export function Why() {
  return (
    <>
      <section id="proc" className="overflow-x-clip bg-forest py-24 text-bu-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <blockquote>
              <p className="text-2xl font-extrabold uppercase leading-[1.15] text-bu-lime md:text-4xl">
                „Nechtěl jsem vytvořit další energy drink. Chtěl jsem něco pro chvíle, kdy tělo
                ještě stíhá, ale hlava už ne.“
              </p>
              <p className="mt-6 max-w-xl text-base font-normal leading-relaxed md:text-lg">
                Začalo to jako studentský projekt, dnes z BoostUpu budujeme značku pro lidi, kteří
                chtějí zvládnout víc.
              </p>
            </blockquote>
            <p className="mt-6 font-semibold">Vojta Hlavička, CEO</p>
            <Button asChild variant="bu-lime" size="lg" className="mt-8">
              <a href="#koupit">
                Ochutnej BoostUp <ArrowRight />
              </a>
            </Button>
          </div>
          <div className="relative mx-auto w-full max-w-sm lg:col-span-5">
            <div
              aria-hidden
              className="absolute inset-0 translate-x-[6px] translate-y-[6px] rounded-card bg-bu-lime"
            />
            <img
              src={VOJTA_URL}
              alt="Vojta Hlavička, zakladatel BoostUp"
              loading="lazy"
              className="relative aspect-[8/9] w-full rounded-card border-2 border-forest-deep object-cover object-[center_75%]"
            />
          </div>
        </div>
      </section>
      <section className="overflow-x-clip bg-bu-cream pb-10 pt-24 text-forest-deep">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <span className="tag bg-forest text-bu-lime">Komunita</span>
          <h2 className="display-md mt-5 text-forest">BoostUp v akci.</h2>
        </div>
        <PhotoGalleryFrame className="mt-10" />
      </section>
    </>
  );
}

const FAQ = [
  {
    q: "Kolik kofeinu BoostUp obsahuje?",
    a: "Jeden 60ml shot odpovídá síle přibližně 2,5 espressa. Kofein je kombinovaný s L-theaninem pro plynulejší průběh.",
  },
  {
    q: "Jak dlouho účinek vydrží?",
    a: "Složení je navržené pro soustředění a energii až na 6 hodin.",
  },
  {
    q: "Obsahuje umělá sladidla?",
    a: "Ne. BoostUp neobsahuje umělá sladidla ani konzervanty.",
  },
  {
    q: "Čím jsou shoty dochucené?",
    a: "Máme ojedinělý způsob dochucování – naše shoty dochucujeme ovocnými koncentráty.",
  },
  {
    q: "Co je NALT, cholin, houby a adaptogeny?",
    a: "NALT (N-acetyl-L-tyrosin) je forma aminokyseliny tyrosinu. Cholin je živina, kterou tělo přirozeně využívá. Lion’s Mane a Cordyceps BIO jsou funkční houby. Rhodiola je bylina řazená mezi adaptogeny. Přesné množství všech složek najdeš ve složení a nutričních hodnotách u každé příchutě.",
  },
  {
    q: "Jaká balení nabízíte?",
    a: "3, 12 nebo 21 shotů. Balení 21 kusů má dopravu zdarma, předplatné je o 10 % levnější.",
  },
  {
    q: "Kdo BoostUp vyvinul?",
    a: "BoostUp vznikl v Brně a byl vyvinut ve spolupráci s odborníky z Mendelovy univerzity.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="bg-bu-cream py-24 text-forest-deep">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <span className="tag bg-bu-lime text-forest-deep">FAQ</span>
          <h2 className="display-md mt-5 text-forest">Ptáte se.</h2>
        </div>
        <Accordion type="single" collapsible className="lg:col-span-8">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`f${i}`} className="border-b-2 border-forest/20">
              <AccordionTrigger className="py-6 text-left text-lg font-bold hover:no-underline md:text-xl">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-base text-forest-deep/80">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section id="firmy" className="relative overflow-hidden bg-bu-lime text-forest-deep">
      <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 pt-14 lg:grid-cols-12 lg:px-8">
        <div className="pb-2 lg:col-span-5 lg:self-center lg:pb-14">
          <span className="tag bg-forest text-bu-lime">Pro firmy</span>
          <h2 className="display-md mt-5">
            Vaše vlastní
            <br />
            firemní lahvička.
          </h2>
          <p className="mt-6 max-w-md text-base leading-relaxed">
            Připravíme BoostUp s personalizovanou etiketou pro vaši firmu — na konference, firemní
            akce, teambuildingy nebo jako dárek pro partnery a klienty.
          </p>
          <ul className="mt-6 grid gap-3 text-sm font-semibold leading-snug sm:grid-cols-2">
            <li>— Etiketa s vaším logem a barvami</li>
            <li>— Na akce, eventy i jako firemní dárek</li>
            <li>— Domluvíme množství i termín na míru</li>
          </ul>
          <Button asChild variant="forest" size="lg" className="mt-8">
            <a
              href="mailto:info@drinkboostup.cz?subject=Firemn%C3%AD%20lahvi%C4%8Dka%20BoostUp"
              aria-label="Napište nám na info@drinkboostup.cz"
            >
              Napište nám <Mail />
            </a>
          </Button>
        </div>
        <div className="lg:col-span-7">
          <img
            src={TOAST_URL}
            alt="Dvě lahvičky BoostUp při přípitku"
            loading="lazy"
            className="mx-auto block w-full max-w-none xl:w-[110%] xl:max-w-[820px]"
          />
        </div>
      </div>
    </section>
  );
}

const FOOT_COLS: { t: string; l: { label: string; href: string; anchor?: boolean }[] }[] = [
  {
    t: "Navigace",
    l: [
      { label: "O nás", href: "#proc", anchor: true },
      { label: "Produkty", href: "#prichute", anchor: true },
      { label: "Složení", href: "#slozeni", anchor: true },
      { label: "Pro firmy", href: "#firmy", anchor: true },
    ],
  },
  {
    t: "Podpora",
    l: [
      { label: "VOP", href: "/obchodni-podminky" },
      { label: "Ochrana soukromí", href: "/ochrana-osobnich-udaju" },
      { label: "Cookies", href: "/cookies" },
      { label: "Doprava a platba", href: "/doprava-a-platba" },
      { label: "Reklamace a vrácení", href: "/reklamace" },
    ],
  },
];

const SOCIAL = [
  ["Instagram", "https://www.instagram.com/boost_up_czech/"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61567084724538"],
  ["LinkedIn", "https://www.linkedin.com/company/boost-up-czech/"],
] as const;

function Newsletter() {
  const [email, setEmail] = useState("");
  return (
    <form
      className="flex w-full min-w-0 items-center gap-1.5 rounded-full border-2 border-forest-deep bg-bu-cream p-1.5 pl-3.5 sm:gap-2 sm:pl-4"
      onSubmit={(e) => {
        e.preventDefault();
        window.location.href = `mailto:info@drinkboostup.cz?subject=Newsletter%20BoostUp&body=${encodeURIComponent(`Chci odebírat novinky: ${email}`)}`;
      }}
    >
      <label htmlFor="nl" className="sr-only">
        E-mail
      </label>
      <input
        id="nl"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="tvuj@email.cz"
        className="w-0 min-w-0 flex-1 bg-transparent py-2 text-sm text-forest-deep outline-none placeholder:text-forest-deep/50"
      />
      <Button
        type="submit"
        variant="bu-lime"
        size="sm"
        className="shrink-0 px-3 text-xs sm:px-4 sm:text-sm"
      >
        Odebírat <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}

const linkCls = "block break-words text-sm text-bu-cream/85 transition hover:text-bu-lime";
const headCls = "mb-3 text-sm font-bold uppercase tracking-normal text-bu-lime";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-forest-deep text-bu-cream">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid gap-12 pb-16 pt-16 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <h2 className="display-md">Fresh drops. First sips.</h2>
            <p className="mt-3 max-w-sm text-sm text-bu-cream/70">
              6 hodin soustředění a čisté energie ze stimulantů. Síla 2,5 espressa bez nervozity.
              Žádná umělá sladidla a aromata.
            </p>
            <div className="mt-4 flex flex-wrap gap-5 text-sm">
              {SOCIAL.map(([n, h]) => (
                <a key={n} className="hover:text-bu-lime" href={h} target="_blank" rel="noreferrer">
                  {n}
                </a>
              ))}
            </div>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <Newsletter />
            <div className="mt-8 grid gap-8 sm:grid-cols-3">
              {FOOT_COLS.map((c) => (
                <div key={c.t} className="space-y-1.5">
                  <p className={headCls}>{c.t}</p>
                  {c.l.map((item) =>
                    item.anchor ? (
                      <a key={item.label} className={linkCls} href={item.href}>
                        {item.label}
                      </a>
                    ) : (
                      <Link key={item.label} className={linkCls} to={item.href}>
                        {item.label}
                      </Link>
                    )
                  )}
                </div>
              ))}
              <div className="space-y-1.5">
                <p className={headCls}>Kontakt</p>
                <a className={linkCls} href="mailto:info@drinkboostup.cz">
                  info@drinkboostup.cz
                </a>
                <a className={linkCls} href="tel:+420775222037">
                  +420 775 222 037
                </a>
                <a
                  className={linkCls}
                  href="https://www.google.com/maps/search/?api=1&query=Chaloupkova+3002/1a,+612+00+Brno"
                  target="_blank"
                  rel="noreferrer"
                >
                  Chaloupkova 3002/1a, Královo Pole, 612 00 Brno, Czech Republic
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-bu-cream/15 py-7 text-xs leading-relaxed text-bu-cream/80">
          <p>© {new Date().getFullYear()} BoostUp Supplements s.r.o. Všechna práva vyhrazena.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-bu-cream/75">
              v{typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev"}
              {typeof __COMMIT_SHA__ !== "undefined" ? " · " + __COMMIT_SHA__ : ""}
            </span>
            <Link className="hover:text-bu-lime" to="/obchodni-podminky">
              Obchodní podmínky
            </Link>
            <Link className="hover:text-bu-lime" to="/ochrana-osobnich-udaju">
              Ochrana osobních údajů
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
