import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { PACKS, unitPrice, type FlavorId } from "./products";

export interface CartLine {
  key: string;
  flavor: FlavorId | "mix";
  packId: string;
  subscription: boolean;
  qty: number;
  /** Shots per flavour when flavor === "mix"; sums to the pack count. */
  mix?: Partial<Record<FlavorId, number>>;
}

interface CartCtx {
  lines: CartLine[];
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (l: Omit<CartLine, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  count: number;
  total: number;
}

const Ctx = createContext<CartCtx | null>(null);
const STORAGE = "boostup-cart-v1";

export function lineTotal(l: CartLine) {
  const pack = PACKS.find((p) => p.id === l.packId)!;
  return unitPrice(pack, l.subscription) * l.qty;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw) setLines(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE, JSON.stringify(lines));
  }, [lines, loaded]);

  const value = useMemo<CartCtx>(() => {
    return {
      lines,
      open,
      setOpen,
      add: (l) => {
        const mixKey = l.mix ? "-" + Object.entries(l.mix).filter(([, n]) => n).map(([f, n]) => `${f}${n}`).join("") : "";
        const key = `${l.flavor}${mixKey}-${l.packId}-${l.subscription ? "s" : "o"}`;
        setLines((prev) => {
          const found = prev.find((p) => p.key === key);
          if (found) return prev.map((p) => (p.key === key ? { ...p, qty: p.qty + l.qty } : p));
          return [...prev, { ...l, key }];
        });
        setOpen(true);
      },
      setQty: (key, qty) =>
        setLines((prev) =>
          qty <= 0 ? prev.filter((p) => p.key !== key) : prev.map((p) => (p.key === key ? { ...p, qty } : p)),
        ),
      remove: (key) => setLines((prev) => prev.filter((p) => p.key !== key)),
      count: lines.reduce((s, l) => s + l.qty, 0),
      total: lines.reduce((s, l) => s + lineTotal(l), 0),
    };
  }, [lines, open]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
