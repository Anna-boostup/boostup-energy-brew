# Redesign homepage BoostUp

- [x] Úvodní vizuál: fotografie se čtyřmi lahvičkami na podstavcích nahrazena dodanou fotkou lahviček BoostUp na limetkovém pozadí (1614×975); rámeček, limetkový ofsét ani zbytek stránky se neměnily. Ověřeno v prohlížeči na 1440 i 390 px, 14 testů prošlo, build v pořádku.

- [x] Sjednotit počítačovou navigaci od 768 px do jednořádkové vycentrované podoby, sladit výběr příchutí s možnostmi nákupu, vyměnit čtyři situační fotografie, odstranit označení „(ukázka)“, změnit kolečko Currant Pop na světle růžové a sjednotit navigaci v patičce s horní lištou. Ověřeno v prohlížeči na 768–1920 px i mobilu, 7 testů prošlo, build v pořádku.

- [x] Sekce „Čtyři vrstvy, jeden shot“: obrázek lahvičky vyměněn za dodaný náčrt BU2 (1084×1451, průhledné pozadí); rámeček přizpůsoben novému poměru stran, nic se nepřekrývá. Ověřeno na počítači i mobilu, 14 testů prošlo, build v pořádku.

- [x] Spodní vodorovná linka pod navigační lištou má 2 px — totožnou tloušťku jako ohraničení CTA tlačítek v klidu; barva, délka i umístění zůstaly beze změny a výška lišty se neproprodražila (65 px mobil, 113 px tablet, 99 px počítač — kompenzováno uvnitř lišty). Na mobilu má sekce „Čtyři vrstvy" mezi všemi kartami jednotnou svislou mezeru 24 px (dříve 16/24/16), desktop zůstává původních 16 px. Ověřeno změřením na 320, 390, 768, 1024, 1440 a 1881 px; 14 testů prošlo, build v pořádku.

- [x] Mobilní rozbalené menu: položky mají stejnou typografii, tloušťku písma i barvu textu jako odkazy v desktopové navigaci (16 px, střední řez, tmavě zelená, bez VELKÝCH písmen), pouze pod sebou na jeden sloupec s většími rozestupy (24 px mezi položkami). Pozadí menu sladěno na krémové, aby tmavě zelený text odpovídal desktopu; tlačítko „Koupit" dole zůstalo a je vycentrované. Ověřeno změřením (shodné s desktopovým odkazem), klik dovede na sekci a menu se zavře, 14 testů prošlo.

- [x] CTA tlačítka při hoveru: text i ikony v krémové #FFF9DC (barva hlavního pozadí webu), ohraničení zcela zmizí — žádné oranžové ani jiné; po odjetí myše se vše plynule vrátí včetně původního ohraničení. Rozměry, pozice textu i okolí se nepřesunou (2px ohraničení zůstává v rozvržení, jen je neviditelné), nájezd oranžové výplně zůstává beze změny. Ověřeno změřením a vyfocením na všech osmi tlačítkách (navigace, úvod, příchutě, firmy, newsletter, košík) na světlém, limetkovém i tmavě zeleném pozadí; 14 testů prošlo.

- [x] Desktopová navigace: střední část (Příchutě, Kdy, Složení, Proč BoostUp, FAQ, Pro firmy) i s dekorativními linkami je přišpendlená přesně na vodorovný střed obrazovky, nezávisle na šířce loga vlevo a košíku s tlačítkem vpravo; logo zůstalo vlevo, košík a CTA vpravo, odsazení od okrajů, typografie, barvy, velikosti i animace beze změny. Při menších desktopových rozlišeních se položky s ničím nepřekrývají (nejmenší vůle 16 px) a stránka se nerozšiřuje. Ověřeno měřením i z pixelů na 1280, 1300, 1366, 1440, 1535, 1536, 1600, 1728, 1881 a 1920 px; tablet 768–1279 a mobil 390 px beze změny, 2 testy navigace prošly.

- [x] Mobilní navigační lišta: vlevo hamburger s rozbalením všech odkazů, logo přesně na středu obrazovky, vpravo jen košík, CTA z lišty pryč; vše vertikálně vycentrované a symetrické (16 px od okrajů). Desktopová lišta beze změny. Ověřeno na 393, 320 i 1440 px, 12 testů prošlo.

- [x] Hlavní nadpisy sekcí: mírně zvětšeno řádkování (nadpisy sekcí 1,02 → 1,18, úvodní nadpis 1,12 → 1,20), aby se háčky a čárky nedotýkaly předchozího řádku; velikost písma, font, řez, prostrkání i zarovnání zachovány, stejné poměry na počítači i mobilu; ostatní texty (karetní nadpisy, právní texty) beze změny. Ověřeno změřením i vyfocením.

- [x] CTA tlačítka: pokus o světle zelenou #DEE16B pro text, ohraničení i ikony při hoveru byl na žádost uživatelky vrácen zpět; hover má znovu původní barvy (tmavě zelený text a ohraničení na oranžové výplni, u firemního tlačítka z krémové na tmavě zelenou), animace nájezdu výplně beze změny. Ověřeno na všech variantách (navigace, úvod, Vojta, firmy, newsletter, košík, pokladna).

- [x] Odstranit obrysové ohraničení u všech popisků sekcí nad hlavními nadpisy (Komunita, FAQ, Pro firmy); ověřeno v prohlížeči, že mají nula px ohraničení a zůstávají čitelné.

- [x] Vrátit trvale viditelné odkazy horní navigace bez rozbalovacího menu, odkrýt druhou fotku a odstranit nadpis „Ilustrační situace · ukázkové citace“; ukázkové citace označeny jednotlivě, ověřeno na počítači i mobilu, 5 testů prošlo.

- [x] Vrátit navigaci podle dodané předlohy a obnovit situační fotky: první odkrytá, ostatní při najetí myší nebo zaměření; ověřeno odkrývání i zakrývání, dotykové otevření, menu a detaily složení; 8 testů prošlo.

- [x] Připomínky z přílohy: pevná navigace a mobilní CTA, jednotná kulatá tlačítka a štítky, limetková šipka galerie, čitelnější CEO a firemní sekce, mobilní balení a složení, statické situační karty, vzdušnější patička; ověřen mix, košík, menu a detaily složení na počítači i mobilu; příklad kocoviny podle odpovědi uživatelky nyní vynechán.

- [x] Zlepšit čitelnost drobných popisků, sjednotit obrysy všech karet na 2 px a zvýraznění balení podle příchutí; ceny a funkce zachovány, kontrola na počítači i mobilu.

- [x] Zesílit obrysy dlaždic obou sekcí a Vojtovy fotografie; odstranit linky z benefitů, zachovat jednodušší limetkový styl; ověřeno na počítači i mobilu, detaily složení fungují.

- [x] Aktuální úprava: sjednocené zaoblení karet a fotografií, tenké zelené obrysy a Vojtova fotografie podle předlohy; obsah, layout i pozice stínů zachovány, ověřeno na počítači i mobilu.

- [x] Aktuální úprava: růžová lahvička s limetkovým kruhem, větší technický náčrt, karty vrstev s rozkliknutím detailu a odstranění běžícího pásu; ověřeno na počítači i mobilu.

- [x] Opravit samovolné sjíždění stránky k fotkám; zachovat vzhled galerie, šipky i ostatní sekce.
- [x] 1. Nové světlé barvy, ručně psané popisky a jemný „lift“ efekt (připraveno, zatím nepoužito).
- [x] 2. Výběr příchutí a nákup přesunut hned pod úvod.
- [x] 3. Světlejší úvod — krémové pozadí, nové texty, oddělená lahvička, ručně psané poznámky.
- [x] 4. Scrollovací příběh (Benefits + Inside) ve světlém stylu.
- [ ] 5. Zakladatel + Mendelova univerzita — citát doplněn z textu od Anny; fotky jako vodorovný pruh pod textem (samopřepínání + šipky); kolečko za lahví v úvodu vrácené na původní velikost a střed; čeká na fotku zakladatele a přesné znění spolupráce s Mendelovou univerzitou.
- [ ] 6. Recenze a Instagram Reels — čeká na skutečné recenze a odkazy.
- [ ] 7. Graf energie — čeká na data/obrázek ze starého webu se zdrojem.
- [x] 8. Doladění FAQ, závěrečné výzvy a lift efektů.
- [x] CTA hover: tvrdý posunutý oranžový stín (0 blur, 5px dolů, ~180 ms) místo nájezdu výplně; ověřeno na všech tlačítkách.
- [ ] 9. Botanická scéna — čeká na fotky lístků a surovin.
- Pokladna (/pokladna) je jen náhled — odeslání objednávky čeká na napojení e-shopu; cena Zásilkovny čeká na uživatelku
- [x] Texty karet 01–04 v úvodu vyměněny za nové znění od Anny (01 Co to je, 02 Pro koho, 03 Kdy se hodí, 04 Mendelka).
- [x] Texty karet 01–04 v úvodu podruhé: 01 Co to je (stimulanty, adaptogeny, vitamíny, minerály, ready-to-drink), 02 Pro koho (rovnováha energie a soustředění), 03 Kdy se hodí (práce, studium, tvorba, flow), 04 Věda v receptuře (receptura vyvíjená a vyráběná na Mendelově univerzitě v Brně).
- [x] Odstavec pod „Ne víc kofeinu. Lepší průběh." přepsán na delší text o energii, NALT, cholinu a Lion's Mane; rozestupy i šířka sloupce ponechány původní.
- [x] Sekce složenia: nadpis „Čtyři vrstvy. Síla v synergii.", podtitulek o čtyřech pilířích receptury; třetí blok přejmenován ODOLNOST → ROVNOVÁHA, látky i rozestupy beze změny.
- [x] FAQ: odpověď o kofeinu přepsána (180 mg, 2,5 espressa, NALT/cholin/Lion's Mane); odpověď o sladidlech bez konzervantů, sladkost z přírodních ovocných koncentrátů.
