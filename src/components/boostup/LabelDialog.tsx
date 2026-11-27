import { useState, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FLAVORS, type FlavorId } from "@/lib/products";
import { ACTIVES, FLAVOR_LABELS, LABEL_COMMON, VITAMINS } from "@/lib/label";
import { cn } from "@/lib/utils";

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b-2 border-forest text-left text-sm uppercase tracking-wider">
          {head.map((h, i) => (
            <th key={h} className={cn("py-2 font-bold", i > 0 && "text-right")}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-border">
            {r.map((c, i) => (
              <td key={i} className={cn("py-1.5", i > 0 && "text-right font-semibold", r[0]?.startsWith("z toho") && i === 0 && "pl-4 text-muted-foreground")}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h4 className="text-sm font-bold uppercase tracking-[0.2em] text-ember">{title}</h4>
      <div className="mt-2">{children}</div>
    </section>
  );
}

export function LabelDialog({ flavorId, trigger }: { flavorId?: FlavorId; trigger?: ReactNode }) {
  const [id, setId] = useState<FlavorId>(flavorId ?? "ginger");
  const label = FLAVOR_LABELS[id];
  const flavor = FLAVORS.find((f) => f.id === id)!;
  return (
    <Dialog onOpenChange={(o) => o && flavorId && setId(flavorId)}>
      <DialogTrigger asChild>
        {trigger ?? (
          <button className="inline-flex items-center gap-2 rounded-full border-2 border-current px-4 py-1.5 text-sm font-bold uppercase tracking-wider opacity-90 transition hover:opacity-100">
            <FileText className="size-4" /> Složení a nutriční hodnoty
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto bg-cream text-forest-deep">
        <DialogHeader>
          <DialogTitle className="text-2xl">BoostUp Pure Shot — {flavor.name}</DialogTitle>
          <DialogDescription>{LABEL_COMMON.category} {LABEL_COMMON.dose}</DialogDescription>
        </DialogHeader>
        <div role="tablist" aria-label="Etiketa příchutě" className="flex flex-wrap gap-1.5">
          {FLAVORS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={f.id === id}
              onClick={() => setId(f.id)}
              className={cn("rounded-full border-2 px-3 py-1 text-sm font-semibold", f.id === id ? "border-forest bg-forest text-cream" : "border-border")}
            >
              {f.name}
            </button>
          ))}
        </div>
        <p className="mt-2 rounded-card border-2 border-forest bg-lime/40 p-3 text-sm font-semibold">{LABEL_COMMON.caffeine}</p>
        {label ? (
          <>
            <Block title={`Složení (${label.variant})`}>
              <p className="text-sm leading-relaxed">{label.ingredients}</p>
            </Block>
            <Block title="Výživové hodnoty na 60 ml">
              <Table head={["Výživový údaj", "60 ml"]} rows={label.nutrition} />
            </Block>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">Údaje z etikety pro tuto příchuť připravujeme.</p>
        )}
        <Block title="Aktivní látky v denní dávce (60 ml)">
          <Table head={["Látka", "Obsah"]} rows={ACTIVES} />
        </Block>
        <Block title="Vitaminy a minerály">
          <Table head={["Látka", "60 ml", "% RHP*"]} rows={VITAMINS} />
          <p className="mt-1 text-sm text-muted-foreground">*RHP = referenční hodnota příjmu.</p>
        </Block>
        <Block title="Tvrzení">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {LABEL_COMMON.claims.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </Block>
        <Block title="Upozornění">
          <p className="text-sm">{LABEL_COMMON.warning}</p>
        </Block>
      </DialogContent>
    </Dialog>
  );
}
