import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export const WITHDRAWAL_PATH = "/odstoupeni-od-smlouvy";

/** Zákonné tlačítko pro odstoupení. Text neměnit na „Vrátit“ apod., musí být jednoznačný. */
export function WithdrawalLink({ className }: { className?: string }) {
  return (
    <Link
      to={WITHDRAWAL_PATH}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border-2 border-forest px-5 text-sm font-bold text-forest-deep transition hover:bg-bu-lime",
        className
      )}
    >
      Odstoupit od smlouvy
    </Link>
  );
}
