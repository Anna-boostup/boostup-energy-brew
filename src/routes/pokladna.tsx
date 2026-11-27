import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Building2, Check, CreditCard, FileText, Landmark, MapPin, Package, Truck, User } from "lucide-react";
import { Logo } from "@/components/boostup/Logo";
import { CartLineCard, FreeShippingBar } from "@/components/boostup/CartDrawer";
import { Button } from "@/components/ui/button";
import { CartProvider, useCart } from "@/lib/cart";
import { formatCzk } from "@/lib/products";
import { hasFreeShipping } from "@/lib/shipping";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pokladna")({
  head: () => ({
    meta: [
      { title: "Pokladna | BoostUp" },
      { name: "description", content: "Dokončení nákupu BoostUp Pure Shot — kontakt, doprava a platba." },
      { property: "og:title", content: "Pokladna | BoostUp" },
      { property: "og:description", content: "Dokončení nákupu BoostUp Pure Shot — kontakt, doprava a platba." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <CartProvider>
      <Checkout />
    </CartProvider>
  ),
});

const DELIVERY = [
  { id: "pickup", icon: MapPin, title: "Osobní vyzvednutí (Brno)", note: "Mendelova univerzita, po předchozí domluvě na objednavky@drinkboostup.cz" },
  { id: "zasilkovna", icon: Package, title: "Zásilkovna", note: "Na výdejní místo nebo na adresu" },
];
const PAYMENT = [
  { id: "card", icon: CreditCard, title: "Platební karta", note: "GoPay · včetně Apple Pay a Google Pay" },
  { id: "transfer", icon: Landmark, title: "Bankovní převod", note: "Platba převodem na účet" },
];

function Panel({ icon: Icon, title, aside, children }: { icon: typeof User; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-card border-2 border-forest bg-cream p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 title-card text-forest"><Icon className="size-5" />{title}</h2>
        {aside}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ label, name, required, type = "text", className, autoComplete }: { label: string; name: string; required?: boolean; type?: string; className?: string; autoComplete?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="text-sm font-semibold text-forest-deep">{label}{required && " *"}</span>
      <input name={name} type={type} required={required} autoComplete={autoComplete} className="mt-1.5 h-12 w-full rounded-[10px] border-2 border-forest/20 bg-cream px-4 text-base text-forest-deep outline-none transition-colors focus:border-forest" />
    </label>
  );
}

function Choice({ active, onClick, icon: Icon, title, note }: { active: boolean; onClick: () => void; icon: typeof User; title: string; note: string }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn("flex items-start gap-3 rounded-card border-2 p-4 text-left transition-colors", active ? "border-forest bg-forest/10" : "border-forest/20 hover:border-forest/50")}>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", active ? "bg-forest text-lime" : "bg-lime/50 text-forest")}><Icon className="size-4" /></span>
      <span className="min-w-0">
        <span className="block text-base font-bold text-forest">{title}</span>
        <span className="mt-0.5 block text-sm text-forest-deep/75">{note}</span>
      </span>
      {active && <Check className="ml-auto size-5 shrink-0 text-forest" />}
    </button>
  );
}

function Checkout() {
  const { lines, total } = useCart();
  const [company, setCompany] = useState(false);
  const [sameBilling, setSameBilling] = useState(true);
  const [delivery, setDelivery] = useState("zasilkovna");
  const [payment, setPayment] = useState("card");
  const [sent, setSent] = useState(false);
  const free = hasFreeShipping(total, lines.map((l) => l.packId));

  return (
    <div className="min-h-screen bg-cream text-forest-deep">
      <header className="border-b-2 border-forest">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:h-[72px] lg:px-8">
          <Link to="/" className="text-forest" aria-label="BoostUp – domů"><Logo className="h-6 md:h-7" /></Link>
          <Link to="/" hash="koupit" className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:text-ember"><ArrowLeft className="size-4" />Zpět k výběru</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 lg:px-8 lg:py-14">
        <h1 className="display-md text-forest">Dokončení nákupu</h1>
        {lines.length === 0 ? (
          <div className="mt-8 rounded-card border-2 border-dashed border-forest/40 p-10 text-center">
            <p className="title-card text-forest">Košík je prázdný</p>
            <Button asChild variant="lime" size="lg" className="mt-6"><Link to="/" hash="koupit">Vybrat BoostUp <ArrowRight /></Link></Button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
            <div className="space-y-5">
              <Panel icon={User} title="Kontakt a doručení" aside={
                <div className="flex rounded-full border-2 border-forest/20 p-1 text-sm font-bold">
                  {[{ v: false, l: "Osobní" }, { v: true, l: "Firemní" }].map((o) => (
                    <button key={o.l} type="button" aria-pressed={company === o.v} onClick={() => setCompany(o.v)} className={cn("rounded-full px-4 py-1.5", company === o.v ? "bg-forest text-lime" : "text-forest")}>{o.l}</button>
                  ))}
                </div>
              }>
                <div className="grid gap-4 sm:grid-cols-2">
                  {company && <><Field label="Název firmy" name="company" required autoComplete="organization" /><Field label="IČO" name="ico" required /></>}
                  <Field label="Jméno" name="given" required autoComplete="given-name" />
                  <Field label="Příjmení" name="family" required autoComplete="family-name" />
                  <Field label="E-mail" name="email" type="email" required autoComplete="email" />
                  <Field label="Telefon" name="tel" type="tel" required autoComplete="tel" />
                  <Field label="Ulice a číslo popisné" name="street" required autoComplete="street-address" className="sm:col-span-2" />
                  <Field label="Město" name="city" required autoComplete="address-level2" />
                  <Field label="PSČ" name="zip" required autoComplete="postal-code" />
                </div>
              </Panel>
              <Panel icon={FileText} title="Fakturační údaje" aside={
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-forest">
                  <input type="checkbox" checked={sameBilling} onChange={(e) => setSameBilling(e.target.checked)} className="size-4 accent-[var(--forest)]" />
                  Stejné jako doručovací
                </label>
              }>
                {sameBilling ? <p className="text-base text-forest-deep/75">Fakturu vystavíme na doručovací údaje.</p> : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Jméno a příjmení / firma" name="billName" required className="sm:col-span-2" />
                    <Field label="Ulice a číslo popisné" name="billStreet" required className="sm:col-span-2" />
                    <Field label="Město" name="billCity" required />
                    <Field label="PSČ" name="billZip" required />
                  </div>
                )}
              </Panel>
              <Panel icon={Truck} title="Způsob dopravy">
                <div className="grid gap-3 sm:grid-cols-2">{DELIVERY.map((d) => <Choice key={d.id} active={delivery === d.id} onClick={() => setDelivery(d.id)} icon={d.icon} title={d.title} note={d.note} />)}</div>
              </Panel>
              <Panel icon={company ? Building2 : CreditCard} title="Způsob platby">
                <div className="grid gap-3 sm:grid-cols-2">{PAYMENT.map((p) => <Choice key={p.id} active={payment === p.id} onClick={() => setPayment(p.id)} icon={p.icon} title={p.title} note={p.note} />)}</div>
              </Panel>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-6">
              <div className="rounded-card border-2 border-forest bg-forest p-5 text-cream md:p-6">
                <h2 className="title-card text-lime">Shrnutí</h2>
                <div className="mt-4 space-y-3">{lines.map((l) => <CartLineCard key={l.key} line={l} compact />)}</div>
                <dl className="mt-5 space-y-2 border-t border-cream/30 pt-4 text-base">
                  <div className="flex justify-between"><dt>Mezisoučet</dt><dd className="font-bold">{formatCzk(total)}</dd></div>
                  {(delivery === "pickup" || free) && <div className="flex justify-between"><dt>Doprava</dt><dd className="font-bold">Zdarma</dd></div>}
                </dl>
                <div className="mt-4 flex items-baseline justify-between border-t border-cream/30 pt-4">
                  <span className="title-card">Celkem</span>
                  <span className="text-3xl font-extrabold text-lime">{formatCzk(total)}</span>
                </div>
                <p className="text-sm text-cream/70">včetně DPH{delivery === "zasilkovna" && !free ? ", bez dopravy" : ""}</p>
                <Button type="submit" variant="lime" size="xl" className="mt-5 w-full">Závazně objednat <ArrowRight /></Button>
                {sent && (
                  <p role="status" className="mt-4 rounded-[10px] bg-cream p-3 text-sm font-semibold text-forest-deep">
                    Tahle pokladna se teprve napojuje na náš e-shop, objednávka zatím nebyla odeslána. Napiš nám na objednavky@drinkboostup.cz.
                  </p>
                )}
                <p className="mt-4 text-sm text-cream/70">
                  Odesláním souhlasíš s <Link to="/obchodni-podminky" className="underline">obchodními podmínkami</Link> a <Link to="/ochrana-osobnich-udaju" className="underline">zásadami ochrany osobních údajů</Link>.
                </p>
              </div>
              <FreeShippingBar total={total} packIds={lines.map((l) => l.packId)} />
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}
