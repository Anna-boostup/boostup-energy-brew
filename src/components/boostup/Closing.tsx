import { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { PhotoGalleryFrame } from "./PhotoGallery";
const toast = { url: "/boostup/boostup-toast-cutout.webp" };
const vojta = { url: "/boostup/vojta-hlavicka.webp" };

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
        fill="var(--bu-lime)"
        stroke="var(--bu-forest-deep)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    ))}
  </svg>
);

export function Why() {
  return (
    <>
      <section id="proc" className="overflow-x-clip bg-forest py-24 text-bu-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <blockquote>
              <p className="text-2xl font-extrabold uppercase leading-[1.15] text-bu-lime md:text-4xl">
                „Nechtěl jsem vytvořit další energy drink. Chtěl jsem něco pro chvíle, kdy tělo ještě stíhá, ale hlava už ne.“
              </p>
              <p className="mt-6 max-w-xl text-base font-normal leading-relaxed md:text-lg">
                Začalo to jako studentský projekt, dnes z BoostUpu budujeme značku pro lidi, kterým záleží nejen na účinku, ale i na složení.
              </p>
            </blockquote>
            <p className="mt-6 font-semibold">Vojta Hlavačka, CEO</p>
            <Button asChild variant="bu-lime" size="lg" className="mt-8">
              <a href="#koupit">Ochutnej BoostUp <ArrowRight /></a>
            </Button>
          </div>
          <div className="relative mx-auto w-full max-w-sm lg:col-span-5">
            <div aria-hidden className="absolute inset-0 translate-x-[6px] translate-y-[6px] rounded-card bg-bu-lime" />
            <img
              src={vojta.url}
              alt="Vojta Hlavačka, zakladatel BoostUp"
              loading="lazy"
              className="relative aspect-[8/9] w-full rounded-card border-2 border-forest-deep object-cover object-[center_75%]"
            />
          </div>
        </div>
      </section>
      <section className="overflow-x-clip bg-bu-cream pt-24 pb-10 text-forest-deep">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <span className="tag bg-forest text-bu-lime">Komunita</span>
          <h2 className="display-md mt-5 text-forest">BoostUp v akci.</h2>
        </div>
        <PhotoGalleryFrame className="mt-10" />
      </section>
    </>
  );
}

// Answers built only from facts on the current site / label. To be extended with the old site's FAQ.
const FAQ = [
  { q: "Kolik kofeinu BoostUp obsahuje?", a: "Jeden 60ml shot obsahuje 180 mg kofeinu, zhruba tolik jako 2,5 espressa. Vedle něj v BoostUpu najdeš NALT, cholin a Lion’s Mane, které jsme do receptury přidali s myšlenkou na práci hlavou." },
  { q: "Jak dlouho účinek vydrží?", a: "Složení je navržené pro soustředění a energii až na 6 hodin." },
  { q: "Obsahuje umělá sladidla?", a: "Ne. BoostUp neobsahuje umělá sladidla. Sladkost u nás tvoří přírodní koncentráty z ovoce." },
  { q: "Čím jsou shoty dochucené?", a: "Máme ojedinělý způsob dochucování – naše shoty dochucujeme ovocnými koncentráty." },
  { q: "Co je NALT, cholin, houby a adaptogeny?", a: "NALT (N-acetyl-L-tyrosin) je forma aminokyseliny tyrosinu. Cholin je živina, kterou tělo přirozeně využívá. Lion’s Mane a Cordyceps BIO jsou funkční houby. Rhodiola je bylina řazená mezi adaptogeny. Přesné množství všech složek najdeš ve složení a nutričních hodnotách u každé příchutě." },
  { q: "Jaká balení nabízíte?", a: "3, 12 nebo 21 shotů. Balení 21 kusů má dopravu zdarma, předplatné je o 10 % levnější." },
  { q: "Kdo BoostUp vyvinul?", a: "BoostUp vznikl v Brně a byl vyvinut ve spolupráci s odborníky z Mendelovy univerzity." },
];

export function Faq() {
  return (
    <section id="faq" className="bg-bu-cream py-24 text-forest">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <span className="tag bg-bu-lime text-forest">FAQ</span>
          <h2 className="display-md mt-5">Ptáte se.</h2>
        </div>
        <Accordion type="single" collapsible className="lg:col-span-8">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`f${i}`} className="border-b-2 border-forest/20">
              <AccordionTrigger className="py-6 text-left text-lg font-bold hover:no-underline md:text-xl">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-base text-forest">{f.a}</AccordionContent>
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
    <div aria-hidden className="overflow-hidden border-y-2 border-forest bg-bu-lime py-5 text-forest">
      <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-10 whitespace-nowrap text-3xl font-extrabold uppercase motion-reduce:animate-none md:text-5xl">
        {[0, 1].map((k) => words.map((w) => <span key={k + w} className="flex items-center gap-10">{w}<span className="text-forest/40">✦</span></span>))}
      </div>
    </div>
  );
}

export function FinalCta() {
  return (
    <section id="firmy" className="relative overflow-hidden bg-bu-lime text-forest-deep">
      <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 pt-14 lg:grid-cols-12 lg:px-8 lg:pt-14">
        <div className="pb-2 lg:col-span-5 lg:self-center lg:pb-14">
          <span className="tag bg-forest text-bu-lime">Pro firmy</span>
          <h2 className="relative z-10 mt-5 display-md lg:whitespace-nowrap">Vaše vlastní<br />firemní lahvička.</h2>
          <p className="mt-6 max-w-md text-base leading-relaxed">
            Připravíme BoostUp s personalizovanou etiketou pro vaši firmu — na konference, firemní akce, teambuildingy
            nebo jako dárek pro partnery a klienty.
          </p>
          <ul className="mt-6 grid gap-3 text-sm font-semibold leading-snug">
            <li>— Etiketa s vaším logem a barvami</li>
            <li>— Na akce, eventy i jako firemní dárek</li>
            <li>— Domluvíme množství i termín na míru</li>
          </ul>
          <Button asChild variant="forest" size="lg" className="mt-8">
            <a href="mailto:info@drinkboostup.cz?subject=Firemn%C3%AD%20lahvi%C4%8Dka%20BoostUp" aria-label="Napište nám na info@drinkboostup.cz">Napište nám <Mail /></a>
          </Button>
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

const FOOT_COLS = [
  { t: "Navigace", l: [["Příchutě", "/#prichute"], ["Jak funguje", "/#kdy"], ["Složení", "/#slozeni"], ["Naše vize", "/#proc"], ["FAQ", "/#faq"], ["Pro firmy", "/#firmy"]] },
  { t: "Podpora", l: [["VOP", "/obchodni-podminky"], ["Ochrana soukromí", "/ochrana-osobnich-udaju"], ["Cookies", "/cookies"], ["Doprava a platba", "/doprava-a-platba"], ["Odstoupit od smlouvy", "/odstoupeni-od-smlouvy"]] },
];
const SOCIAL = [
  ["Instagram", "https://www.instagram.com/drink_boost_up/"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61567084724538"],
  ["LinkedIn", "https://www.linkedin.com/company/boost-up-czech/"],
];

function Newsletter() {
  const [email, setEmail] = useState("");
  // No newsletter service connected yet: the form opens an e-mail to BoostUp instead of pretending to subscribe.
  return (
    <form
      className="flex min-w-0 w-full max-w-full items-center gap-2 rounded-full border-2 border-forest-deep bg-bu-cream p-1.5 pl-4"
      onSubmit={(e) => {
        e.preventDefault();
        window.location.href = `mailto:info@drinkboostup.cz?subject=Newsletter%20BoostUp&body=${encodeURIComponent(`Chci odebírat novinky: ${email}`)}`;
      }}
    >
      <label htmlFor="nl" className="sr-only">E-mail</label>
      <input id="nl" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tvuj@email.cz" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-forest-deep outline-none placeholder:text-forest-deep/50" />
      <Button type="submit" variant="bu-lime" size="sm" className="shrink-0">
        Odebírat <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}

const linkCls = "block text-sm text-bu-cream/85 transition hover:text-bu-lime";
const headCls = "mb-3 text-sm font-bold uppercase tracking-normal text-bu-lime";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-forest-deep text-bu-cream">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-12 pt-16 pb-16 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <h2 className="display-md">Odebírej. Ochutnávej. <span className="relative inline-block">Buď v obraze.
              <svg aria-hidden viewBox="0 0 400 20" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.25em] left-0 h-[0.2em] w-full text-bu-lime" fill="none"><path d="M3 12C90 6 220 4 397 9" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
            </span></h2>
            <div className="mt-8 flex gap-5 text-sm">
              {SOCIAL.map(([n, h]) => (
                <a key={n} className="hover:text-bu-lime" href={h} target="_blank" rel="noreferrer">{n}</a>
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
                    <a key={n} className={linkCls} href={h}>{n}</a>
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
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-bu-cream/15 py-7 text-xs leading-relaxed text-bu-cream/80">
          <p>© {new Date().getFullYear()} BoostUp Supplements s.r.o. Všechna práva vyhrazena.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a className="inline-flex min-h-11 items-center rounded-full border-2 border-bu-lime px-5 text-sm font-bold text-bu-lime transition hover:bg-bu-lime hover:text-forest-deep" href="/odstoupeni-od-smlouvy">Odstoupit od smlouvy</a>
            <a className="hover:text-bu-lime" href="/obchodni-podminky">Obchodní podmínky</a>
            <a className="hover:text-bu-lime" href="/ochrana-osobnich-udaju">Ochrana osobních údajů</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
