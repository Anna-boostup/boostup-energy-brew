# MANUÁL: Přímé Apple Pay & Google Pay přes GoPay Payments API v4

Tento dokument popisuje připravenou integraci **GoPay Payments API v4 (`Flow B`)** ve větvi `development` (commit `21a4788`) a přesný postup, jak ji v administraci GoPay a na Vercelu přepnout do ostrého (nebo sandbox) provozu.

---

## 1. Jak integrace funguje

Cílem je odstranit mezikrok přesměrování na externí bránu `gopay.com` u zákazníků, kteří ve spodní části pokladny (`CheckoutPage`) vyplní doručovací údaje (včetně Zásilkovny, IČO/DIČ nebo slevového kódu) a zvolí **Google Pay** nebo **Apple Pay** — stejně jako to dělá např. `edalnice.gov.cz`.

### Architektura a soubory
- **Serverový helper (`api/_lib/gopay-v4.ts`)**:
  - Používá oficiální `@gopaycz/gopay-js-sdk`.
  - Vytváří platbu přes `POST /eshops/{goid}/payments` vč. kompletních údajů zákazníka a ISO-3 kódu země (`CZ` → `CZE`, `SK` → `SVK`, …).
  - Do prohlížeče vrací přes HTTPS `POST` s hlavičkou `Cache-Control: no-store` jednorázový `paymentSecret`, `shareableKey` a `clientId` (nikdy se nelogují ani neukládají do URL).
  - Ověřuje podpis v4 webhooků (`X-GoPay-Signature`) přes veřejné JWK klíče GoPay (`verifyWebhook`) a následně dotazuje stav platby (`getPaymentStatus`).
- **Vytvoření platby (`api/create-gopay-payment.ts`)**:
  - Cenu vždy přepočítává serverově přes `calculateSecureOrderTotal`.
  - **Automatické přepínání v4 / v3**:
    - Přímé Apple Pay a Google Pay používají **GoPay API v4 (`mode: 'v4'`)** jen se zadanými klíči a při výslovném nastavení `GOPAY_V4_ENABLED=true`.
    - Běžná platba kartou i všechny platby při vypnuté v4 zůstávají na hostované **GoPay API v3 (`mode: 'v3'`)**.
    - V režimu `IS_TEST_MODE=true` zůstává aktivní testovací bypass pro Playwright E2E testy.
- **Duální webhook (`api/gopay-webhook.ts`)**:
  - Zpracovává jak nový **GoPay API v4 webhook** (`POST` JSON s hlavičkou `X-GoPay-Signature`, událost `payments.paid`), tak původní **GoPay API v3 notifikaci** (`GET /api/gopay-webhook?id=...`).
  - Po potvrzení stavu `PAID` označí objednávku jako `paid`, zapíše notifikaci do `messages` a u Zásilkovny automaticky založí zásilku (`createPacketaPacket`).
- **Klientská pokladna (`src/lib/gopayV4Wallet.ts`, `src/components/checkout/GoPayV4WalletModal.tsx`, `src/pages/CheckoutPage.tsx`)**:
  - Jakmile zákazník v pokladně vybere `Google Pay` nebo `Apple Pay`, na pozadí se přednačte `@gopaycz/gopay-js-sdk-browser` i skript dané peněženky.
  - **Google Pay** (dostupné na Androidu i v desktopovém Chrome/Edge): po kliknutí na **„Závazně objednat“** se okamžitě v rámci téhož kliknutí otevře nativní okno Google Pay s výběrem karty (`PaymentsClient.loadPaymentData`) — **bez mezikroku a bez druhého kliknutí**.
  - **Apple Pay**: kvůli bezpečnostnímu omezení WebKitu/Safari se po uložení objednávky otevře lehké modální okno přímo nad pokladnou s nativním `<apple-pay-button>` bez opuštění webu `drinkboostup.cz`. Pokud by doména u Apple ještě nebyla ověřená, automaticky přepne na záložní `gw_url`.
  - **Ochrana proti duplicitním objednávkám**: pokud zákazník okno Apple Pay / Google Pay zavře (`Cancel`) a klikne na zaplacení znovu se stejným košíkem a údaji, pokladna znovu použije již vytvořenou objednávku a neodečítá sklad dvakrát.
- **Content Security Policy (`vercel.json`)**:
  - Povoleny domény `https://pay.google.com`, `https://*.google.com`, `https://www.gstatic.com` a `https://applepay.cdn-apple.com`.

---

## 2. Checklist pro aktivaci GoPay API v4 (GoPay Admin + Vercel)

### Krok 1: Získání GoPay API v4 klíčů v GoPay Adminu
1. Přihlaste se do administrace **GoPay** (nejdříve doporučeno vyzkoušet na Sandbox účtu, poté na produkčním GoID).
2. V nastavení integrace / API v4 vygenerujte **`Shareable Key`** (veřejný klíč pro Browser SDK) a ověřte přihlašovací údaje **`Client ID`**, **`Client Secret`** a **`GoID`** s oprávněními pro API v4 (`payment:write`, `payment:read`, `card:write`, `shared:read`).

### Krok 2: Nastavení proměnných prostředí ve Vercelu
V projektu `boostup-energy-brew` na Vercelu (**Settings → Environment Variables**) přidejte nejdříve pro **Preview** (`test.drinkboostup.cz`, `preview.drinkboostup.cz`) a po otestování i pro **Production** (`www.drinkboostup.cz`):

| Proměnná | Povinné | Popis |
| :--- | :---: | :--- |
| `GOPAY_SHAREABLE_KEY` | **ANO** | Hlavní přepínač a klíč pro Browser SDK. Jakmile je vyplněn, backend začne vytvářet platby přes API v4. |
| `GOPAY_V4_ENV` | Doporučeno | `sandbox` (pro testovací bránu) nebo `production` (pro ostrý provoz). |
| `GOPAY_V4_GO_ID` | Volitelné | Vyplňte jen pokud se GoID pro v4 liší od stávajícího `GOPAY_GO_ID`. |
| `GOPAY_V4_CLIENT_ID` | Volitelné | Vyplňte jen pokud se Client ID pro v4 liší od stávajícího `GOPAY_CLIENT_ID`. |
| `GOPAY_V4_CLIENT_SECRET` | Volitelné | Vyplňte jen pokud se Client Secret pro v4 liší od stávajícího `GOPAY_CLIENT_SECRET`. |
| `GOPAY_V4_ENABLED` | Pro aktivaci v4 | Výchozí stav je vypnuto. `true` zapíná v4 jen pro přímé peněženky. Návrat na v3: `false` a nové nasazení; webhook dále přijímá v4 notifikace pro již založené platby. |

> Po uložení proměnných na Vercelu spusťte **Redeploy** daného prostředí, aby Edge funkce načetly nové env proměnné.

### Krok 3: Ověření domény pro Apple Pay (`.well-known`)
Aby Safari povolilo přímé otevření Apple Pay na naší doméně bez přesměrování na `gopay.com`:
1. V GoPay administraci u nastavení **Apple Pay** stáhněte ověřovací soubor domény (`apple-developer-merchantid-domain-association`).
2. Vložte jeho obsah do souboru `public/.well-known/apple-developer-merchantid-domain-association` v repozitáři a nasaďte.
3. V GoPay administraci zaregistrujte a ověřte domény:
   - `test.drinkboostup.cz`
   - `preview.drinkboostup.cz`
   - `www.drinkboostup.cz` (při nasazení do `main`)
4. *Poznámka ke koexistenci se Stripe Express Checkoutem*: Na jedné URL `/.well-known/apple-developer-merchantid-domain-association` může být v jeden okamžik uložen jeden soubor. Dokud soubor pro GoPay není nahrán nebo doména není ověřená, `GoPayV4WalletModal` automaticky přesměruje Apple Pay na `gw_url`, takže platba přes Apple Pay proběhne bez chyby.

### Krok 4: Nastavení Webhook URL v GoPay Adminu (API v4)
V nastavení webhooků e-shopu v GoPay Adminu nastavte cílovou adresu:
- Test: `https://test.drinkboostup.cz/api/gopay-webhook`
- Preview: `https://preview.drinkboostup.cz/api/gopay-webhook`
- Produkce: `https://www.drinkboostup.cz/api/gopay-webhook`

Endpoint automaticky ověří kryptografický podpis v hlavičce `X-GoPay-Signature`, při selhání podpisu vrátí `400`, při dočasné nedostupnosti klíčů vrátí `503` (aby GoPay doručení zopakoval) a po ověření události `payments.paid` propíše stav `paid` do Supabase a vytvoří zásilku v Zásilkovně.

---

## 3. Jak rychle otestovat po nasazení klíčů
1. Otevřete `https://test.drinkboostup.cz` v **Chrome** (na telefonu nebo desktopu s uloženou kartou v Google Pay), vložte produkt do košíku a přejděte do pokladny.
2. Vyplňte doručovací údaje, zvolte **Google Pay**, zaškrtněte VOP a klikněte na **„Závazně objednat“** → okamžitě vyskočí nativní okno Google Pay s výběrem karty.
3. Na **iPhonu / Macu v Safari** zvolte **Apple Pay** a klikněte na **„Závazně objednat“** → přímo nad pokladnou se zobrazí nativní tlačítko Apple Pay s potvrzením přes Face ID / Touch ID.
4. V CRM (`crm-test.drinkboostup.cz`) zkontrolujte, že objednávka přešla po zaplacení ze stavu `pending` na `paid`.

## 4. První kontrola v produkci – bez zaplacení

1. Nasaďte s v4 vypnutou. Nechte stávající produkční údaje v3 ve Vercelu beze změny. Produkční API secret nepřebírejte ze sdílených snímků; jeho výměnu koordinujte s provozovatelem, aby se nepřerušily platby ani oznámení.
2. Na `www.drinkboostup.cz` vytvořte jednu označenou interní objednávku v CZK, zvolte běžnou platbu kartou a ověřte, že se otevře hostovaná GoPay brána se správnou částkou a referencí. Pokud je k dispozici osobní odběr, použijte ho místo dopravce.
3. Na bráně nic neplaťte ani nezadávejte kartu. Po zavření okna ověřte v CRM, že objednávka není zaplacená, a standardním postupem ji ukliďte. Zahájení může i bez zaplacení vytvořit objednávku, rezervaci nebo zápis v CRM.
4. Tento postup potvrzuje pouze vytvoření platby v3. Produkční v4 zapněte odděleně až po ověření GoPay konfigurace pro přímé peněženky, registrace Apple Pay a kompatibility se Stripe Express. Po zapnutí ověřte také podepsané oznámení; otevření brány bez zaplacení jej neověří.
