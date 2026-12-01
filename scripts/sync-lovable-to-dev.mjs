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

/** Zachová newsletter v patičce uvnitř viewportu i na 320px telefonech. */
function adaptClosing(rawCode) {
  return translateTokens(rawCode)
    .replace(
      'className="flex w-full items-center gap-2 rounded-full',
      'className="flex min-w-0 w-full max-w-full items-center gap-2 rounded-full'
    )
    .replace(
      'className="grid gap-12 pt-16 pb-16 lg:grid-cols-12 lg:gap-12"',
      'className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-12 pt-16 pb-16 lg:grid-cols-12 lg:gap-12"'
    )
    .replace('className="lg:col-span-5"', 'className="min-w-0 lg:col-span-5"');
}

/**
 * Přizpůsobí Lovable `Nav.tsx` tak, aby 100% zachoval rozložení a styly z Lovable,
 * ale používal živý `CartContext` (`onOpenCart`, `cartCount`), `AuthContext` (tlačítko účtu a admin zpráv)
 * a testovací atributy `data-site-header` + `data-testid="header-cart-btn"`.
 */
function adaptNav(rawCode) {
  const linksMatch = rawCode.match(/const\s+LINKS\s*=\s*\[[\s\S]*?\];/);
  const linksBlock =
    linksMatch?.[0] ??
    `const LINKS = [
  { href: "#prichute", label: "Příchutě" },
  { href: "#kdy", label: "Jak funguje" },
  { href: "#slozeni", label: "Složení" },
  { href: "#proc", label: "Naše vize" },
  { href: "#faq", label: "FAQ" },
  { href: "#firmy", label: "Pro firmy" },
];`;

  return `import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, ShoppingBag, User } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

const ACTION_CLASS = "relative z-20 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-forest-deep transition-colors hover:bg-bu-lime hover:text-forest-deep focus-visible:bg-bu-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest active:bg-bu-lime sm:size-12";
const ACTION_ICON_CLASS = "pointer-events-none size-5 shrink-0 sm:size-6";

${linksBlock}

export function Nav({ onOpenCart }: { onOpenCart: () => void }) {
  const { cartCount } = useCart();
  const { user, profile } = useAuth();

  const accountHref = user
    ? profile?.account_type === "company"
      ? "/company-account"
      : "/account"
    : "/login";

  const accountLabel = user
    ? profile?.account_type === "company"
      ? "Firemní účet"
      : "Můj profil"
    : "Přihlásit se";
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeMobileMenu = () => {
      if (desktop.matches) setMenu(false);
    };
    desktop.addEventListener("change", closeMobileMenu);
    return () => desktop.removeEventListener("change", closeMobileMenu);
  }, []);

  const cartButton = (
    <div className="relative z-10 flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Link
            to={accountHref}
            data-testid="header-account-btn"
            aria-label={accountLabel}
            title={accountLabel}
            className={ACTION_CLASS}
          >
            <User aria-hidden="true" strokeWidth={2} className={ACTION_ICON_CLASS} />
          </Link>
          <button
            type="button"
            data-testid="header-cart-btn"
            onClick={onOpenCart}
            className={ACTION_CLASS}
            aria-label={\`Košík, \${cartCount} položek\`}
            title="Košík"
          >
            <ShoppingBag aria-hidden="true" strokeWidth={2} className={ACTION_ICON_CLASS} />
            {cartCount > 0 && (
              <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-ember text-[10px] font-bold text-forest-deep">
                {cartCount}
              </span>
            )}
          </button>
        </div>
  );

  return (
    <header data-site-header className="fixed inset-x-0 top-0 z-40 border-b-2 border-forest/70 bg-bu-cream/95 backdrop-blur-md">
      <nav aria-label="Hlavní navigace" className="relative flex h-[63px] items-center justify-between px-4 lg:hidden">
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="grid size-11 shrink-0 place-items-center rounded-full text-forest-deep transition-colors hover:bg-bu-lime/50"
              aria-label="Otevřít menu"
              aria-expanded={menu}
            >
              <Menu className="size-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="top" className="boostup-v2 bg-bu-cream text-forest-deep lg:hidden [&>button]:text-forest-deep" aria-describedby={undefined}>
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <ul className="mt-10 flex flex-col gap-6 pb-6">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setMenu(false)}
                    className="block whitespace-nowrap rounded-full px-4 py-3 text-center text-base font-medium text-forest transition-colors hover:bg-bu-lime/50"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex justify-center">
              <Button asChild variant="bu-lime" size="lg">
                <a href="#koupit" onClick={() => setMenu(false)}>Koupit <ArrowRight /></a>
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        <a
          href="#top"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-forest"
          aria-label="BoostUp – domů"
        >
          <Logo className="h-5 min-[360px]:h-6" />
        </a>

        {cartButton}
      </nav>

      <nav
        aria-label="Hlavní navigace"
        className="relative mx-auto hidden h-[71px] max-w-[1728px] flex-nowrap items-center gap-x-6 px-8 lg:flex xl:h-[97px] xl:gap-x-8"
      >
        <a href="#top" className="shrink-0 text-forest" aria-label="BoostUp – domů">
          <Logo className="h-4 min-[360px]:h-5 md:h-5 lg:h-6 xl:h-9" />
        </a>
        <div data-nav-links className="flex min-w-0 flex-1 items-center justify-center gap-2 xl:gap-4 2xl:gap-6">
          <span aria-hidden className="pointer-events-none h-[2px] min-w-0 max-w-[56px] flex-1 bg-forest xl:max-w-[112px]" />
          <ul className="flex shrink-0 items-center gap-0 xl:gap-1 2xl:gap-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="block whitespace-nowrap rounded-full px-1 py-2 text-center text-[11px] font-medium text-forest transition-colors hover:bg-bu-lime/50 lg:px-1.5 lg:text-[13px] xl:px-2.5 xl:text-base 2xl:text-lg">{l.label}</a>
              </li>
            ))}
          </ul>
          <span aria-hidden className="pointer-events-none h-[2px] min-w-0 max-w-[56px] flex-1 bg-forest xl:max-w-[112px]" />
        </div>
        <div data-nav-actions className="relative z-20 ml-6 flex shrink-0 items-center gap-1.5 xl:ml-8">
          {cartButton}
          <Button asChild variant="bu-lime" size="lg" className="h-11 px-3 text-sm min-[360px]:px-4 sm:h-12 sm:px-6 sm:text-base xl:h-14 xl:min-w-40 2xl:min-w-48 2xl:text-lg [&_svg]:hidden min-[360px]:[&_svg]:block">
            <a href="#koupit">Koupit <ArrowRight /></a>
          </Button>
        </div>
      </nav>
    </header>
  );
}
`;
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
      } else if (file.endsWith("/Closing.tsx")) {
        adapted = adaptClosing(rawTsx);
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
