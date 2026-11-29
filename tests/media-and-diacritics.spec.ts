import { test, expect } from './fixtures';

/**
 * Kontrola fotek, grafických podkladů a české diakritiky (Preview Quality Gate)
 *
 * 1. Fotky & grafické podklady:
 *    - žádné HTTP >= 400, selhané požadavky ani HTML fallback místo obrázku,
 *    - všechny 4 příchutě v konfigurátoru, všech 13 fotek v komunitní galerii,
 *      portrét zakladatele, B2B přípitek, technický náčrt i lahvičky v košíku / pokladně
 *      mají `complete === true` a `naturalWidth > 0 && naturalHeight > 0`,
 *    - CSS `mask-image` loga (<Logo />) se reálně stáhne a dekóduje jako obrázek,
 *    - žádná viditelná fotka není zdeformovaná chybějícím `object-cover` / `object-contain`.
 *
 * 2. Česká diakritika & kódování:
 *    - všech 30 českých znaků s diakritikou (malá i VELKÁ: ěščřžýáíéúůťďňó / ĚŠČŘŽÝÁÍÉÚŮŤĎŇÓ)
 *      se ve webfontech Sora (400, 600, 700, 800) i Poppins (400, 700, 800) vykreslí nativním
 *      glyfem daného písma (bez pádu do systémového fallbacku),
 *    - na veřejných stránkách a v otevřených modálech (etiketa složení, vrstvy, FAQ, košík,
 *      pokladna, potvrzení i chyba platby, právní dokumenty) se nevyskytují:
 *        • znaky náhrady U+FFFD („“),
 *        • rozbité UTF-8 sekvence (mojibake typu „Ä›“, „Å™“, „Ã¡“),
 *        • neescapované HTML entity v textu („&nbsp;“, „&amp;“, „&#...;“),
 *        • rozložené NFD kombinující háčky/čárky (U+0300–U+036F).
 */

const CZECH_DIACRITICS_ALL = 'ěščřžýáíéúůťďňóĚŠČŘŽÝÁÍÉÚŮŤĎŇÓ'.split('');

const PUBLIC_PAGES_FOR_DIACRITICS = [
  '/',
  '/login',
  '/register',
  '/checkout',
  '/payment/success?orderNumber=BUP123456&amount=849&status=pending',
  '/payment/error?message=Platba%20byla%20zam%C3%ADtnuta%20bankou.',
  '/obchodni-podminky',
  '/ochrana-osobnich-udaju',
  '/doprava-a-platba',
  '/reklamace',
];

async function scrollFullPage(page: any) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
}

async function auditVisibleImagesAndMasks(page: any): Promise<string[]> {
  return page.evaluate(async () => {
    const problems: string[] = [];

    // 1) Všechny viditelné <img> elementy
    const imgs = Array.from(document.querySelectorAll('img'));
    for (const img of imgs) {
      const cs = getComputedStyle(img);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
        continue;
      }
      const rect = img.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;

      const src = img.currentSrc || img.getAttribute('src') || '(bez src)';

      // Počkáme krátce, pokud se obrázek právě dotahuje po scrollu
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 4000);
        });
      }

      if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
        problems.push(`Nenačtený obrázek: ${src} (complete=${img.complete}, natural=${img.naturalWidth}×${img.naturalHeight})`);
        continue;
      }

      // Kontrola deformace poměru stran (pokud není nastavený object-cover / object-contain / scale-down)
      if (cs.objectFit === 'fill' && img.naturalHeight > 0 && rect.height > 10) {
        const naturalRatio = img.naturalWidth / img.naturalHeight;
        const renderedRatio = rect.width / rect.height;
        const relDiff = Math.abs(renderedRatio - naturalRatio) / naturalRatio;
        if (relDiff > 0.25) {
          problems.push(
            `Zdeformovaný poměr stran u ${src}: vykresleno ${Math.round(rect.width)}×${Math.round(rect.height)} (poměr ${renderedRatio.toFixed(2)}), originál ${img.naturalWidth}×${img.naturalHeight} (poměr ${naturalRatio.toFixed(2)})`
          );
        }
      }
    }

    // 2) CSS mask-image / -webkit-mask-image (např. <Logo />)
    const maskUrls = new Set<string>();
    for (const el of Array.from(document.querySelectorAll('[role="img"], .logo-mask'))) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const rawMask =
        cs.maskImage && cs.maskImage !== 'none'
          ? cs.maskImage
          : (cs as any).webkitMaskImage || '';
      const matches = String(rawMask).matchAll(/url\(["']?([^"')]+)["']?\)/g);
      for (const m of matches) {
        if (m[1] && !m[1].startsWith('data:')) maskUrls.add(m[1]);
      }
    }

    for (const url of maskUrls) {
      const ok = await new Promise<boolean>((resolve) => {
        const probe = new Image();
        probe.onload = () => resolve(probe.naturalWidth > 0 && probe.naturalHeight > 0);
        probe.onerror = () => resolve(false);
        setTimeout(() => resolve(false), 5000);
        probe.src = url;
      });
      if (!ok) {
        problems.push(`Nenačtená CSS maska (logo/grafika): ${url}`);
      }
    }

    return problems;
  });
}

function auditCzechTextEncodingInDom(): { issues: string[]; czechCharCount: number } {
  const issues: string[] = [];
  let czechCharCount = 0;

  const CZECH_RE = /[ěščřžýáíéúůťďňóĚŠČŘŽÝÁÍÉÚŮŤĎŇÓ]/g;
  // Typické sekvence rozbitého UTF-8 interpretovaného jako Windows-1250 / ISO-8859-1
  const MOJIBAKE_RE = /(?:Ä›|Å™|Å¡|Ä\x8d|Å¾|Å¯|Ã¡|Ã©|Ã­|Ã³|Ãº|Ã½|Ã\x81|Ã\x89|Ã\x8d|Ä\x8c|Å\x98|Å\xA0|Å½|â€ž|â€œ|â€“|â€”)/;
  // Neescapované HTML entity vypsané doslova do stránky
  const RAW_ENTITY_RE = /&(?:nbsp|amp|quot|apos|lt|gt|copy|ndash|mdash|#\d+|#x[0-9a-f]+);/i;
  // Rozložené kombinující diakritické znaménko (NFD místo NFC)
  const NFD_COMBINING_RE = /[\u0300-\u036f]/;

  const inspectString = (value: string, where: string) => {
    const trimmed = value.replace(/\s+/g, ' ').trim();
    if (!trimmed) return;

    const matches = trimmed.match(CZECH_RE);
    if (matches) czechCharCount += matches.length;

    if (trimmed.includes('\uFFFD')) {
      issues.push(`Znak náhrady ( / U+FFFD) v ${where}: „${trimmed.slice(0, 80)}“`);
    }
    if (MOJIBAKE_RE.test(trimmed)) {
      issues.push(`Rozbité UTF-8 kódování (mojibake) v ${where}: „${trimmed.slice(0, 80)}“`);
    }
    if (RAW_ENTITY_RE.test(trimmed)) {
      issues.push(`Neescapovaná HTML entita v ${where}: „${trimmed.slice(0, 80)}“`);
    }
    if (NFD_COMBINING_RE.test(trimmed)) {
      issues.push(`Rozložená NFD diakritika (oddělený háček/čárka) v ${where}: „${trimmed.slice(0, 80)}“`);
    }
  };

  inspectString(document.title || '', 'document.title');

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent) continue;
    const tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;
    const label = `${tag.toLowerCase()}${parent.id ? '#' + parent.id : ''}`;
    inspectString(node.nodeValue || '', label);
  }

  for (const el of Array.from(document.querySelectorAll('[placeholder], [alt], [aria-label], [title]'))) {
    const tag = el.tagName.toLowerCase();
    for (const attr of ['placeholder', 'alt', 'aria-label', 'title']) {
      const val = el.getAttribute(attr);
      if (val) inspectString(val, `${tag}[${attr}]`);
    }
  }

  return { issues: issues.slice(0, 25), czechCharCount };
}

/**
 * Měří přesnou kresbu glyfů (actualBoundingBoxAscent / Descent) v pixelech na obrazovce
 * a odhalí přetékání diakritiky (Á, Č, Ř, Ů, Š, Ě…) přes rámeček/pozadí prvku (např. štítek NÁKUPU)
 * i svislé kolize diakritiky mezi řádky nadpisů na desktopu.
 */
function auditDesktopGlyphInkOverflow(): string[] {
  const issues: string[] = [];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return issues;

  const metricCache = new Map<string, { fAsc: number; fDesc: number; aAsc: number; aDesc: number }>();
  const getGlyphMetrics = (fontSpec: string, ch: string) => {
    const key = `${fontSpec}|${ch}`;
    let m = metricCache.get(key);
    if (!m) {
      ctx.font = fontSpec;
      const tm = ctx.measureText(ch);
      m = {
        fAsc: tm.fontBoundingBoxAscent ?? 0,
        fDesc: tm.fontBoundingBoxDescent ?? 0,
        aAsc: tm.actualBoundingBoxAscent ?? 0,
        aDesc: tm.actualBoundingBoxDescent ?? 0,
      };
      metricCache.set(key, m);
    }
    return m;
  };

  const parseBoxBounds = (boxEl: Element) => {
    const bcs = getComputedStyle(boxEl);
    const bt = parseFloat(bcs.borderTopWidth) || 0;
    const bb = parseFloat(bcs.borderBottomWidth) || 0;
    const hasTopBorder = bt >= 1 && bcs.borderTopStyle !== 'none';
    const hasBottomBorder = bb >= 1 && bcs.borderBottomStyle !== 'none';
    const bg = bcs.backgroundColor || '';
    let hasBg = false;
    if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
      const nums = bg.match(/[\d.]+/g);
      const alpha = nums && nums.length >= 4 ? parseFloat(nums[3]) : 1;
      if (alpha > 0.08 && !/^(BODY|MAIN|SECTION|HEADER|FOOTER|HTML)$/.test(boxEl.tagName)) {
        hasBg = true;
      }
    }
    const clipsY = bcs.overflowY === 'hidden' || bcs.overflowY === 'clip';
    const checkTop = hasTopBorder || hasBg || clipsY;
    const checkBottom = hasBottomBorder || hasBg || clipsY;
    if (!checkTop && !checkBottom) return null;
    const r = boxEl.getBoundingClientRect();
    return { el: boxEl, checkTop, checkBottom, innerTop: r.top + bt, innerBottom: r.bottom - bb };
  };

  const range = document.createRange();
  const reportedBoxes = new Set<Element>();

  for (const el of Array.from(document.querySelectorAll('body *'))) {
    if (issues.length >= 20) break;
    if (el.closest('[data-allow-text-clip], .sr-only')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
    if (cs.clip === 'rect(0px, 0px, 0px, 0px)') continue;
    const elRect = el.getBoundingClientRect();
    if (elRect.width < 4 || elRect.height < 4) continue;

    const ownBox = parseBoxBounds(el);
    const parentBox =
      !ownBox && cs.position === 'static' && el.parentElement
        ? parseBoxBounds(el.parentElement)
        : null;
    const activeBox = ownBox || parentBox;
    if (!activeBox || reportedBoxes.has(activeBox.el)) continue;

    const fontSpec = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;

    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const raw = node.nodeValue || '';
      if (!raw.trim()) continue;

      for (let idx = 0; idx < raw.length; idx++) {
        const origChar = raw[idx];
        if (/\s/.test(origChar)) continue;
        const renderedChar =
          cs.textTransform === 'uppercase'
            ? origChar.toLocaleUpperCase('cs-CZ')
            : cs.textTransform === 'lowercase'
              ? origChar.toLocaleLowerCase('cs-CZ')
              : origChar;

        if (!/[ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýžgjpqyQ()]/.test(renderedChar) && !ownBox) continue;

        range.setStart(node, idx);
        range.setEnd(node, idx + 1);
        const cr = range.getBoundingClientRect();
        if (cr.width < 1 || cr.height < 1) continue;

        const gm = getGlyphMetrics(fontSpec, renderedChar);
        const totalFontH = gm.fAsc + gm.fDesc;
        if (totalFontH <= 0 || gm.aAsc <= 0) continue;

        const scale = cr.height / totalFontH;
        const baselineY = cr.top + gm.fAsc * scale;
        const inkTopY = baselineY - gm.aAsc * scale;
        const inkBottomY = baselineY + gm.aDesc * scale;

        if (activeBox.checkTop && inkTopY < activeBox.innerTop + 0.5) {
          reportedBoxes.add(activeBox.el);
          issues.push(
            `Přetékající znak „${renderedChar}“ přes horní okraj prvku <${activeBox.el.tagName.toLowerCase()}> u textu „${raw.trim().slice(0, 40)}“ o ${(activeBox.innerTop - inkTopY).toFixed(1)}px`
          );
          break;
        }
        if (activeBox.checkBottom && inkBottomY > activeBox.innerBottom - 0.5) {
          reportedBoxes.add(activeBox.el);
          issues.push(
            `Přetékající znak „${renderedChar}“ přes spodní okraj prvku <${activeBox.el.tagName.toLowerCase()}> u textu „${raw.trim().slice(0, 40)}“ o ${(inkBottomY - activeBox.innerBottom).toFixed(1)}px`
          );
          break;
        }
      }
    }
  }
  return issues;
}

test.describe('Strukturální a vizuální kvalita — Fotky & Česká diakritika', () => {
  test('Fotky, produktové lahvičky, komunitní galerie a CSS maska loga se načtou bez chyb a deformace', async ({ page }) => {
    const networkImageErrors: string[] = [];

    page.on('response', (res) => {
      const url = res.url();
      const reqType = res.request().resourceType();
      const isLocalAsset = url.includes('/boostup/') || /\.(webp|png|jpe?g|avif)(\?|$)/i.test(url);
      if (reqType !== 'image' && !isLocalAsset) return;
      // Ignorujeme měřicí pixely třetích stran
      if (/google-analytics|facebook|doubleclick|clarity|sentry/i.test(url)) return;

      if (res.status() >= 400) {
        networkImageErrors.push(`HTTP ${res.status()} u obrázku: ${url}`);
        return;
      }
      const ct = (res.headers()['content-type'] || '').toLowerCase();
      if (isLocalAsset && ct.includes('text/html')) {
        networkImageErrors.push(`Místo obrázku server vrátil text/html (chybějící soubor): ${url}`);
      }
    });

    page.on('requestfailed', (req) => {
      if (req.resourceType() !== 'image') return;
      const err = req.failure()?.errorText || '';
      if (err.includes('ERR_ABORTED') || err.includes('NS_BINDING_ABORTED')) return;
      if (/google-analytics|facebook|doubleclick|clarity|sentry/i.test(req.url())) return;
      networkImageErrors.push(`Selhal síťový požadavek na obrázek ${req.url()}: ${err}`);
    });

    // 1. Hlavní stránka — všechny sekce, všechny 4 příchutě a všech 13 fotek v galerii
    await page.goto('/', { waitUntil: 'load', timeout: 60000 });
    await scrollFullPage(page);

    // Projít všechny 4 příchutě v konfigurátoru
    for (const flavorName of ['Ginger Twist', 'Apple Spice', 'Currant Pop', 'Berry Riot']) {
      const tab = page.getByRole('tab', { name: flavorName });
      await tab.scrollIntoViewIfNeeded();
      await tab.click();
      const bottleImg = page.locator(`img[alt="BoostUp Pure Shot ${flavorName}"]`);
      await expect(bottleImg).toBeVisible({ timeout: 10000 });
      const dims = await bottleImg.evaluate((img: HTMLImageElement) => ({
        complete: img.complete,
        w: img.naturalWidth,
        h: img.naturalHeight,
      }));
      expect(dims.complete && dims.w > 50 && dims.h > 50, `Lahvička ${flavorName} se nenačetla`).toBe(true);
    }

    // Projít všech 13 fotek v komunitní galerii
    const nextPhotoBtn = page.locator('button[aria-label="Další fotka"]');
    await nextPhotoBtn.scrollIntoViewIfNeeded();
    for (let step = 0; step < 12; step++) {
      await nextPhotoBtn.click();
      await page.waitForTimeout(80);
    }
    const galleryBroken = await page.evaluate(async () => {
      const figures = Array.from(document.querySelectorAll('figure[data-idx] img')) as HTMLImageElement[];
      const bad: string[] = [];
      for (const img of figures) {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
            setTimeout(resolve, 4000);
          });
        }
        if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
          bad.push(img.getAttribute('src') || '(neznámá fotka v galerii)');
        }
      }
      return { total: figures.length, bad };
    });
    expect(galleryBroken.total, 'Komunitní galerie má obsahovat 13 fotek').toBe(13);
    expect(galleryBroken.bad, `Nenačtené fotky v galerii: ${galleryBroken.bad.join(', ')}`).toEqual([]);

    const homeImageIssues = await auditVisibleImagesAndMasks(page);
    expect(homeImageIssues, `Problémy s fotkami na /: \n${homeImageIssues.join('\n')}`).toEqual([]);

    // 2. Přidání do košíku -> kontrola obrázků v CartDrawer a na /checkout
    await page.getByTestId('add-to-cart-hero-btn').click();
    const checkoutLink = page.getByTestId('cart-drawer-checkout-btn');
    await expect(checkoutLink).toBeVisible({ timeout: 10000 });
    const drawerImageIssues = await auditVisibleImagesAndMasks(page);
    expect(drawerImageIssues, `Problémy s obrázky v košíku: ${drawerImageIssues.join(', ')}`).toEqual([]);

    await checkoutLink.click();
    await expect(page).toHaveURL(/.*checkout/);
    await expect(page.locator('h1')).toBeVisible();
    const checkoutImageIssues = await auditVisibleImagesAndMasks(page);
    expect(checkoutImageIssues, `Problémy s obrázky na /checkout: ${checkoutImageIssues.join(', ')}`).toEqual([]);

    // 3. Potvrzení objednávky (/payment/success s QR kódem) a /payment/error
    await page.goto('/payment/success?orderNumber=BUP123456&amount=849&status=pending', { waitUntil: 'load' });
    await expect(page.locator('h1')).toBeVisible();
    const qrBox = await page.locator('[data-sentry-block] svg').boundingBox();
    expect(qrBox?.width ?? 0, 'QR kód pro platbu převodem musí být vykreslený').toBeGreaterThanOrEqual(120);
    expect(await auditVisibleImagesAndMasks(page)).toEqual([]);

    await page.goto('/payment/error', { waitUntil: 'load' });
    await expect(page.locator('h1')).toBeVisible();
    expect(await auditVisibleImagesAndMasks(page)).toEqual([]);

    // 4. Právní stránka (loga v hlavičce a patičce)
    await page.goto('/obchodni-podminky', { waitUntil: 'load' });
    await scrollFullPage(page);
    expect(await auditVisibleImagesAndMasks(page)).toEqual([]);

    expect(networkImageErrors, `Síťové chyby obrázků:\n${networkImageErrors.join('\n')}`).toEqual([]);
  });

  test('Česká diakritika — všech 30 českých znaků ve webfontech (Sora, Poppins) a čisté UTF-8 kódování', async ({ page }) => {
    // Předvyplníme košík, aby se vykreslily i položky na /checkout
    await page.goto('/', { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(() => {
      localStorage.setItem(
        'boostup_cart',
        JSON.stringify([
          {
            id: 'ginger-12',
            name: 'BoostUp 12x Pack (Ginger Twist)',
            price: 849,
            quantity: 1,
            flavor: 'ginger',
            pack: 12,
            flavorMode: 'single',
            image: '/boostup/bottle-ginger-v2.webp',
          },
        ])
      );
    });

    // 1. Ověření všech 30 českých znaků (malá + VELKÁ) přímo v načtených webfontech Sora a Poppins
    const verifyFontGlyphs = async (targetPath: string, families: { name: string; weights: number[] }[]) => {
      await page.goto(targetPath, { waitUntil: 'networkidle', timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);

      const missingGlyphs = await page.evaluate(
        ({ chars, famSpecs }) => {
          const problems: string[] = [];
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) return problems;

          const measure = (fontCss: string, text: string) => {
            ctx.font = fontCss;
            return ctx.measureText(text).width;
          };

          const loadedFamilies = new Set<string>();
          document.fonts.forEach((f) => {
            if (f.status === 'loaded') {
              loadedFamilies.add(f.family.replace(/['"]/g, '').trim().toLowerCase());
            }
          });

          for (const spec of famSpecs) {
            const norm = spec.name.toLowerCase();
            // Donucení stažení všech subsetů (latin i latin-ext) vykreslením vzorku před měřením
            const probeEl = document.createElement('div');
            probeEl.style.cssText = `position:fixed;left:-9999px;top:0;font-family:"${spec.name}",monospace;`;
            probeEl.textContent = spec.weights.map(() => chars.join('')).join(' ');
            document.body.appendChild(probeEl);

            for (const weight of spec.weights) {
              probeEl.style.fontWeight = String(weight);
              void probeEl.offsetWidth;
            }
            document.body.removeChild(probeEl);

            if (!loadedFamilies.has(norm)) {
              // Zkontrolujeme ještě přes document.fonts.check
              const anyLoaded = Array.from(document.fonts).some(
                (f) => f.family.replace(/['"]/g, '').trim().toLowerCase() === norm
              );
              if (!anyLoaded) {
                problems.push(`Webfont "${spec.name}" není vůbec zaregistrovaný na ${location.pathname}`);
                continue;
              }
            }

            for (const weight of spec.weights) {
              for (const ch of chars) {
                const wMono = measure(`${weight} 40px "${spec.name}", monospace`, ch);
                const fallMono = measure(`${weight} 40px monospace`, ch);
                const wSerif = measure(`${weight} 40px "${spec.name}", serif`, ch);
                const fallSerif = measure(`${weight} 40px serif`, ch);

                if (Math.abs(wMono - fallMono) < 0.01 && Math.abs(wSerif - fallSerif) < 0.01) {
                  problems.push(
                    `Písmo "${spec.name}" (váha ${weight}) postrádá český znak „${ch}“ (U+${ch.codePointAt(0)!.toString(16).toUpperCase()})`
                  );
                }
              }
            }
          }
          return problems;
        },
        { chars: CZECH_DIACRITICS_ALL, famSpecs: families }
      );

      // Ujistíme se, že se po vložení všech českých znaků stáhly i latin-ext subsety Google Fonts
      if (missingGlyphs.length > 0) {
        await page.evaluate(
          ({ chars, famSpecs }) => {
            const holder = document.createElement('div');
            holder.id = '__font_warmup__';
            holder.style.cssText = 'position:fixed;left:0;top:0;opacity:0.01;pointer-events:none;z-index:-1;';
            for (const spec of famSpecs) {
              for (const weight of spec.weights) {
                const span = document.createElement('span');
                span.style.fontFamily = `"${spec.name}"`;
                span.style.fontWeight = String(weight);
                span.textContent = chars.join('');
                holder.appendChild(span);
              }
            }
            document.body.appendChild(holder);
            return document.fonts.ready;
          },
          { chars: CZECH_DIACRITICS_ALL, famSpecs: families }
        );
        await page.waitForTimeout(400);

        const retryMissing = await page.evaluate(
          ({ chars, famSpecs }) => {
            const problems: string[] = [];
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d')!;
            const measure = (fontCss: string, text: string) => {
              ctx.font = fontCss;
              return ctx.measureText(text).width;
            };
            for (const spec of famSpecs) {
              for (const weight of spec.weights) {
                for (const ch of chars) {
                  const wMono = measure(`${weight} 40px "${spec.name}", monospace`, ch);
                  const fallMono = measure(`${weight} 40px monospace`, ch);
                  const wSerif = measure(`${weight} 40px "${spec.name}", serif`, ch);
                  const fallSerif = measure(`${weight} 40px serif`, ch);
                  if (Math.abs(wMono - fallMono) < 0.01 && Math.abs(wSerif - fallSerif) < 0.01) {
                    problems.push(
                      `Písmo "${spec.name}" (váha ${weight}) postrádá český znak „${ch}“ (U+${ch.codePointAt(0)!.toString(16).toUpperCase()})`
                    );
                  }
                }
              }
            }
            document.getElementById('__font_warmup__')?.remove();
            return problems;
          },
          { chars: CZECH_DIACRITICS_ALL, famSpecs: families }
        );

        expect(retryMissing, `Chybějící české znaky ve webfontech na ${targetPath}:\n${retryMissing.join('\n')}`).toEqual([]);
      }
    };

    await verifyFontGlyphs('/', [
      { name: 'Sora', weights: [400, 600, 700, 800] },
      { name: 'Poppins', weights: [400, 700, 800] },
    ]);
    await verifyFontGlyphs('/obchodni-podminky', [{ name: 'Sora', weights: [400, 600, 700, 800] }]);

    // 2. Kontrola interaktivních stavů na hlavní stránce (Etiketa složení, Vrstvy modal, FAQ akordeon)
    await page.goto('/', { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: /Složení a nutriční hodnoty/i }).click();
    await expect(page.locator('[role="dialog"]').first()).toBeVisible();
    for (const tabName of ['Ginger Twist', 'Apple Spice', 'Currant Pop', 'Berry Riot']) {
      await page.locator('[role="dialog"]').getByRole('tab', { name: tabName }).click();
      const res = await page.evaluate(auditCzechTextEncodingInDom);
      expect(res.issues, `Chyba diakritiky v etiketě ${tabName}`).toEqual([]);
    }
    await page.keyboard.press('Escape');

    // Otevřít detail první vrstvy a první FAQ otázku
    const layerBtn = page.locator('button[aria-label^="Více o vrstvě"]').first();
    await layerBtn.scrollIntoViewIfNeeded();
    await layerBtn.click();
    await expect(page.locator('[role="dialog"]').first()).toBeVisible();
    expect((await page.evaluate(auditCzechTextEncodingInDom)).issues).toEqual([]);
    await page.keyboard.press('Escape');

    const firstFaq = page.locator('#faq button[data-radix-collection-item]').first();
    await firstFaq.scrollIntoViewIfNeeded();
    await firstFaq.click();
    expect((await page.evaluate(auditCzechTextEncodingInDom)).issues).toEqual([]);

    // 3. Kontrola všech veřejných stránek (kódování + přesah diakritiky přes rámečky/štítky na desktopu)
    for (const path of PUBLIC_PAGES_FOR_DIACRITICS) {
      await page.goto(path, { waitUntil: 'load', timeout: 45000 });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 20000 });
      await page.evaluate(() => document.fonts.ready);
      const result = await page.evaluate(auditCzechTextEncodingInDom);
      expect(result.issues, `Chyby kódování / diakritiky na ${path}:\n${result.issues.join('\n')}`).toEqual([]);
      expect(result.czechCharCount, `Stránka ${path} neobsahuje žádnou českou diakritiku`).toBeGreaterThan(5);

      const inkIssues = await page.evaluate(auditDesktopGlyphInkOverflow);
      expect(inkIssues, `Přetékající diakritika přes rámeček/pozadí na ${path}:\n${inkIssues.join('\n')}`).toEqual([]);
    }
  });
});
