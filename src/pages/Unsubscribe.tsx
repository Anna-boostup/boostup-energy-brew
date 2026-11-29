import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import { SEO } from "@/components/SEO";
import "@/styles/boostup-home.css";

const Unsubscribe = () => {
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const performUnsubscribe = async () => {
      if (!id) {
        setStatus("error");
        setErrorMessage("Chybějící identifikační kód odběratele.");
        return;
      }

      try {
        const response = await fetch("/api/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Nepodařilo se odhlásit odběr.");
        }

        setStatus("success");
      } catch (err: any) {
        console.error("Unsubscribe error:", err);
        setStatus("error");
        setErrorMessage(err.message || "Během odhlašování došlo k chybě. Zkuste to prosím znovu.");
      }
    };

    void performUnsubscribe();
  }, [id]);

  return (
    <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
      <SEO title="Odhlášení z odběru | BoostUp" />

      <header className="border-b-2 border-forest bg-bu-cream">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 md:h-[72px] lg:px-8">
          <Link to="/" className="shrink-0 text-forest" aria-label="BoostUp – domů">
            <Logo className="h-6 md:h-7" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-forest transition-colors hover:text-ember"
          >
            <ArrowLeft className="size-4 shrink-0" />
            <span>Zpět na web</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 py-10 lg:px-8 lg:py-14">
        <section className="w-full max-w-[460px] rounded-card border-2 border-forest bg-bu-cream p-6 text-center shadow-[6px_6px_0_var(--bu-forest)] sm:p-10">
          {status === "loading" && (
            <>
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep bg-bu-lime text-forest">
                <Loader2 className="size-8 animate-spin" />
              </div>
              <h1 className="mt-5 display-md text-forest">Odhlášení odběru</h1>
              <p className="mt-3 text-sm leading-relaxed text-forest-deep/85">
                Zpracováváme váš požadavek, malý moment...
              </p>
            </>
          )}

          {status === "success" && (
            <>
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep bg-bu-lime text-forest">
                <CheckCircle2 className="size-8" />
              </div>
              <h1 className="mt-5 display-md text-forest">Odhlášeno</h1>
              <p className="mt-3 text-sm leading-relaxed text-forest-deep/85 sm:text-base">
                Váš e-mail byl úspěšně odebrán z newsletteru BoostUp.
              </p>
            </>
          )}

          {status === "error" && (
            <>
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep bg-wine text-bu-cream">
                <AlertCircle className="size-8" />
              </div>
              <h1 className="mt-5 display-md text-forest">Něco se nepovedlo</h1>
              <p className="mt-3 text-sm font-semibold leading-relaxed text-wine sm:text-base">
                {errorMessage}
              </p>
            </>
          )}

          <div className="mt-8">
            <Button asChild variant="bu-lime" size="lg" className="w-full">
              <Link to="/">
                <span>Zpět na hlavní stránku</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Unsubscribe;
