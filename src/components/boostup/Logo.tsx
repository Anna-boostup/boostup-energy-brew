import { cn } from "@/lib/utils";

const LOGO_URL = "/boostup/boostup-logo.png";
const SYMBOL_URL = "/boostup/boostup-symbol.png";

/** Original BoostUp artwork used as a mask — colour comes from `text-*`. */
export function Logo({
  className,
  variant = "full",
}: {
  className?: string;
  variant?: "full" | "symbol";
}) {
  const src = variant === "full" ? LOGO_URL : SYMBOL_URL;
  const ratio = variant === "full" ? 1671 / 353 : 405 / 353;
  return (
    <span
      role="img"
      aria-label="Boost UP"
      className={cn("logo-mask inline-block h-8", className)}
      style={{
        aspectRatio: `${ratio}`,
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
      }}
    />
  );
}
