import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { SEO } from "@/components/SEO";
import { WithdrawalLink } from "@/components/WithdrawalLink";
import "@/styles/boostup-home.css";

interface LegalLayoutProps {
  children: ReactNode;
  title: string;
  lastUpdated?: string;
  seoTitle?: string;
}

const LegalLayout = ({ children, title, lastUpdated, seoTitle }: LegalLayoutProps) => {
  return (
    <main className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep">
      <SEO title={seoTitle || title} />
      <div className="mx-auto max-w-3xl px-6 py-14">
        <Link to="/" className="mb-10 inline-block font-semibold underline-offset-4 hover:underline">
          ← Zpět na BoostUp
        </Link>
        <h1 className="text-3xl font-extrabold uppercase md:text-5xl">{title}</h1>
        {lastUpdated && (
          <p className="mt-3 uppercase leading-relaxed text-forest-deep/85">
            Poslední aktualizace: {lastUpdated}
          </p>
        )}
        <div
          className="mt-6 text-forest-deep
            [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:uppercase
            [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:uppercase
            [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-forest-deep
            [&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6
            [&_li]:text-forest-deep
            [&_strong]:font-bold [&_strong]:text-forest-deep
            [&_a]:font-semibold [&_a]:text-forest [&_a]:underline-offset-4 hover:[&_a]:underline
            [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6"
        >
          {children}
        </div>
        <WithdrawalLink className="mt-12" />
      </div>
    </main>
  );
};

export default LegalLayout;
