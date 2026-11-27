import type React from "react";
import { Link } from "@tanstack/react-router";

export function LegalPage({ blocks }: { blocks: [string, string][] }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (k: number) => {
    if (list.length) out.push(<ul key={"u" + k} className="my-3 list-disc space-y-1 pl-6">{list.map((x, i) => <li key={i}>{x}</li>)}</ul>);
    list = [];
  };
  blocks.forEach(([tag, text], i) => {
    if (tag === "LI") return void list.push(text);
    flush(i);
    if (tag === "H1") out.push(<h1 key={i} className="text-3xl font-extrabold uppercase md:text-5xl">{text}</h1>);
    else if (tag.startsWith("H")) out.push(<h2 key={i} className="mt-10 text-xl font-bold uppercase">{text}</h2>);
    else out.push(<p key={i} className="mt-3 leading-relaxed">{text}</p>);
  });
  flush(blocks.length);
  return (
    <main className="min-h-screen bg-cream text-forest-deep">
      <div className="mx-auto max-w-3xl px-6 py-14">
        <Link to="/" className="mb-10 inline-block font-semibold underline-offset-4 hover:underline">← Zpět na BoostUp</Link>
        {out}
      </div>
    </main>
  );
}
