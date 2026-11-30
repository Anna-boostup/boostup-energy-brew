import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Search, XCircle, CheckCircle, UserPlus } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Link } from "react-router-dom";
import { SEO } from "@/components/SEO";
import "@/styles/boostup-home.css";

const SubscriptionCancel = () => {
  const { toast } = useToast();
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<any>(null);
  const [done, setDone] = useState<string | null>(null);

  const call = async (action: string, immediate = false) => {
    setBusy(true);
    try {
      const res = await fetch("/api/subscription-cancel-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, email, action, immediate }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          title: "Chyba",
          description: data?.error || "Zkuste to prosím znovu.",
          variant: "destructive",
        });
        return null;
      }
      return data;
    } catch (e: any) {
      toast({
        title: "Chyba",
        description: e?.message || "Zkuste to prosím znovu.",
        variant: "destructive",
      });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const lookup = async () => {
    setDone(null);
    setInfo(null);
    const data = await call("lookup");
    if (data) setInfo(data);
  };
  const cancel = async () => {
    const data = await call("cancel", false);
    if (data?.ok) {
      setDone(data.message);
      setInfo(null);
    }
  };

  return (
    <main className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep">
      <SEO title="Zrušení předplatného | BoostUp" />
      <div className="mx-auto max-w-2xl px-6 py-14">
        <Link to="/" className="mb-10 inline-block font-semibold underline-offset-4 hover:underline">
          ← Zpět na BoostUp
        </Link>
        <h1 className="text-3xl font-extrabold uppercase md:text-5xl">Zrušení předplatného</h1>
        <p className="mt-3 leading-relaxed text-forest-deep/85">
          Předplatné zrušíte i bez účtu — zadejte číslo objednávky a e-mail, na který bylo předplatné založené.
        </p>

        {done ? (
          <div className="mt-8 flex items-start gap-3 rounded-card border-2 border-forest bg-bu-lime/40 p-6">
            <CheckCircle className="mt-0.5 size-6 shrink-0 text-forest" />
            <div>
              <p className="font-bold">Hotovo</p>
              <p className="mt-1 text-sm text-forest-deep/85">{done}</p>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-5 rounded-card border-2 border-forest bg-bu-cream p-6">
            <div>
              <label htmlFor="sub-order-id" className="text-xs font-bold uppercase tracking-wider text-forest-deep/85">
                Číslo objednávky
              </label>
              <input
                id="sub-order-id"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="BUP..."
                className="mt-1.5 w-full rounded-xl border-2 border-forest bg-bu-cream px-4 py-3 font-semibold text-forest-deep outline-none placeholder:text-forest-deep/45 focus:ring-2 focus:ring-forest"
              />
            </div>
            <div>
              <label htmlFor="sub-email" className="text-xs font-bold uppercase tracking-wider text-forest-deep/85">
                E-mail
              </label>
              <input
                id="sub-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vas@email.cz"
                className="mt-1.5 w-full rounded-xl border-2 border-forest bg-bu-cream px-4 py-3 font-semibold text-forest-deep outline-none placeholder:text-forest-deep/45 focus:ring-2 focus:ring-forest"
              />
            </div>
            <Button onClick={lookup} disabled={busy || !orderId || !email} variant="bu-lime" size="default">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} Najít předplatné
            </Button>

            {info && (
              <div className="mt-4 space-y-3 rounded-card border-2 border-forest/40 p-5">
                {info.hasActiveSubscription ? (
                  <>
                    <p className="text-sm">
                      K objednávce jsme našli aktivní předplatné
                      {info.nextDate ? (
                        <>
                          {" "}
                          — další odeslání <b>{new Date(info.nextDate).toLocaleDateString("cs-CZ")}</b>
                        </>
                      ) : null}
                      .{info.pendingCancel ? " Zrušení už je naplánované ke konci období." : ""}
                    </p>
                    {!info.pendingCancel && (
                      <div className="space-y-2 rounded-xl border-2 border-forest/30 bg-bu-lime/30 p-4">
                        <p className="text-sm font-bold text-forest-deep">Nechcete rušit?</p>
                        <p className="text-xs leading-relaxed text-forest-deep/85">
                          Se založeným účtem zásilku jen posunete, změníte dopravu nebo předplatné pozastavíte — změnu
                          termínu, dopravy i pauzu lze udělat jen po přihlášení. Rušit tak vůbec nemusíte.
                        </p>
                        <Link to="/register" className="inline-block">
                          <Button variant="forest" size="sm" className="mt-1 gap-2">
                            <UserPlus className="size-4" /> Založit účet
                          </Button>
                        </Link>
                      </div>
                    )}
                    {!info.pendingCancel && (
                      <Button onClick={cancel} disabled={busy} variant="destructive" className="gap-2 !rounded-full">
                        {busy ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />} Zrušit ke
                        konci období
                      </Button>
                    )}
                    <p className="text-xs text-forest-deep/85">
                      Chcete <b>odstoupit od smlouvy do 14 dnů</b> (s vrácením peněz)? Použijte{" "}
                      <Link
                        to={`/odstoupeni-od-smlouvy?orderId=${encodeURIComponent(orderId)}&email=${encodeURIComponent(email)}`}
                        className="font-semibold underline underline-offset-4"
                      >
                        formulář pro odstoupení
                      </Link>
                      .
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-forest-deep/85">
                    K této objednávce jsme nenašli aktivní předplatné (možná už bylo zrušené, nebo objednávka nebyla
                    předplatné).
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
};

export default SubscriptionCancel;
