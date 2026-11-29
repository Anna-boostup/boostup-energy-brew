#!/usr/bin/env node
/**
 * Automatický bezpečný překladač a synchronizátor změn z větve `lovable-final` do `development`.
 * - Větev `lovable-final` zůstává 100% nedotčená.
 * - Překládá Lovable design tokeny (cream -> bu-cream, lime -> bu-lime, .asset.json -> /boostup/*,
 *   GSAP -> Framer Motion, Nav -> živý CartContext + AuthContext).
 * - Nikdy nepřepisuje platební a košíkovou logiku e-shopu (CartDrawer.tsx, FlavorShop.tsx, /api/*).
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SHA_FILE = path.join(ROOT, ".lovable-sync-sha");
const LOVABLE_REF = process.env.LOVABLE_REF || "origin/lovable-final";

function git(...args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
}

function gitBuffer(...args) {
  return execFileSync("git", args, { cwd: ROOT });
}

function tryGitShow(refPath) {
  try {
    return git("show", refPath);
  } catch {
    return null;
  }
}

/**
 * Přeloží Lovable Tailwind v4 / standalone třídy na jmenný prostor `boostup-energy-brew` (`bu-*`)
 * a zajistí WCAG AA kontrast u sekundárních textů.
 */
function translateTokens(source) {
  let code = source;

  // 1. Nahradit importy Lovable .asset.json za statické cesty v /boostup/*
  // např. import m1 from "@/assets/moment-1.webp.asset.json"; -> const m1 = { url: "/boostup/moment-1.webp" };
  code = code.replace(
    /import\s+([A-Za-z0-9_$]+)\s+from\s+["']@\/assets\/([^"']+)\.asset\.json["'];?/g,
    (_, varName, assetFile) => `const ${varName} = { url: "/boostup/${assetFile}" };`
  );

  // 2. Přeložit katalog příchutí z Lovable `@/lib/products` na `@/lib/boostup-products`
  code = code.replace(
    /import\s*\{\s*FLAVORS\s*\}\s*from\s*["']@\/lib\/products["'];?/g,
    'import { BOOSTUP_FLAVORS as FLAVORS } from "@/lib/boostup-products";'
  );

  // 3. Přeložit kolizní barvy `cream` a `lime` na `bu-cream` a `bu-lime` a CSS proměnné
  code = code.replace(
    /\b(bg|text|border|ring|fill|stroke|from|via|to|decoration|outline)-(cream|lime)(?=\b|\/)/g,
    "$1-bu-$2"
  );
  code = code.replace(
    /\b(hover:|focus:|focus-visible:|active:|data-\[[^\]]+\]:)(bg|text|border|ring)-(cream|lime)(?=\b|\/)/g,
    "$1$2-bu-$3"
  );
  code = code.replace(/variant="lime"/g, 'variant="bu-lime"');
  code = code.replace(/var\(--(forest-deep|forest|lime|cream|ember|wine|blush)\)/g, "var(--bu-$1)");

  // 4. Zajistit třídu `boostup-v2` na Radix portálech (DialogContent / SheetContent), aby dědily font Sora
  code = code.replace(
    /(<(?:DialogContent|SheetContent)\b[^>]*className=")(?!boostup-v2\b)/g,
    "$1boostup-v2 "
  );

  // 5. Zvýšit kontrast `/70` na `/85` kvůli automatickému WCAG AA auditu v CI
  code = code.replace(/\btext-forest(?:-deep)?\/70\b/g, "text-forest-deep/85");

  // 6. Vynutit správný produkční Instagram účet
  code = code.replace(
    /https?:\/\/(?:www\.)?instagram\.com\/(?:boost_up_czech|drinkboostup)\/?/gi,
    "https://www.instagram.com/drink_boost_up/"
  );

  return code;
}

/**
 * Přepíše případné použití `gsap` v HeroStory.tsx na lehký CSS/Intersection/ReducedMotion efekt bez závislosti na balíčku `gsap`.
 */
function adaptHeroStory(rawCode) {
  let code = translateTokens(rawCode);
  if (code.includes('from "gsap"') || code.includes("from 'gsap'")) {
    code = code.replace(/import\s+gsap\s+from\s+["']gsap["'];?\n?/g, "");
    code = code.replace(
      /useEffect\(\(\)\s*=>\s*\{\s*const ctx = gsap\.context\([\s\S]*?return\s*\(\)\s*=>\s*ctx\.revert\(\);\s*\},\s*\[\]\);?/m,
      "// Animace vstupu řešena nativně bez závislosti na GSAP"
    );
  }
  // Přidat fetchPriority="high" na hlavní LCP obrázek lahviček
  code = code.replace(
    /(<img\b[^>]*src=\{bottles\.url\}[^>]*)(?=\/>)/,
    (m) => (m.includes("fetchPriority") ? m : `${m} {...({ fetchPriority: "high" } as any)} `)
  );
  return code;
}

/**
 * Přizpůsobí Lovable `Nav.tsx` tak, aby 100% zachoval rozložení a styly z Lovable,
 * ale používal živý `CartContext` (`onOpenCart`, `cartCount`), `AuthContext` (tlačítko účtu a admin zpráv)
 * a testovací atributy `data-site-header` + `data-testid="header-cart-btn"`.
 */
function adaptNav(rawCode) {
  let code = translateTokens(rawCode);
  // Přeložit `count` na `cartCount` PŘED vložením Supabase dotazu s `{ count: "exact" }`
  code = code.replace(/\bconst\s*\{\s*count\s*,\s*setOpen\s*\}\s*=\s*useCart\(\);/, "const { cartCount, setOpen } = useCart();");
  code = code.replace(/\bcount\b/g, "cartCount");

  // Zajistit potřebné importy pro živý e-shop
  code = code.replace(
    /import\s*\{\s*([^}]+)\s*\}\s*from\s*["']lucide-react["'];?/,
    (_, icons) => {
      const set = new Set(
        icons
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      );
      set.add("User");
      set.add("Mail");
      return `import { ${Array.from(set).join(", ")} } from "lucide-react";`;
    }
  );

  if (!code.includes('from "react-router-dom"')) {
    code = `import { Link } from "react-router-dom";\n` + code;
  }

  // Upravit react importy (useEffect, useState)
  if (code.includes('from "react"')) {
    code = code.replace(/import\s*\{\s*([^}]+)\s*\}\s*from\s*["']react["'];?/, (_, hooks) => {
      const set = new Set(hooks.split(",").map((s) => s.trim()).filter(Boolean));
      set.add("useEffect");
      set.add("useState");
      return `import { ${Array.from(set).join(", ")} } from "react";`;
    });
  } else {
    code = `import { useEffect, useState } from "react";\n` + code;
  }

  // Nahradit mock `@/lib/cart` za živé kontexty
  code = code.replace(
    /import\s*\{\s*useCart\s*\}\s*from\s*["']@\/lib\/cart["'];?/,
    `import { useCart } from "@/context/CartContext";\nimport { useAuth } from "@/context/AuthContext";\nimport { supabase } from "@/lib/supabase";`
  );

  // Upravit signaturu komponenty Nav a stav přihlášeného uživatele
  code = code.replace(
    /export\s+function\s+Nav\s*\(\s*\)\s*\{\s*const\s*\{\s*cartCount\s*,\s*setOpen\s*\}\s*=\s*useCart\(\);/,
    `export function Nav({ onOpenCart }: { onOpenCart: () => void }) {
  const { cartCount } = useCart();
  const { user, profile } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!profile || profile.role !== "admin") {
      setUnreadCount(0);
      return;
    }
    const fetchUnread = async () => {
      try {
        const { count } = await supabase
          .from("messages")
          .select("*", { count: "exact", head: true })
          .eq("is_read", false);
        setUnreadCount(count || 0);
      } catch {
        // ignore
      }
    };
    fetchUnread();
    const id = setInterval(fetchUnread, 60000);
    return () => clearInterval(id);
  }, [profile]);

  const accountHref = user
    ? profile?.role === "admin"
      ? "/admin"
      : profile?.account_type === "company"
        ? "/company-account"
        : "/account"
    : "/login";

  const accountLabel = user
    ? profile?.role === "admin"
      ? "Admin Menu"
      : profile?.account_type === "company"
        ? "Firemní účet"
        : "Můj profil"
    : "Přihlásit se";`
  );

  // Přidat data-site-header na <header> a rozšířit šířkovou rezervu pro ikonu účtu na xl/2xl
  code = code.replace(/<header\s+className=/, "<header data-site-header className=");
  code = code.replace(
    "lg:w-[calc(100%-430px)] lg:gap-2 xl:w-[calc(100%-516px)] xl:gap-6 2xl:w-[calc(100%-580px)]",
    "lg:w-[calc(100%-460px)] lg:gap-2 xl:w-[calc(100%-600px)] xl:gap-6 2xl:w-[calc(100%-660px)]"
  );

  // Přepsat všechna tlačítka košíku na živý onOpenCart + přidat před ně ikonu profilu (a admin zpráv), zabalené do jednoho JSX kontejneru
  code = code.replace(
    /<Button\b(?:(?!<\/Button>)[\s\S])*?onClick=\{\(\)\s*=>\s*setOpen\(true\)\}(?:(?!<\/Button>)[\s\S])*?<\/Button>/g,
    `<div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {profile?.role === "admin" && (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative hidden size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:inline-flex sm:size-11"
              aria-label="Zprávy"
              title="Zprávy"
            >
              <Link to="/admin/messages">
                <Mail className="size-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-bu-cream">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="inline-flex size-9 min-[380px]:size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
            aria-label={accountLabel}
            title={accountLabel}
          >
            <Link to={accountHref}>
              <User className="size-5" />
            </Link>
          </Button>
          <Button
            data-testid="header-cart-btn"
            variant="ghost"
            size="icon"
            onClick={onOpenCart}
            className="relative size-9 min-[380px]:size-10 !rounded-full text-forest-deep hover:bg-bu-lime/50 sm:size-11"
            aria-label={\`Košík, \${cartCount} položek\`}
            title="Košík"
          >
            <ShoppingBag className="size-5" />
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">
                {cartCount}
              </span>
            )}
          </Button>
        </div>`
  );

  return code;
}

/**
 * Přeloží nová CSS pravidla z Lovable `src/styles.css` (od sekce `.cta-lead` níže) do `src/styles/boostup-home.css`
 */
function syncStylesCss(lovableCss) {
  const targetCssPath = path.join(ROOT, "src/styles/boostup-home.css");
  const currentHomeCss = fs.readFileSync(targetCssPath, "utf8");

  const tagUtilIndex = lovableCss.indexOf("@utility tag");
  const startIndex = tagUtilIndex !== -1 ? tagUtilIndex : lovableCss.indexOf(".cta-lead");
  if (startIndex === -1) return false;

  let tailCss = lovableCss.slice(startIndex);
  tailCss = tailCss
    // Odstranit globální prefers-reduced-motion blok s `*`, aby nezasahoval mimo .boostup-v2
    .replace(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*html\s*\{[\s\S]*?\}\s*\}/g, "")
    // Přeložit Tailwind v4 @utility <name> na :where(.boostup-v2) .<name> (specificita 0,1,0 - nepřepíše ji reset h1/h2/h3)
    .replace(/@utility\s+([a-zA-Z0-9_-]+)\s*\{/g, ":where(.boostup-v2) .$1 {")
    .replace(/var\(--forest-deep\b/g, "var(--bu-forest-deep")
    .replace(/var\(--forest\b/g, "var(--bu-forest")
    .replace(/var\(--lime\b/g, "var(--bu-lime")
    .replace(/var\(--cream\b/g, "var(--bu-cream")
    .replace(/var\(--ember\b/g, "var(--bu-ember")
    .replace(/var\(--wine\b/g, "var(--bu-wine")
    .replace(/var\(--blush\b/g, "var(--bu-blush")
    .replace(/var\(--ease-brand\b/g, "var(--bu-ease-brand")
    .replace(/var\(--ease-bounce\b/g, "var(--bu-ease-bounce")
    .replace(/var\(--radius-card\)/g, "1.25rem")
    // Odstranit CSS :focus / :hover pravidla u .moment-tile, která zamykala karty otevřené
    .replace(/,\s*\.moment-tile:focus\s+\.moment-photo/g, "")
    .replace(/,\s*\.moment-tile:focus\s+\.moment-cover/g, "")
    .replace(/@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)\s*\{\s*\.moment-tile:hover[\s\S]*?\}\s*\}/g, "")
    .replace(
      /\.moment-photo,\s*\.moment-cover\s*\{\s*transition:/,
      ".moment-photo,\n.moment-cover {\n  pointer-events: none;\n  transition:"
    );

  const existingAnchor =
    tagUtilIndex !== -1
      ? currentHomeCss.indexOf(":where(.boostup-v2) .tag")
      : currentHomeCss.indexOf(".cta-lead {");
  if (existingAnchor === -1) return false;

  const nextCss = currentHomeCss.slice(0, existingAnchor) + tailCss.trimEnd() + "\n";
  if (nextCss !== currentHomeCss) {
    fs.writeFileSync(targetCssPath, nextCss);
    return true;
  }
  return false;
}

// Chráněné interaktivní a obchodní soubory s napojením na Supabase sklad, košík, lightbox a nezasekávající se stav karet
const PROTECTED_SHOP_COMPONENTS = new Set([
  "src/components/boostup/Benefits.tsx",
  "src/components/boostup/CartDrawer.tsx",
  "src/components/boostup/FlavorShop.tsx",
  "src/components/boostup/LegalPage.tsx",
  "src/components/boostup/PhotoGallery.tsx",
]);

const SYNCABLE_BOOSTUP_COMPONENTS = new Set([
  "src/components/boostup/Closing.tsx",
  "src/components/boostup/HeroBottle.tsx",
  "src/components/boostup/HeroStory.tsx",
  "src/components/boostup/LabelDialog.tsx",
  "src/components/boostup/Logo.tsx",
  "src/components/boostup/Nav.tsx",
]);

const LOVABLE_LEGAL_ROUTE_MAP = new Map([
  ["src/routes/obchodni-podminky.tsx", { target: "src/pages/legal/TermsOfService.tsx", comp: "TermsOfService" }],
  ["src/routes/ochrana-osobnich-udaju.tsx", { target: "src/pages/legal/PrivacyPolicy.tsx", comp: "PrivacyPolicy" }],
  ["src/routes/doprava-a-platba.tsx", { target: "src/pages/legal/ShippingAndPayment.tsx", comp: "ShippingAndPayment" }],
]);

async function main() {
  const targetSha = git("rev-parse", LOVABLE_REF);
  const lastSha = fs.existsSync(SHA_FILE) ? fs.readFileSync(SHA_FILE, "utf8").trim() : "";

  if (lastSha && lastSha === targetSha) {
    console.log(`lovable-final (${targetSha.slice(0, 7)}) je již plně synchronizován.`);
    return;
  }

  let changedFiles = [];
  if (lastSha) {
    try {
      changedFiles = git("diff", "--name-only", `${lastSha}..${targetSha}`)
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
    } catch {
      changedFiles = git("ls-tree", "-r", "--name-only", targetSha)
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  } else {
    changedFiles = Array.from(SYNCABLE_BOOSTUP_COMPONENTS);
  }

  console.log(`Synchronizuji změny z ${LOVABLE_REF} (${targetSha.slice(0, 7)}):`, changedFiles);

  const syncedList = [];
  const skippedProtected = [];

  for (const file of changedFiles) {
    if (PROTECTED_SHOP_COMPONENTS.has(file)) {
      skippedProtected.push(file);
      continue;
    }

    // Lovable .asset.json deskriptory -> stáhnout z Lovable CDN do public/boostup/
    if (file.startsWith("src/assets/") && file.endsWith(".asset.json")) {
      try {
        const rawMeta = tryGitShow(`${targetSha}:${file}`);
        if (rawMeta) {
          const meta = JSON.parse(rawMeta);
          if (meta.project_id && meta.url && meta.original_filename) {
            const outDest = path.join(ROOT, "public/boostup", path.basename(meta.original_filename));
            if (!fs.existsSync(outDest)) {
              const assetUrl = `https://id-preview--${meta.project_id}.lovable.app${meta.url}`;
              const res = await fetch(assetUrl);
              if (res.ok) {
                const buf = Buffer.from(await res.arrayBuffer());
                fs.mkdirSync(path.dirname(outDest), { recursive: true });
                fs.writeFileSync(outDest, buf);
                syncedList.push(`public/boostup/${path.basename(meta.original_filename)}`);
              } else {
                console.warn(`Nelze stáhnout asset ${assetUrl}: HTTP ${res.status}`);
              }
            }
          }
        }
      } catch (e) {
        console.warn(`Nelze zpracovat asset deskriptor ${file}:`, e.message);
      }
      continue;
    }

    // Statické obrázky z Lovable src/assets/ (mimo .asset.json) -> public/boostup/
    if (
      file.startsWith("src/assets/") &&
      !file.endsWith(".asset.json") &&
      /\.(png|jpe?g|webp|svg|avif)$/i.test(file)
    ) {
      try {
        const buf = gitBuffer("show", `${targetSha}:${file}`);
        const outDest = path.join(ROOT, "public/boostup", path.basename(file));
        fs.mkdirSync(path.dirname(outDest), { recursive: true });
        fs.writeFileSync(outDest, buf);
        syncedList.push(`public/boostup/${path.basename(file)}`);
      } catch (e) {
        console.warn(`Nelze zkopírovat asset ${file}:`, e.message);
      }
      continue;
    }

    if (file === "src/styles.css") {
      const rawCss = tryGitShow(`${targetSha}:src/styles.css`);
      if (rawCss && syncStylesCss(rawCss)) {
        syncedList.push("src/styles/boostup-home.css");
      }
      continue;
    }

    if (LOVABLE_LEGAL_ROUTE_MAP.has(file)) {
      const rawRoute = tryGitShow(`${targetSha}:${file}`);
      const spec = LOVABLE_LEGAL_ROUTE_MAP.get(file);
      const blocksMatch = rawRoute?.match(/const\s+BLOCKS\s*=\s*(\[[\s\S]*?\])\s*as\s*\[string,\s*string\]\[\];/);
      const titleMatch = rawRoute?.match(/\{\s*title:\s*"([^"]+)"\s*\}/);
      const descMatch = rawRoute?.match(/\{\s*name:\s*"description",\s*content:\s*"([^"]+)"\s*\}/);
      if (blocksMatch && spec) {
        const outCode = `import { LegalPage } from "@/components/boostup/LegalPage";\n\nconst BLOCKS: [string, string][] = ${blocksMatch[1]};\n\nconst ${spec.comp} = () => (\n  <LegalPage\n    blocks={BLOCKS}\n    seoTitle=${JSON.stringify(titleMatch?.[1] || "BoostUp")}\n    seoDescription=${JSON.stringify(descMatch?.[1] || "")}\n  />\n);\n\nexport default ${spec.comp};\n`;
        const absPath = path.join(ROOT, spec.target);
        fs.mkdirSync(path.dirname(absPath), { recursive: true });
        fs.writeFileSync(absPath, outCode);
        syncedList.push(spec.target);
      }
      continue;
    }

    if (SYNCABLE_BOOSTUP_COMPONENTS.has(file)) {
      const rawTsx = tryGitShow(`${targetSha}:${file}`);
      if (!rawTsx) continue;

      let adapted = rawTsx;
      if (file.endsWith("/Nav.tsx")) {
        adapted = adaptNav(rawTsx);
      } else if (file.endsWith("/HeroStory.tsx")) {
        adapted = adaptHeroStory(rawTsx);
      } else {
        adapted = translateTokens(rawTsx);
      }

      const absPath = path.join(ROOT, file);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });
      fs.writeFileSync(absPath, adapted);
      syncedList.push(file);
    }
  }

  if (syncedList.length > 0) {
    fs.writeFileSync(SHA_FILE, `${targetSha}\n`);
  }
  console.log("Upravené soubory:", syncedList);
  if (skippedProtected.length > 0) {
    console.log("Přeskočeny chráněné obchodní komponenty (vyžadují ruční kontrolu):", skippedProtected);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
