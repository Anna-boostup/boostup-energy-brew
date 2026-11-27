import { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FLAVORS } from "@/lib/products";
import { PhotoGalleryFrame } from "./PhotoGallery";
import { Logo } from "./Logo";
import toast from "@/assets/boostup-toast-cutout.webp.asset.json";
import vojta from "@/assets/vojta-hlavicka.webp.asset.json";

const Q = ({ close }: { close?: boolean }) => (
  <svg
    aria-hidden
    viewBox="0 0 60 44"
    className={`inline-block h-[0.6em] w-[0.82em] ${close ? "ml-2 -translate-y-[0.55em] rotate-180" : "mr-3 translate-y-[0.05em]"}`}
  >
    {[2, 32].map((x) => (
      <path
        key={x}
        transform={`translate(${x} 2)`}
        d="M12 0C19 0 24 5.5 24 13c0 12-8 22-19 27l-3-4c6-3.5 10-8 11-13.5C5.5 22 0 17.5 0 11.5 0 5 5.5 0 12 0Z"
        fill="var(--lime)"
        stroke="var(--forest-deep)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    ))}
  </svg>
);

export function Why() {
  return (
    <>
      <section id="proc" className="overflow-x-clip bg-forest py-24 text-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <blockquote>
              <p className="text-2xl font-extrabold uppercase leading-[1.15] text-lime md:text-4xl">
                „Nechtěl jsem vytvořit další energy drink. Chtěl jsem něco pro chvíle, kdy tělo ještě stíhá, ale hlava už ne.“
              </p>
              <p className="mt-6 max-w-xl text-lg font-semibold leading-relaxed md:text-xl">
                Začalo to jako studentský projekt, dnes z BoostUpu budujeme značku pro lidi, kteří chtějí zvládnout víc.
              </p>
            </blockquote>
            <p className="mt-6 font-semibold">Vojta Hlavička, CEO</p>
            <Button asChild variant="lime" size="lg" className="mt-8">
              <a href="#koupit">Ochutnej BoostUp <ArrowRight /></a>
            </Button>
          </div>
          <div className="relative mx-auto w-full max-w-sm lg:col-span-5">
            <div aria-hidden className="absolute inset-0 translate-x-[6px] translate-y-[6px] rounded-card bg-lime" />
            <img
              src={vojta.url}
              alt="Vojta Hlavička, zakladatel BoostUp"
              loading="lazy"
              className="relative aspect-[8/9] w-full rounded-card border-2 border-forest-deep object-cover object-[center_75%]"
            />
          </div>
        </div>
      </section>
      <section className="overflow-x-clip bg-cream pt-24 pb-10 text-forest-deep">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <span className="tag bg-forest text-lime">Komunita</span>
          <h2 className="display-md mt-5">BoostUp v akci.</h2>
        </div>
        <PhotoGalleryFrame className="mt-10" />
      </section>
    </>
  );
}

// Answers built only from facts on the current site / label. To be extended with the old site's FAQ.
const FAQ = [
  { q: "Kolik kofeinu BoostUp obsahuje?", a: "Jeden 60ml shot odpovídá síle přibližně 2,5 espressa. Kofein je kombinovaný s L-theaninem pro plynulejší průběh." },
  { q: "Jak dlouho účinek vydrží?", a: "Složení je navržené pro soustředění a energii až na 6 hodin." },
  { q: "Obsahuje umělá sladidla?", a: "Ne. BoostUp neobsahuje umělá sladidla ani konzervanty." },
  { q: "Čím jsou shoty dochucené?", a: "Máme ojedinělý způsob dochucování – naše shoty dochucujeme ovocnými koncentráty." },
  { q: "Co je NALT, cholin, houby a adaptogeny?", a: "NALT (N-acetyl-L-tyrosin) je forma aminokyseliny tyrosinu. Cholin je živina, kterou tělo přirozeně využívá. Lion’s Mane a Cordyceps BIO jsou funkční houby. Rhodiola je bylina řazená mezi adaptogeny. Přesné množství všech složek najdeš ve složení a nutričních hodnotách u každé příchutě." },
  { q: "Jaká balení nabízíte?", a: "3, 12 nebo 21 shotů. Balení 21 kusů má dopravu zdarma, předplatné je o 10 % levnější." },
  { q: "Kdo BoostUp vyvinul?", a: "BoostUp vznikl v Brně a byl vyvinut ve spolupráci s odborníky z Mendelovy univerzity." },
];

export function Faq() {
  return (
    <section id="faq" className="bg-cream py-24 text-forest-deep">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <span className="tag bg-lime text-forest-deep">FAQ</span>
          <h2 className="display-md mt-5">Ptáte se.</h2>
        </div>
        <Accordion type="single" collapsible className="lg:col-span-8">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`f${i}`} className="border-b-2 border-forest/20">
              <AccordionTrigger className="py-6 text-left text-lg font-bold hover:no-underline md:text-xl">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-base text-forest-deep/80">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

export function LimeStrip() {
  const words = ["Pij v malým", "Mysli ve velkým", "Pure Shot 60 ml", "Made in Brno"];
  return (
    <div aria-hidden className="overflow-hidden border-y-2 border-forest bg-lime py-5 text-forest">
      <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-10 whitespace-nowrap text-3xl font-extrabold uppercase motion-reduce:animate-none md:text-5xl">
        {[0, 1].map((k) => words.map((w) => <span key={k + w} className="flex items-center gap-10">{w}<span className="text-forest/40">✦</span></span>))}
      </div>
    </div>
  );
}

export function FinalCta() {
  return (
    <section id="firmy" className="relative overflow-hidden bg-lime text-forest-deep">
      <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 pt-14 lg:grid-cols-12 lg:px-8">
        <div className="pb-2 lg:col-span-5 lg:self-center lg:pb-14">
          <span className="tag bg-forest text-lime">Pro firmy</span>
          <h2 className="mt-4 display-md">Vaše vlastní firemní lahvička.</h2>
          <p className="mt-4 max-w-md text-base leading-relaxed">
            Připravíme BoostUp s personalizovanou etiketou pro vaši firmu — na konference, firemní akce, teambuildingy
            nebo jako dárek pro partnery a klienty.
          </p>
          <ul className="mt-4 space-y-1.5 text-sm font-semibold">
            <li>— Etiketa s vaším logem a barvami</li>
            <li>— Na akce, eventy i jako firemní dárek</li>
            <li>— Domluvíme množství i termín na míru</li>
          </ul>
          <a
            href="mailto:info@drinkboostup.cz?subject=Firemn%C3%AD%20lahvi%C4%8Dka%20BoostUp"
            className="mt-7 cta-lead cta-lead-ember inline-flex items-center gap-3 rounded-full border-2 border-forest-deep bg-forest px-8 py-4 text-lg font-bold text-cream transition-all duration-300 hover:-translate-y-0.5"
          >
            <Mail className="size-5" /> Napište nám na info@drinkboostup.cz
          </a>
        </div>
        <div className="lg:col-span-7">
          <img
            src={toast.url}
            alt="Dvě lahvičky BoostUp při přípitku"
            loading="lazy"
            className="mx-auto block w-full max-w-none lg:w-[115%] lg:max-w-[860px]"
          />
        </div>
      </div>
    </section>
  );
}

const OLD = "https://www.drinkboostup.cz";
const FOOT_COLS = [
  { t: "Navigace", l: [["O nás", "/#mise"], ["Produkty", "/#produkty"], ["3B Koncept", "/#3b"], ["Blog", "/blog"], ["Kontakt", "/#kontakt"]] },
  { t: "Podpora", l: [["VOP", "/obchodni-podminky"], ["Ochrana soukromí", "/ochrana-osobnich-udaju"], ["Cookies", "/cookies"], ["Doprava a platba", "/doprava-a-platba"]] },
];
const SOCIAL = [
  ["Instagram", "https://www.instagram.com/boost_up_czech/"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61567084724538"],
  ["LinkedIn", "https://www.linkedin.com/company/boost-up-czech/"],
];

function Newsletter() {
  const [email, setEmail] = useState("");
  // No newsletter service connected yet: the form opens an e-mail to BoostUp instead of pretending to subscribe.
  return (
    <form
      className="flex w-full items-center gap-2 rounded-full bg-cream p-1.5 pl-5"
      onSubmit={(e) => {
        e.preventDefault();
        window.location.href = `mailto:info@drinkboostup.cz?subject=Newsletter%20BoostUp&body=${encodeURIComponent(`Chci odebírat novinky: ${email}`)}`;
      }}
    >
      <label htmlFor="nl" className="sr-only">E-mail</label>
      <input id="nl" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tvuj@email.cz" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-forest-deep outline-none placeholder:text-forest-deep/50" />
      <button type="submit" className="cta-lead cta-lead-ember inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-forest-deep transition">
        Odebírat <ArrowRight className="size-4" />
      </button>
    </form>
  );
}

const linkCls = "block text-sm text-cream/85 transition hover:text-lime";
const headCls = "mb-3 text-sm font-bold uppercase tracking-normal text-lime";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-forest-deep text-cream">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid gap-10 pt-14 pb-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="display-md">Fresh drops. First sips.</h2>
            <p className="mt-3 max-w-sm text-sm text-cream/70">
              6 hodin soustředění a čisté energie ze stimulantů. Síla 2,5 espressa bez nervozity. Žádná umělá sladidla a aromata.
            </p>
            <div className="mt-4 flex gap-5 text-sm">
              {SOCIAL.map(([n, h]) => (
                <a key={n} className="hover:text-lime" href={h} target="_blank" rel="noreferrer">{n}</a>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7">
            <Newsletter />
            <div className="mt-8 grid gap-8 sm:grid-cols-3">
              {FOOT_COLS.map((c) => (
                <div key={c.t} className="space-y-1.5">
                  <p className={headCls}>{c.t}</p>
                  {c.l.map(([n, h]) => (
                    <a key={n} className={linkCls} href={["/obchodni-podminky", "/ochrana-osobnich-udaju", "/cookies", "/doprava-a-platba"].includes(h ?? "") ? h : OLD + h}>{n}</a>
                  ))}
                </div>
              ))}
              <div className="space-y-1.5">
                <p className={headCls}>Kontakt</p>
                <a className={linkCls} href="mailto:info@drinkboostup.cz">info@drinkboostup.cz</a>
                <a className={linkCls} href="tel:+420775222037">+420 775 222 037</a>
                <a className={linkCls} href="https://www.google.com/maps/search/?api=1&query=Chaloupkova+3002/1a,+612+00+Brno" target="_blank" rel="noreferrer">
                  Chaloupkova 3002/1a, Královo Pole, 612 00 Brno, Czech Republic
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-cream/15 py-5 text-sm uppercase tracking-normal text-cream/80">
          <p>© 2024 BoostUp Supplements s.r.o. Všechna práva vyhrazena.</p>
          <div className="flex gap-6">
            <a className="hover:text-lime" href="/obchodni-podminky">Obchodní podmínky</a>
            <a className="hover:text-lime" href="/ochrana-osobnich-udaju">Ochrana osobních údajů</a>
          </div>
        </div>
      </div>
      <div aria-hidden className="mt-4 flex h-[8vw] justify-center overflow-hidden px-5">
        <Logo className="h-auto w-[78vw] max-w-none self-start text-lime" />
      </div>
    </footer>
  );
}
