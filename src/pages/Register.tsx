import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/boostup/Logo";
import { SEO } from "@/components/SEO";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Search,
} from "lucide-react";
import "@/styles/boostup-home.css";

const inputClass =
  "mt-1.5 h-12 w-full min-w-0 rounded-[10px] border-2 border-forest/35 bg-bu-cream px-4 text-base font-medium text-forest-deep placeholder:text-forest-deep/50 outline-none transition-colors focus:border-forest focus-visible:ring-2 focus-visible:ring-forest/30";

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [accountType, setAccountType] = useState<"personal" | "company">("personal");

  // Company fields
  const [companyName, setCompanyName] = useState("");
  const [ico, setIco] = useState("");
  const [dic, setDic] = useState("");
  const [fetchingAres, setFetchingAres] = useState(false);

  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { loadSessionProfile } = useAuth();

  const handleFetchAres = async () => {
    const cleanIco = ico.replace(/\s+/g, "");
    if (!/^\d{8}$/.test(cleanIco)) {
      toast({
        title: "Neplatné IČO",
        description: "Zadejte prosím platné 8místné IČO.",
        variant: "destructive",
      });
      return;
    }
    setFetchingAres(true);
    try {
      const res = await fetch(`/api/ares?ico=${encodeURIComponent(cleanIco)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Subjekt nebyl v ARES nalezen.");
      if (data.companyName) setCompanyName(data.companyName);
      if (data.dic) setDic(data.dic);
      toast({
        title: "Údaje načteny z ARES",
        description: data.companyName || "Firemní údaje byly doplněny.",
      });
    } catch (err: any) {
      toast({
        title: "ARES nedostupný",
        description: err?.message || "Nepodařilo se načíst údaje z ARES.",
        variant: "destructive",
      });
    } finally {
      setFetchingAres(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const trimmedEmail = email.trim();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: fullName,
            account_type: accountType,
          },
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        const profileData = {
          id: authData.user.id,
          email: trimmedEmail,
          full_name: fullName,
          account_type: accountType,
          address: {
            billing: {
              isCompany: accountType === "company",
              companyName: accountType === "company" ? companyName : "",
              ico: accountType === "company" ? ico : "",
              dic: accountType === "company" ? dic : "",
            },
          },
        };

        const { error: profileError } = await supabase.from("profiles").upsert(profileData);
        if (profileError) {
          console.error("Profile creation error:", profileError);
        }

        try {
          await fetch("/api/send-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              to: trimmedEmail,
              type: "confirm_signup",
              customerName: fullName,
            }),
          });
        } catch (emailError) {
          console.error("Failed to trigger branded email:", emailError);
        }

        if (authData.session) {
          await loadSessionProfile(authData.session);
          toast({
            title: "Registrace dokončena",
            description: "Vítejte v BoostUp!",
          });
          navigate(accountType === "company" ? "/company-account" : "/account", { replace: true });
          return;
        }

        toast({
          title: "Registrace úspěšná",
          description: "Váš účet byl vytvořen. Nyní se můžete přihlásit.",
        });
        navigate("/login");
      }
    } catch (error: any) {
      toast({
        title: "Chyba registrace",
        description: error.message || "Něco se pokazilo.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="boostup-v2 flex min-h-screen flex-col bg-bu-cream text-forest-deep">
      <SEO title="Registrace | BoostUp" description="Vytvořte si osobní nebo firemní účet BoostUp." />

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
        <section className="w-full max-w-[500px] rounded-card border-2 border-forest bg-bu-cream p-6 shadow-[6px_6px_0_var(--bu-forest)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="tag bg-bu-lime text-forest-deep">Nový účet</span>
            <div className="flex rounded-full border-2 border-forest/25 p-1 text-xs font-bold">
              {[
                { v: "personal" as const, l: "Osobní" },
                { v: "company" as const, l: "Firemní" },
              ].map((o) => (
                <button
                  key={o.v}
                  type="button"
                  aria-pressed={accountType === o.v}
                  onClick={() => setAccountType(o.v)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 transition-colors",
                    accountType === o.v ? "bg-forest text-bu-lime" : "text-forest"
                  )}
                >
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          <h1 className="mt-4 display-md text-forest">Registrace</h1>
          <p className="mt-2 text-sm leading-relaxed text-forest-deep/85">
            Získej přehled objednávek, správu předplatného a rychlejší nákup.
          </p>

          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fullName" className="block text-sm font-semibold text-forest-deep">
                Jméno a příjmení
              </label>
              <input
                id="fullName"
                autoComplete="name"
                placeholder="Jan Novák"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-forest-deep">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="jan@firma.cz"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-forest-deep">
                Heslo (alespoň 6 znaků)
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
                  minLength={6}
                  className={`${inputClass} pr-11`}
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

            {accountType === "company" && (
              <div className="space-y-4 border-t-2 border-forest/15 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="ico" className="block text-sm font-semibold text-forest-deep">
                        IČO
                      </label>
                      <button
                        type="button"
                        disabled={fetchingAres || !ico.trim()}
                        onClick={handleFetchAres}
                        className="inline-flex items-center gap-1 text-xs font-bold text-forest underline-offset-2 hover:underline disabled:opacity-45"
                      >
                        {fetchingAres ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Search className="size-3.5" />
                        )}
                        <span>{fetchingAres ? "Načítám..." : "ARES"}</span>
                      </button>
                    </div>
                    <input
                      id="ico"
                      inputMode="numeric"
                      placeholder="24045560"
                      value={ico}
                      onChange={(e) => setIco(e.target.value)}
                      required={accountType === "company"}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="dic" className="block text-sm font-semibold text-forest-deep">
                      DIČ (nepovinné)
                    </label>
                    <input
                      id="dic"
                      placeholder="CZ24045560"
                      value={dic}
                      onChange={(e) => setDic(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="companyName" className="block text-sm font-semibold text-forest-deep">
                    Název firmy
                  </label>
                  <input
                    id="companyName"
                    placeholder="BoostUp Supplements s.r.o."
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required={accountType === "company"}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            <Button type="submit" variant="bu-lime" size="lg" className="mt-2 w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Vytvářím účet...</span>
                </>
              ) : (
                <>
                  <span>Vytvořit účet</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-forest-deep/85">
            Už máš účet?{" "}
            <Link to="/login" className="font-bold text-forest underline-offset-4 hover:underline">
              Přihlásit se
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
};

export default Register;
