import { Button } from "@/components/ui/button";
import { LegalPage } from "@/components/boostup/LegalPage";

const BLOCKS: [string, string][] = [
  ["H1", "Zásady používání cookies"],
  ["P", "Poslední aktualizace: 25. února 2026"],
  [
    "P",
    "Cookies jsou malé textové soubory, které do vašeho počítače, chytrého telefonu nebo jiného koncového zařízení ukládá prohlížeč. Umožňují mimo jiné uchovávat vaše nastavení (např. vkládání zboží do košíku) a usnadňují tak nakupování. Některé cookies k nám mohou posílat různé údaje o vašem chování na webu, aby pro vás byl při příští návštěvě ještě lepší.",
  ],
  ["H2", "1. Jaké cookies používáme"],
  [
    "P",
    "Na našem webu rozdělujeme cookies podle jejich funkce na tři základní kategorie. S výjimkou „technických“ cookies potřebujeme pro jejich používání váš prokazatelný souhlas.",
  ],
  [
    "LI",
    "Nezbytné cookies (technické, vždy zapnuto): Jsou naprosto klíčové pro bezpečný a fungující e-shop. K těmto záznamům nesbíráme váš souhlas, jelikož díky nim se uchovává váš košík a zůstáváte zabezpečeně přihlášeni do svého účtu.",
  ],
  [
    "LI",
    "Analytické cookies: Abychom pochopili, kolik návštěvníků na náš web chodí, na co nejčastěji klikají a přes které stránky náš obchod opouští. Data jsou anonymizována.",
  ],
  [
    "LI",
    "Marketingové cookies: Můžou je využívat námi využívané reklamní sítě na měření kampaní a zobrazování té nejrelevantnější reklamy pro vás na jiných webech a sociálních sítích.",
  ],
  ["H2", "2. Jak mohu cookies změnit nebo vypnout?"],
  [
    "P",
    "Váš souhlas s cookies můžete kdykoliv v budoucnu změnit či zcela zrušit v nastavení cookies.",
  ],
  ["H2", "3. Kontakt"],
  [
    "P",
    "Správcem veškerých zpracovávaných údajů je společnost BOOSTUP SUPPLEMENTS S.R.O. Pokud máte jakékoliv otázky ohledně ochrany osobních údajů nebo cookies, kontaktujte nás na adrese info@drinkboostup.cz. Další informace naleznete v Zásadách ochrany osobních údajů.",
  ],
];

const CookiesPolicy = () => (
  <LegalPage
    blocks={BLOCKS}
    seoTitle="Zásady používání cookies | BoostUp"
    seoDescription="Jaké cookies web BoostUp používá a jak můžete svůj souhlas změnit."
  >
    <div className="mt-8">
      <Button
        type="button"
        variant="bu-lime"
        size="default"
        onClick={() => {
          localStorage.removeItem("boostup_cookie_consent");
          window.location.reload();
        }}
      >
        Změnit nastavení cookies
      </Button>
    </div>
  </LegalPage>
);

export default CookiesPolicy;
