import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { CheckCircle, Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";
import "@/styles/boostup-home.css";

interface Receipt {
  submittedAt: string;
  confirmationSent: boolean;
}

const inputCls =
  "mt-1.5 w-full rounded-xl border-2 border-forest bg-bu-cream px-4 py-3 font-semibold text-forest-deep outline-none placeholder:text-forest-deep/60 focus:ring-2 focus:ring-forest";
const labelCls = "text-sm font-bold text-forest-deep";

/** Zastaví předplatné, jen pokud odstoupení míří na objednávku předplatného. */
async function stopSubscription(orderId: string, email: string) {
  const call = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/subscription-cancel-public", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, email, ...body }),
    });
    return res.ok ? res.json() : null;
  };
  const info = await call({ action: "lookup" });
  if (info?.isSubscriptionOrder && info?.hasActiveSubscription) {
    await call({ action: "cancel", immediate: true });
  }
}

const WithdrawalForm = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const prefill = (location.state || {}) as { orderId?: string; email?: string; name?: string };

  const [step, setStep] = useState<"form" | "review" | "done">("form");
  const [data, setData] = useState({
    customerName: prefill.name || searchParams.get("name") || "",
    orderId: prefill.orderId || searchParams.get("orderId") || "",
    customerEmail: prefill.email || searchParams.get("email") || "",
    itemsDescription: "",
    bankAccount: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  // Po změně kroku přesunout čtečku i pohled na nový nadpis
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    headingRef.current?.focus();
  }, [step]);

  const set = (key: keyof typeof data) => (value: string) => setData((prev) => ({ ...prev, [key]: value }));

  const review = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.trim()])) as typeof data;
    setData(trimmed);
    // Některé vestavěné prohlížeče (Facebook, Instagram) kontrolu required vynechají
    if (!trimmed.customerName || !trimmed.orderId || !trimmed.customerEmail) {
      setError("Vyplňte prosím jméno, číslo objednávky a e-mail.");
      return;
    }
    setError("");
    setStep("review");
  };

  const confirm = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "withdrawal_request", ...data }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 400 && result?.error) {
        setError(result.error);
        return;
      }
      if (!response.ok || !result?.submittedAt) throw new Error("Withdrawal request failed");

      setReceipt({ submittedAt: result.submittedAt, confirmationSent: result.confirmationSent !== false });
      setStep("done");
      // Předplatné nemusí existovat, na přijaté odstoupení to nemá vliv
      void stopSubscription(data.orderId, data.customerEmail).catch(() => {});
    } catch {
      setError("Odstoupení se nepodařilo odeslat. Zkuste to znovu, nebo nám ho pošlete na info@drinkboostup.cz.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const summary = (
    <dl className="space-y-3">
      {(
        [
          ["Jméno a příjmení", data.customerName],
          ["Číslo objednávky", data.orderId],
          ["E-mail pro potvrzení", data.customerEmail],
          ["Vracené zboží", data.itemsDescription || "Celá objednávka"],
          ...(data.bankAccount ? [["Účet pro vrácení peněz", data.bankAccount]] : []),
          ...(receipt
            ? [["Odesláno", new Date(receipt.submittedAt).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })]]
            : []),
        ] as [string, string][]
      ).map(([label, value]) => (
        <div key={label} className="grid gap-x-4 sm:grid-cols-[12rem_1fr]">
          <dt className="text-forest-deep/85">{label}</dt>
          <dd className="whitespace-pre-wrap break-words font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );

  const errorBox = error && (
    <p role="alert" className="rounded-xl border-2 border-red-700 bg-white p-4 font-semibold text-red-800">
      {error}
    </p>
  );

  return (
    <main className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep print:bg-white">
      <SEO
        title="Odstoupit od smlouvy | BoostUp"
        description="Odstoupení od kupní smlouvy online, bez registrace. Potvrzení přijde hned e-mailem."
      />

      <div className={step === "done" ? "mx-auto max-w-2xl px-6 py-14" : "mx-auto max-w-2xl px-6 py-14 print:hidden"}>
        <Link to="/" className="mb-10 inline-block font-semibold underline-offset-4 hover:underline print:hidden">
          ← Zpět na BoostUp
        </Link>
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-extrabold outline-none md:text-5xl">
          {step === "form" && "Odstoupit od smlouvy"}
          {step === "review" && "Zkontrolujte údaje"}
          {step === "done" && "Odstoupení jsme přijali"}
        </h1>

        {step === "form" && (
          <>
            <p className="mt-4 leading-relaxed">
              Do 14 dnů od převzetí zboží můžete od smlouvy odstoupit bez udání důvodu. Účet k tomu nepotřebujete.
            </p>
            <form onSubmit={review} className="mt-8 space-y-5 rounded-card border-2 border-forest p-6">
              <div>
                <label htmlFor="w-name" className={labelCls}>Jméno a příjmení</label>
                <input id="w-name" required maxLength={200} autoComplete="name" value={data.customerName}
                  onChange={(e) => set("customerName")(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="w-order" className={labelCls}>Číslo objednávky</label>
                <input id="w-order" required maxLength={100} placeholder="BUP…" aria-describedby="w-order-hint" value={data.orderId}
                  onChange={(e) => set("orderId")(e.target.value)} className={inputCls} />
                <p id="w-order-hint" className="mt-1.5 text-sm text-forest-deep/85">Najdete ho v e-mailu s potvrzením objednávky.</p>
              </div>
              <div>
                <label htmlFor="w-email" className={labelCls}>E-mail pro potvrzení</label>
                <input id="w-email" type="email" required maxLength={254} autoComplete="email" value={data.customerEmail}
                  onChange={(e) => set("customerEmail")(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="w-items" className={labelCls}>Vracíte jen část zboží? (nepovinné)</label>
                <textarea id="w-items" rows={3} maxLength={2000} aria-describedby="w-items-hint" value={data.itemsDescription}
                  onChange={(e) => set("itemsDescription")(e.target.value)} className={inputCls} />
                <p id="w-items-hint" className="mt-1.5 text-sm text-forest-deep/85">Když pole necháte prázdné, týká se odstoupení celé objednávky.</p>
              </div>
              <div>
                <label htmlFor="w-account" className={labelCls}>Účet pro vrácení peněz (nepovinné)</label>
                <input id="w-account" maxLength={100} aria-describedby="w-account-hint" value={data.bankAccount}
                  onChange={(e) => set("bankAccount")(e.target.value)} className={inputCls} />
                <p id="w-account-hint" className="mt-1.5 text-sm text-forest-deep/85">Bez něj peníze vrátíme stejným způsobem, jakým jste platili.</p>
              </div>
              {errorBox}
              <Button type="submit" variant="bu-lime">Pokračovat</Button>
            </form>
            <p className="mt-8 text-sm leading-relaxed">
              Radši na papíře?{" "}
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 font-bold underline underline-offset-4">
                <Printer className="size-4" aria-hidden /> Vytisknout vzorový formulář
              </button>
            </p>
          </>
        )}

        {step === "review" && (
          <div className="mt-8 space-y-6 rounded-card border-2 border-forest p-6">
            <p className="leading-relaxed">Tímto odstupuji od smlouvy k této objednávce:</p>
            {summary}
            {errorBox}
            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="bu-lime" onClick={confirm} disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Potvrdit odstoupení od smlouvy
              </Button>
              <Button type="button" variant="outline" className="!rounded-full border-2 border-forest bg-transparent text-forest-deep"
                onClick={() => { setError(""); setStep("form"); }} disabled={isSubmitting}>
                Upravit údaje
              </Button>
            </div>
          </div>
        )}

        {step === "done" && receipt && (
          <div className="mt-8 space-y-6">
            <div className="flex items-start gap-3 rounded-card border-2 border-forest bg-bu-lime/40 p-6">
              <CheckCircle className="mt-0.5 size-6 shrink-0 text-forest" aria-hidden />
              <p className="leading-relaxed">
                {receipt.confirmationSent
                  ? <>Potvrzení jsme poslali na <b className="break-all">{data.customerEmail}</b>.</>
                  : "Odstoupení máme zaznamenané, jen se nepodařilo odeslat potvrzovací e-mail. Uložte si prosím tuto stránku, potvrzení vám pošleme."}
              </p>
            </div>
            <div className="rounded-card border-2 border-forest p-6">{summary}</div>
            <div className="leading-relaxed">
              <h2 className="text-xl font-bold">Co dál</h2>
              <p className="mt-2">Zboží pošlete nejpozději do 14 dnů na adresu:</p>
              <p className="mt-2 font-bold">BoostUp Supplements s.r.o., Chaloupkova 3002/1a, Královo Pole, 612 00 Brno</p>
            </div>
            <Button type="button" variant="outline" onClick={() => window.print()} className="!rounded-full border-2 border-forest bg-transparent text-forest-deep print:hidden">
              <Printer className="size-4" aria-hidden /> Vytisknout potvrzení
            </Button>
          </div>
        )}
      </div>

      {/* Vzorový formulář pro tisk, zákon ho vyžaduje vedle online odstoupení */}
      {step !== "done" && (
        <section className="hidden p-8 font-serif text-black print:block" data-testid="withdrawal-print">
          <h2 className="text-2xl font-bold">Oznámení o odstoupení od smlouvy</h2>
          <p className="mt-6">
            <b>Adresát:</b> BoostUp Supplements s.r.o., Chaloupkova 3002/1a, Královo Pole, 612 00 Brno, IČO 24045560,
            info@drinkboostup.cz
          </p>
          <p className="mt-6">Oznamuji, že tímto odstupuji od smlouvy o nákupu tohoto zboží:</p>
          {[
            ["Zboží", data.itemsDescription],
            ["Číslo objednávky", data.orderId],
            ["Datum objednání / převzetí", ""],
            ["Jméno a příjmení", data.customerName],
            ["Adresa", ""],
            ["E-mail", data.customerEmail],
            ["Účet pro vrácení peněz (nepovinné)", data.bankAccount],
            ["Datum", ""],
            ["Podpis (jen v listinné podobě)", ""],
          ].map(([label, value]) => (
            <p key={label} className="mt-6 flex gap-3">
              <span className="shrink-0">{label}:</span>
              <span className="flex-1 border-b border-dotted border-black">{value}</span>
            </p>
          ))}
        </section>
      )}
    </main>
  );
};

export default WithdrawalForm;
