import type React from "react";
import { Link } from "react-router-dom";
import { SEO } from "@/components/SEO";
import { WithdrawalLink } from "@/components/WithdrawalLink";
import "@/styles/boostup-home.css";

export interface LegalPageProps {
  blocks: [string, string][];
  seoTitle?: string;
  seoDescription?: string;
  children?: React.ReactNode;
}

export function LegalPage({ blocks, seoTitle, seoDescription, children }: LegalPageProps) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const h1Block = blocks.find(([tag]) => tag === "H1");

  const flush = (k: number) => {
    if (list.length) {
      out.push(
        <ul key={"u" + k} className="my-3 list-disc space-y-1 pl-6">
          {list.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      );
    }
    list = [];
  };

  blocks.forEach(([tag, text], i) => {
    if (tag === "LI") {
      list.push(text);
      return;
    }
    flush(i);
    if (tag === "H1") {
      out.push(
        <h1 key={i} className="text-3xl font-extrabold uppercase md:text-5xl">
          {text}
        </h1>
      );
    } else if (tag.startsWith("H")) {
      out.push(
        <h2 key={i} className="mt-10 text-xl font-bold uppercase">
          {text}
        </h2>
      );
    } else {
      out.push(
        <p key={i} className="mt-3 leading-relaxed">
          {text}
        </p>
      );
    }
  });
  flush(blocks.length);

  return (
    <main className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep">
      <SEO title={seoTitle || h1Block?.[1] || "BoostUp"} description={seoDescription} />
      <div className="mx-auto max-w-3xl px-6 py-14">
        <Link to="/" className="mb-10 inline-block font-semibold underline-offset-4 hover:underline">
          ← Zpět na BoostUp
        </Link>
        {out}
        {children}
        <WithdrawalLink className="mt-12" />
      </div>
    </main>
  );
}
