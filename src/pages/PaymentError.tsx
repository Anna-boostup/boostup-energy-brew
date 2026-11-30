import React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, MessageSquare, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import { SEO } from "@/components/SEO";
import "@/styles/boostup-home.css";

const PaymentError = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const errorMessage =
    searchParams.get("message") || "Při zpracování platby došlo k neočekávané chybě.";

  return (
    <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
      <SEO title="Platba neprošla | BoostUp" />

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
        <section className="w-full max-w-[520px] min-w-0 rounded-card border-2 border-forest bg-bu-cream p-6 text-center shadow-[6px_6px_0_var(--bu-wine)] sm:p-10">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep bg-wine text-bu-cream">
            <AlertCircle className="size-8" />
          </div>

          <div className="mt-5">
            <span className="tag bg-wine text-bu-cream">Chyba platby</span>
          </div>

          <h1 className="mt-4 display-md text-forest">Platba neprošla</h1>

          <div className="mt-5 rounded-card border-2 border-wine/35 bg-wine/10 p-4 text-wine">
            <p className="break-words text-sm font-bold sm:text-base">{errorMessage}</p>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-forest-deep/85 sm:text-base">
            Zkuste to prosím znovu nebo zvolte jinou platební metodu. Vaše položky zůstaly připravené v pokladně.
          </p>

          <div className="mt-7 flex flex-col gap-3">
            <Button onClick={() => navigate("/checkout")} variant="bu-lime" size="lg" className="w-full">
              <RefreshCw className="size-4" />
              <span>Zkusit platbu znovu</span>
            </Button>
            <Button
              onClick={() => navigate("/")}
              variant="outline"
              size="lg"
              className="w-full !rounded-full border-2 border-forest bg-bu-cream font-bold text-forest transition-colors hover:bg-forest hover:text-bu-lime"
            >
              <ArrowLeft className="size-4" />
              <span>Zpět na hlavní stránku</span>
            </Button>
            <a
              href="mailto:info@drinkboostup.cz"
              className="mt-1 inline-flex items-center justify-center gap-2 py-2 text-xs font-bold uppercase tracking-wider text-forest underline-offset-4 hover:underline"
            >
              <MessageSquare className="size-4" />
              <span>Kontaktovat podporu</span>
            </a>
          </div>
        </section>
      </main>
    </div>
  );
};

export default PaymentError;
