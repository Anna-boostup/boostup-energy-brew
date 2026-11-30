import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import { SEO } from "@/components/SEO";
import "@/styles/boostup-home.css";

const Logout = () => {
  return (
    <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
      <SEO title="Odhlášení | BoostUp" />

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
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep bg-bu-lime text-forest">
            <LogOut className="size-8" />
          </div>

          <h1 className="mt-5 display-md text-forest">Odhlášeno</h1>
          <p className="mt-3 text-sm leading-relaxed text-forest-deep/85 sm:text-base">
            Váš účet byl bezpečně odhlášen. Děkujeme za návštěvu!
          </p>

          <div className="mt-8 space-y-4">
            <Button asChild variant="bu-lime" size="lg" className="w-full">
              <Link to="/">
                <span>Zpět na hlavní stránku</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>

            <p className="text-sm text-forest-deep/85">
              Chcete se znovu přihlásit?{" "}
              <Link to="/login" className="font-bold text-forest underline-offset-4 hover:underline">
                Přihlásit se
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Logout;
