import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Zap,
} from "lucide-react";
import "@/styles/boostup-home.css";

function resolveDestination(profile: { account_type?: string; role?: string } | null) {
  if (profile?.account_type === "admin" || profile?.role === "admin") {
    return "/admin";
  }
  if (profile?.account_type === "company") {
    return "/company-account";
  }
  return "/account";
}

const fieldInputClass =
  "mt-1.5 h-12 w-full min-w-0 rounded-[10px] border-2 border-forest/35 bg-bu-cream pl-11 pr-4 text-base font-medium text-forest-deep placeholder:text-forest-deep/50 outline-none transition-colors focus:border-forest focus-visible:ring-2 focus-visible:ring-forest/30";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile, loading: authLoading, loadSessionProfile } = useAuth();

  useEffect(() => {
    if (user && profile && !authLoading && !submitting) {
      navigate(resolveDestination(profile), { replace: true });
    }
  }, [user, profile, authLoading, submitting, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) throw error;

      const resolvedProfile = await loadSessionProfile(data.session);

      toast({
        title: "Úspěšně přihlášeno",
        description: "Vítejte zpět!",
      });

      navigate(resolveDestination(resolvedProfile), { replace: true });
    } catch (error: any) {
      console.error("Login error:", error);
      const isInvalidCredentials = error.message?.includes("Invalid login credentials");

      toast({
        title: "Chyba přihlášení",
        description: isInvalidCredentials
          ? "Neplatný e-mail nebo heslo. Zkuste to znovu."
          : error.message || "Chyba při přihlašování.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMagicLink = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast({
        title: "Zadejte e-mail",
        description: "Pro odeslání přihlašovacího odkazu vyplňte svůj e-mail.",
        variant: "destructive",
      });
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: trimmedEmail,
          type: "magic_link",
        }),
      });

      if (!response.ok) throw new Error("Nepodařilo se odeslat e-mail");

      setSuccessMessage("Přihlašovací odkaz jsme poslali do vaší e-mailové schránky.");
      toast({
        title: "Odkaz odeslán",
        description: "Zkontrolujte si e-mailovou schránku.",
      });
    } catch (error: any) {
      toast({
        title: "Chyba",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast({
        title: "Zadejte e-mail",
        description: "Pro obnovu hesla nejprve vyplňte svůj e-mail.",
        variant: "destructive",
      });
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: trimmedEmail,
          type: "reset_password",
        }),
      });
      if (!response.ok) throw new Error("Chyba odesílání e-mailu");
      setSuccessMessage("Odkaz pro obnovu hesla jsme odeslali na váš e-mail.");
    } catch (error: any) {
      toast({ title: "Chyba", description: error.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
      <SEO title="Přihlášení | BoostUp" description="Přihlášení do zákaznického a firemního účtu BoostUp." />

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
        <section className="w-full max-w-[460px] rounded-card border-2 border-forest bg-bu-cream p-6 shadow-[6px_6px_0_var(--bu-forest)] sm:p-8">
          <span className="tag bg-bu-lime text-forest-deep">Zákaznický účet</span>
          <h1 className="mt-4 display-md text-forest">Přihlášení</h1>
          <p className="mt-2 text-sm leading-relaxed text-forest-deep/85">
            Přihlas se ke svým objednávkám, předplatnému nebo firemnímu profilu.
          </p>

          {successMessage && (
            <div className="mt-6 flex items-start gap-3 rounded-card border-2 border-forest bg-bu-lime/45 p-4">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-forest" />
              <p className="text-sm font-semibold leading-snug text-forest-deep">{successMessage}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-forest-deep">
                E-mail
              </label>
              <div className="relative">
                <Mail
                  aria-hidden
                  className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] size-4 -translate-y-1/2 text-forest/75"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="tvuj@email.cz"
                  className={fieldInputClass}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="password" className="block text-sm font-semibold text-forest-deep">
                  Heslo
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={submitting}
                  className="text-xs font-bold text-forest underline-offset-2 hover:underline disabled:opacity-50"
                >
                  Zapomenuté heslo?
                </button>
              </div>
              <div className="relative">
                <Lock
                  aria-hidden
                  className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] size-4 -translate-y-1/2 text-forest/75"
                />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`${fieldInputClass} pr-11`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Skrýt heslo" : "Zobrazit heslo"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 mt-[3px] -translate-y-1/2 text-forest/80 transition-colors hover:text-forest-deep"
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>

            <Button
              data-testid="login-submit-btn"
              type="submit"
              variant="bu-lime"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Přihlašuji...</span>
                </>
              ) : (
                <>
                  <span>Přihlásit se</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-forest/20" />
            <span className="text-xs font-bold uppercase tracking-wider text-forest-deep/75">Nebo bez hesla</span>
            <span className="h-px flex-1 bg-forest/20" />
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleMagicLink}
            disabled={submitting}
            className="w-full !rounded-full border-2 border-forest bg-bu-cream font-bold text-forest transition-colors hover:bg-forest hover:text-bu-lime"
          >
            <Zap className="size-4" />
            <span>Poslat přihlašovací odkaz</span>
          </Button>

          <p className="mt-6 text-center text-sm text-forest-deep/85">
            Ještě nemáš účet?{" "}
            <Link to="/register" className="font-bold text-forest underline-offset-4 hover:underline">
              Zaregistrovat se
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
};

export default Login;
