import logo from "@/assets/boostup-logo.png.asset.json";
import symbol from "@/assets/boostup-symbol.png.asset.json";
import { cn } from "@/lib/utils";

/** Original BoostUp artwork used as a mask — colour comes from `text-*` (brand pairings only). */
export function Logo({ className, variant = "full" }: { className?: string; variant?: "full" | "symbol" }) {
  const src = variant === "full" ? logo.url : symbol.url;
  const ratio = variant === "full" ? 1671 / 353 : 405 / 353;
  return (
    <span
      role="img"
      aria-label="Boost UP"
      className={cn("logo-mask inline-block h-8", className)}
      style={{ aspectRatio: ratio, maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }}
    />
  );
}
