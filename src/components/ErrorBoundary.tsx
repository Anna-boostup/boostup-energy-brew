import React, { Component, ErrorInfo, ReactNode } from "react";
import * as Sentry from "@sentry/react";
import { AlertTriangle, ArrowLeft, Mail, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import "@/styles/boostup-home.css";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

function isNetworkOrUnavailableError(error: Error | null): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  const msg = (error?.message || "").toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("importing a module script failed") ||
    error?.name === "ChunkLoadError"
  );
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ error, errorInfo });

    // Auto-recover once from stale chunk errors after deployment
    const isChunkError =
      error.message?.includes("text/html") ||
      error.message?.includes("Failed to fetch dynamically imported module") ||
      error.message?.includes("Importing a module script failed") ||
      error.name === "ChunkLoadError";

    if (isChunkError && !sessionStorage.getItem("chunk_reload_attempted")) {
      sessionStorage.setItem("chunk_reload_attempted", "1");
      window.location.reload();
      return;
    }

    Sentry.captureException(error, { extra: { ...errorInfo } });
  }

  public render() {
    if (this.state.hasError) {
      const isUnavailable = isNetworkOrUnavailableError(this.state.error);
      const Icon = isUnavailable ? WifiOff : AlertTriangle;

      return (
        <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
          <header className="border-b-2 border-forest bg-bu-cream">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 md:h-[72px] lg:px-8">
              <a href="/" className="shrink-0 text-forest" aria-label="BoostUp – domů">
                <Logo className="h-6 md:h-7" />
              </a>
              <a
                href="/"
                className="inline-flex items-center gap-2 text-sm font-semibold text-forest transition-colors hover:text-ember"
              >
                <ArrowLeft className="size-4 shrink-0" />
                <span>Zpět na web</span>
              </a>
            </div>
          </header>

          <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 py-10 lg:px-8 lg:py-14">
            <section className="w-full max-w-[520px] rounded-card border-2 border-forest bg-bu-cream p-6 text-center shadow-[6px_6px_0_var(--bu-forest)] sm:p-10">
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep bg-bu-lime text-forest">
                <Icon className="size-8" />
              </div>

              <div className="mt-5">
                <span className="tag bg-forest text-bu-lime">
                  {isUnavailable ? "Výpadek spojení" : "Chyba zobrazení"}
                </span>
              </div>

              <h1 className="mt-4 display-md text-forest">
                {isUnavailable ? "Web je dočasně nedostupný" : "Něco se pokazilo"}
              </h1>

              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-forest-deep/85 sm:text-base">
                {isUnavailable
                  ? "Nepodařilo se spojit se serverem nebo načíst potřebná data. Zkontrolujte prosím připojení k internetu a zkuste stránku obnovit."
                  : "Omlouváme se, při načítání stránky došlo k neočekávané chybě. Zkuste stránku obnovit nebo se vraťte na úvod."}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button
                  type="button"
                  variant="bu-lime"
                  size="lg"
                  onClick={() => {
                    sessionStorage.removeItem("chunk_reload_attempted");
                    window.location.reload();
                  }}
                >
                  <RefreshCw className="size-4" />
                  <span>Zkusit znovu</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    window.location.href = "/";
                  }}
                  className="!rounded-full border-2 border-forest bg-bu-cream font-bold text-forest transition-colors hover:bg-forest hover:text-bu-lime"
                >
                  <ArrowLeft className="size-4" />
                  <span>Na hlavní stránku</span>
                </Button>
              </div>

              <div className="mt-6 border-t border-forest/15 pt-5">
                <a
                  href="mailto:info@drinkboostup.cz"
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest underline-offset-4 hover:underline"
                >
                  <Mail className="size-3.5" />
                  <span>Potřebujete pomoct? info@drinkboostup.cz</span>
                </a>
              </div>
            </section>
          </main>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
