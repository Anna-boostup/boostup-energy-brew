import { LegalPage } from "@/components/boostup/LegalPage";

const BLOCKS: [string, string][] = [
  ["H1", "VŠEOBECNÉ OBCHODNÍ PODMÍNKY"],
  ["P", "POSLEDNÍ AKTUALIZACE: 29. PROSINCE 2026"],
  ["H2", "1. ÚVODNÍ USTANOVENÍ"],
  [
    "P",
    "Tyto obchodní podmínky (dále jen „obchodní podmínky“) obchodní společnosti BoostUp Supplements s.r.o., se sídlem Chaloupkova 3002/1a, Královo Pole, 612 00 Brno, identifikační číslo: 24045560, zapsané v obchodním rejstříku vedeném u Krajského soudu v Brně, oddíl C, vložka 148762 (dále jen „prodávající“) upravují v souladu s ustanovením § 1751 odst. 1 zákona č. 89/2012 Sb., občanský zákoník (dále jen „občanský zákoník“) vzájemná práva a povinnosti smluvních stran vzniklé v souvislosti nebo na základě kupní smlouvy (dále jen „kupní smlouva“) uzavírané mezi prodávajícím a jinou fyzickou osobou (dále jen „kupující“) prostřednictvím internetového obchodu prodávajícího.",
  ],
  ["H2", "2. UŽIVATELSKÝ ÚČET"],
  [
    "P",
    "Na základě registrace kupujícího provedené na webové stránce může kupující přistupovat do svého uživatelského rozhraní. Ze svého uživatelského rozhraní může kupující provádět objednávání zboží (dále jen „uživatelský účet“). Kupující může provádět objednávání zboží též bez registrace přímo z webového rozhraní obchodu.",
  ],
  ["H2", "3. UZAVŘENÍ KUPNÍ SMLOUVY"],
  [
    "P",
    "Veškerá prezentace zboží umístěná ve webovém rozhraní obchodu je informativního charakteru a prodávající není povinen uzavřít kupní smlouvu ohledně tohoto zboží. Ustanovení § 1732 odst. 2 občanského zákoníku se nepoužije.",
  ],
  ["H2", "4. CENA ZBOŽÍ A PLATEBNÍ PODMÍNKY"],
  [
    "P",
    "Cenu zboží a případné náklady spojené s dodáním zboží dle kupní smlouvy může kupující uhradit prodávajícímu následujícími způsoby:",
  ],
  ["LI", "Bezhotovostně převodem na účet prodávajícího (Raiffeisenbank)"],
  ["LI", "Bezhotovostně platební kartou přes bránu GoPay (včetně Apple Pay a Google Pay)"],
  ["LI", "Okamžitým bankovní převodem přes bránu GoPay"],
  ["H2", "5. PŘEPRAVA A DODÁNÍ ZBOŽÍ"],
  [
    "P",
    "Náklady na poštovné a balné hradí kupující dle zvoleného způsobu dopravy (Zásilkovna na výdejní místo nebo na adresu). Při objednávce nad 1500 Kč je doprava zdarma. Zboží, které je skladem, expedujeme zpravidla do 24 hodin od přijetí platby nebo potvrzení objednávky.",
  ],
  ["H2", "6. ODSTOUPENÍ OD KUPNÍ SMLOUVY"],
  [
    "P",
    "Kupující má právo odstoupit od kupní smlouvy ve lhůtě 14 dnů od převzetí zboží. Odstoupení musí být prodávajícímu odesláno ve výše uvedené lhůtě, a to online přes tlačítko „Odstoupit od smlouvy“, nebo e-mailem na info@drinkboostup.cz (v kopii na fakturace@drinkboostup.cz). Zboží musí být vráceno nepoužité a v původním neporušeném obalu (vzhledem k povaze doplňků stravy).",
  ],
  [
    "P",
    "Tlačítko „Odstoupit od smlouvy“ je v patičce úvodní stránky, na konci obchodních podmínek a u objednávek v uživatelském účtu. Není k němu potřeba registrace. Kupující vyplní jméno, číslo objednávky a e-mail a odstoupení potvrdí tlačítkem „Potvrdit odstoupení od smlouvy“. Prodávající mu bez zbytečného odkladu pošle e-mailem potvrzení s obsahem odstoupení a s datem a časem jeho odeslání.",
  ],
  ["H2", "7. PRÁVA Z VADNÉHO PLNĚNÍ (REKLAMACE)"],
  [
    "P",
    "Práva a povinnosti smluvních stran ohledně práv z vadného plnění se řídí příslušnými obecně závaznými právními předpisy. Prodávající odpovídá kupujícímu, že zboží při převzetí nemá vady a je v souladu s popisem.",
  ],
  ["H2", "8. OCHRANA OSOBNÍCH ÚDAJŮ"],
  [
    "P",
    "Ochrana osobních údajů kupujícího, který je fyzickou osobou, je poskytována v souladu s nařízením GDPR. Podrobnosti jsou uvedeny v samostatném dokumentu Zásady ochrany osobních údajů.",
  ],
  ["H2", "9. ZÁVĚREČNÁ USTANOVENÍ"],
  [
    "P",
    "Pokud vztah založený kupní smlouvou obsahuje mezinárodní (zahraniční) prvek, pak strany sjednávají, že vztah se řídí českým právem. Tyto obchodní podmínky nabývají účinnosti dne 1. ledna 2027.",
  ],
];

const TermsOfService = () => (
  <LegalPage
    blocks={BLOCKS}
    seoTitle="Obchodní podmínky | BoostUp"
    seoDescription="Všeobecné obchodní podmínky internetového obchodu BoostUp Supplements s.r.o."
  />
);

export default TermsOfService;
