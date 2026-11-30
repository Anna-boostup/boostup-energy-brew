import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import { SEO } from "@/components/SEO";
import "@/styles/boostup-home.css";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
      <SEO title="Stránka nenalezena (404) | BoostUp" />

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
        <section className="w-full max-w-[500px] rounded-card border-2 border-forest bg-bu-cream p-6 text-center shadow-[6px_6px_0_var(--bu-forest)] sm:p-10">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep bg-bu-lime text-forest">
            <Compass className="size-8" />
          </div>

          <div className="mt-5">
            <span className="tag bg-forest text-bu-lime">Chyba 404</span>
          </div>

          <h1 className="mt-4 display-md text-forest">Stránka nenalezena</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-forest-deep/85 sm:text-base">
            Adresa <span className="font-semibold text-forest">{location.pathname}</span> na webu neexistuje nebo byla
            přesunuta.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild variant="bu-lime" size="lg">
              <Link to="/">
                <span>Zpět na BoostUp</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="!rounded-full border-2 border-forest bg-bu-cream font-bold text-forest transition-colors hover:bg-forest hover:text-bu-lime"
            >
              <a href="/#koupit">Vybrat příchutě</a>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default NotFound;
