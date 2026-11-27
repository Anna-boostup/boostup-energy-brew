import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/boostup/LegalPage";

// Shipping prices intentionally omitted (owner's request).
const BLOCKS = [
  ["H1", "Doprava a platba"],
  ["P", "Poslední aktualizace: 24. února 2026"],
  ["P", "Zde najdete veškeré informace o možnostech dopravy a platebních metodách. Naším cílem je doručit vaši objednávku co nejrychleji a nejbezpečněji."],
  ["H2", "1. Možnosti dopravy"],
  ["P", "Spolupracujeme s prověřenými dopravci, abychom zajistili spolehlivé doručení vašeho balíku v rámci celé České republiky."],
  ["H3", "Zásilkovna (Packeta) – doručení na výdejní místo / Z-BOX"],
  ["LI", "Při objednávce nad 1 500 Kč je doprava zdarma."],
  ["LI", "Doba doručení: obvykle do 1–2 pracovních dnů od odeslání."],
  ["LI", "Výhody: více než 9 000 výdejních míst a Z-BOXů, široká flexibilita vyzvednutí."],
  ["H3", "Zásilkovna – doručení na adresu (kurýr)"],
  ["LI", "Doba doručení: obvykle do 1–2 pracovních dnů od odeslání."],
  ["LI", "Výhody: balíček doručen kurýrem pohodlně přímo k vám domů."],
  ["H2", "2. Možnosti platby"],
  ["P", "Pro vaši maximální bezpečnost a pohodlí využíváme zabezpečenou platební bránu GoPay (ověřená ČNB). Nabízíme následující způsoby platby:"],
  ["H3", "Platba kartou online (Apple Pay, Google Pay, Visa/Mastercard)"],
  ["LI", "Cena: zdarma · Zpracování: okamžité"],
  ["LI", "Nejrychlejší a nejoblíbenější způsob. Peníze jsou připsány ihned a objednávku rovnou odesíláme do expedice. Využít můžete i platbu na jedno kliknutí přes Apple Pay a Google Pay."],
  ["H3", "Okamžitý bankovní převod přes platební bránu"],
  ["LI", "Cena: zdarma · Zpracování: okamžité"],
  ["LI", "Rychlý převod pomocí bankovních tlačítek (Fio, Česká spořitelna, Komerční banka, ČSOB, Air Bank, Raiffeisenbank, mBank, MONETA). Úhradu provedete rovnou ve svém internetovém bankovnictví a my obdržíme potvrzení okamžitě."],
  ["H3", "Standardní bankovní převod (předem na účet)"],
  ["LI", "Cena: zdarma · Zpracování: 1–3 pracovní dny"],
  ["LI", "Po odeslání objednávky vám zašleme e-mail s platebními údaji a QR kódem. Zboží odesíláme až po připsání částky na náš účet."],
  ["LI", "Číslo účtu: 6654376004/5500 (Raiffeisenbank) · Zpráva pro příjemce: vaše jméno a příjmení · Variabilní symbol: číslo vaší objednávky"],
  ["H2", "3. Zpracování a expedice objednávky"],
  ["P", "Zavazujeme se k odeslání vaší objednávky v co nejkratším možném čase. Vážíme si vašeho času."],
  ["LI", "Expedice ve stejný den: objednávky s rychlou metodou platby (kartou / Apple Pay / rychlý převod) přijaté do 12:00 expedujeme v tentýž pracovní den."],
  ["LI", "Objednávky přijaté po 12:00 odesíláme následující pracovní den."],
  ["LI", "O stavu objednávky a přidělení trasovacího čísla jste vždy informováni e-mailem."],
] as [string, string][];

export const Route = createFileRoute("/doprava-a-platba")({
  head: () => ({
    meta: [
      { title: "Doprava a platba | BoostUp" },
      { name: "description", content: "Možnosti doručení Zásilkovnou, platby kartou či převodem a expedice objednávek BoostUp." },
      { property: "og:title", content: "Doprava a platba | BoostUp" },
      { property: "og:description", content: "Možnosti doručení, platby a expedice objednávek BoostUp." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <LegalPage blocks={BLOCKS} />,
});
