import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import "@/styles/boostup-home.css";

const inputClass =
  "mt-1.5 h-12 w-full min-w-0 rounded-[10px] border-2 border-forest/35 bg-bu-cream px-4 pr-11 text-base font-medium text-forest-deep placeholder:text-forest-deep/50 outline-none transition-colors focus:border-forest focus-visible:ring-2 focus-visible:ring-forest/30";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" || event === "PASSWORD_RECOVERY" || session) {
        return;
      }

      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      if (!currentSession) {
        toast({
          title: "Neplatný odkaz",
          description: "Odkaz pro obnovu hesla je neplatný nebo jeho platnost vypršela.",
          variant: "destructive",
        });
        navigate("/login");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, toast]);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({
        title: "Chyba",
        description: "Zadaná hesla se neshodují.",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Příliš krátké heslo",
        description: "Heslo musí mít alespoň 6 znaků.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      toast({
        title: "Heslo změněno",
        description: "Vaše heslo bylo úspěšně aktualizováno. Nyní se můžete přihlásit.",
      });

      navigate("/login");
    } catch (error: any) {
      toast({
        title: "Chyba",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
      <SEO title="Nové heslo | BoostUp" />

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
          <span className="tag bg-bu-lime text-forest-deep">Obnova přístupu</span>
          <h1 className="mt-4 display-md text-forest">Nové heslo</h1>
          <p className="mt-2 text-sm leading-relaxed text-forest-deep/85">
            Zadejte své nové přístupové heslo k účtu BoostUp.
          </p>

          <form onSubmit={handleReset} className="mt-6 space-y-5">
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-forest-deep">
                Nové heslo
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={inputClass}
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

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-semibold text-forest-deep">
                Potvrzení hesla
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className={inputClass}
                />
                <button
                  type="button"
                  aria-label={showConfirmPassword ? "Skrýt heslo" : "Zobrazit heslo"}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 mt-[3px] -translate-y-1/2 text-forest/80 transition-colors hover:text-forest-deep"
                >
                  {showConfirmPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="bu-lime" size="lg" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Ukládám...</span>
                </>
              ) : (
                <>
                  <span>Změnit heslo</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
};

export default ResetPassword;
