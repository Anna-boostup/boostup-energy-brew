import { LegalPage } from "@/components/boostup/LegalPage";

const BLOCKS: [string, string][] = [
  ["H1", "OCHRANA OSOBNÍCH ÚDAJŮ"],
  ["P", "POSLEDNÍ AKTUALIZACE: 19. ÚNORA 2026"],
  [
    "P",
    "Vaše soukromí je pro nás prioritou. Tento dokument vysvětluje, jak sbíráme, používáme a chráníme vaše osobní údaje v souladu s nařízením GDPR.",
  ],
  ["H2", "1. SPRÁVCE OSOBNÍCH ÚDAJŮ"],
  [
    "P",
    "Správcem osobních údajů je společnost BOOSTUP SUPPLEMENTS S.R.O., se sídlem Lidická 700/19, Brno, IČO: 24045560 (dále jen „správce“). Kontaktní e-mail: info@drinkboostup.cz, pro administrativní a účetní dotazy fakturace@drinkboostup.cz.",
  ],
  ["H2", "2. ÚČELY A PRÁVNÍ ZÁKLAD ZPRACOVÁNÍ"],
  ["P", "Osobní údaje zpracováváme pro následující účely:"],
  [
    "LI",
    "Plnění smlouvy: Zpracování vaší objednávky, doručení zboží a vyřízení případných reklamací. (Právní základ: plnění smlouvy).",
  ],
  [
    "LI",
    "Uživatelský účet: Správa vašeho profilu a historie nákupů. (Právní základ: plnění smlouvy).",
  ],
  [
    "LI",
    "Zákonné povinnosti: Vedení účetnictví a plnění daňových povinností. (Právní základ: plnění zákonné povinnosti).",
  ],
  [
    "LI",
    "Marketing: Zasílání obchodních sdělení, pokud jste se přihlásili k odběru. (Právní základ: oprávněný zájem nebo souhlas).",
  ],
  ["H2", "3. ROZSAH ZPRACOVÁVANÝCH ÚDAJŮ"],
  ["P", "Zpracováváme tyto kategorie údajů:"],
  ["LI", "Identifikační údaje (jméno, příjmení)"],
  ["LI", "Kontaktní údaje (e-mail, telefon, doručovací a fakturační adresa)"],
  ["LI", "Platební údaje (historie plateb, nikoliv údaje o kartě – ty spravuje platební brána)"],
  ["LI", "Technické údaje (IP adresa, cookies – pokud jsou povoleny)"],
  ["H2", "4. PŘÍJEMCI OSOBNÍCH ÚDAJŮ"],
  ["P", "Vaše údaje předáváme pouze těm subjektům, které jsou nezbytné pro vyřízení vaší objednávky:"],
  ["LI", "Dopravní společnosti (Zásilkovna / Packeta)"],
  ["LI", "Poskytovatelé platebních služeb (GoPay / Stripe)"],
  ["LI", "Účetní a daňoví poradci"],
  ["LI", "Správci IT infrastruktury a e-shopového řešení"],
  ["H2", "5. DOBA UCHOVÁNÍ ÚDAJŮ"],
  [
    "P",
    "Údaje uchováváme po dobu nezbytnou pro plnění práv a povinností vyplývajících ze smluvního vztahu (zpravidla 10 let pro účely fakturace dle zákona o DPH) nebo do odvolání vašeho souhlasu.",
  ],
  ["H2", "6. VAŠE PRÁVA"],
  ["P", "Jako subjekt údajů máte následující práva:"],
  ["LI", "Právo na přístup k vašim osobním údajům."],
  ["LI", "Právo na opravu nebo doplnění."],
  ["LI", "Právo na výmaz (pokud již nejsou údaje potřeba pro zákonné účely)."],
  ["LI", "Právo na omezení zpracování."],
  ["LI", "Právo na přenositelnost údajů."],
  ["LI", "Právo vznést námitku proti zpracování."],
  ["LI", "Právo podat stížnost u Úřadu pro ochranu osobních údajů."],
  ["H2", "7. ZABEZPEČENÍ DAT"],
  [
    "P",
    "Uplatňujeme veškerá nezbytná technická a organizační opatření k ochraně vašich dat před neoprávněným přístupem, změnou nebo ztrátou. Komunikace s naším webem je šifrována pomocí SSL certifikátu.",
  ],
  ["P", "Tyto podmínky jsou platné od 19. února 2026."],
];

const PrivacyPolicy = () => (
  <LegalPage
    blocks={BLOCKS}
    seoTitle="Ochrana osobních údajů | BoostUp"
    seoDescription="Zásady zpracování a ochrany osobních údajů BoostUp Supplements s.r.o."
  />
);

export default PrivacyPolicy;
