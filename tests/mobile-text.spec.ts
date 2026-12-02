import { test, expect } from './fixtures';

/**
 * Mobilní vykreslení textů
 *
 * Projde veřejné stránky na mobilních šířkách a nahlásí:
 *
 * Rozměry (texty se nevejdou):
 *  - pretece-stranka / mimo-viewport — text utíká vodorovně mimo displej,
 *  - oriznuty-text-x — vodorovně oříznutý text bez výpustky „…“,
 *  - oriznuty-text-y — svisle oříznutý text (např. nadpis v boxu s pevnou výškou).
 *
 * Písmo (texty vypadají špatně — typicky česká diakritika):
 *  - pismo-bez-ceskych-znaku — webfont nemá glyf pro český znak, prohlížeč ho
 *    vykreslí náhradním (systémovým) písmem → znak vypadá jinak než okolní text,
 *  - tucny-rez-bez-ceskych-znaku — pro tučný text existuje jen netučný řez
 *    s českými znaky; prohlížeč tučnost jen napodobí nebo spadne na náhradní
 *    písmo → „ě“ v nadpisu vypadá netučně / jinak,
 *  - pismo-nenacteno — webfont použitý na stránce se vůbec nenačetl.
 *
 * Záměrné ořezy test neřeší: `text-overflow: ellipsis` a `line-clamp` se přeskakují,
 * stejně jako obsah uvnitř vodorovných karuselů (předek s overflow-x: auto/scroll).
 * Když je ořez záměrný a bez výpustky, označ prvek atributem `data-allow-text-clip`
 * a test ho (i s potomky) vynechá.
 */

const PATHS = [
    '/',
    '/login',
    '/register',
    '/checkout',
    '/payment/success?orderNumber=BUP123456&amount=849&status=pending',
    '/payment/error?message=Testovac%C3%AD%20chyba%20platby',
    '/obchodni-podminky',
    '/doprava-a-platba',
    '/reklamace',
];

// 360 = běžný Android, 390 = iPhone 12–15; menší šířky už reálně skoro nikdo nemá
const WIDTHS = [360, 390];

type TextIssue = { type: string; selector: string; text: string; detail: string };

/** Běží v prohlížeči: najde texty, které se nevejdou, jsou oříznuté, nebo se kreslí špatným písmem. */
const auditTextRendering = (): TextIssue[] => {
    const issues: TextIssue[] = [];
    const vw = document.documentElement.clientWidth;
    const flagged = new Set<Element>();
    const DIACRITICS = /[ěščřžýáíéúůťďňóĚŠČŘŽÝÁÍÉÚŮŤĎŇÓ]/;

    const shortSelector = (el: Element): string => {
        const own = (e: Element) => {
            let s = e.tagName.toLowerCase();
            if (e.id) s += `#${e.id}`;
            const cls = (typeof e.className === 'string' ? e.className : '')
                .split(/\s+/).filter(Boolean).slice(0, 2).join('.');
            if (cls) s += `.${cls}`;
            const testId = e.getAttribute('data-testid');
            if (testId) s += `[data-testid=${testId}]`;
            return s;
        };
        return el.parentElement ? `${own(el.parentElement)} > ${own(el)}` : own(el);
    };

    const inHorizontalScroller = (el: Element): boolean => {
        for (let p = el.parentElement; p; p = p.parentElement) {
            const o = getComputedStyle(p).overflowX;
            if (o === 'auto' || o === 'scroll') return true;
        }
        return false;
    };

    // --- audit písma: načtené @font-face řezy podle rodiny ---

    const normFamily = (s: string) => s.replace(/['"]/g, '').trim().toLowerCase();
    const facesByFamily = new Map<string, FontFace[]>();
    document.fonts.forEach((f) => {
        const key = normFamily(f.family);
        if (!facesByFamily.has(key)) facesByFamily.set(key, []);
        facesByFamily.get(key)!.push(f);
    });

    /** Deklarovaný unicode-range řezu pokrývá daný znak? (Google Fonts deklaruje přesně po subsetech) */
    const rangeCovers = (face: FontFace, code: number): boolean =>
        face.unicodeRange.split(/\s*,\s*/).some((r) => {
            const m = r.trim().match(/^U\+([0-9A-Fa-f?]+)(?:-([0-9A-Fa-f]+))?$/i);
            if (!m) return false;
            if (m[1].includes('?')) {
                const lo = parseInt(m[1].replace(/\?/g, '0'), 16);
                const hi = parseInt(m[1].replace(/\?/g, 'F'), 16);
                return code >= lo && code <= hi;
            }
            const lo = parseInt(m[1], 16);
            const hi = m[2] ? parseInt(m[2], 16) : lo;
            return code >= lo && code <= hi;
        });

    /**
     * Ověření přes canvas: vykreslí se znak daným písmem v dané váze, nebo spadne
     * na náhradní font? Canvas používá stejný výběr řezů jako stránka, takže měří
     * skutečný stav — i případ, kdy tučný řez znak nemá a netučný ano.
     */
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const glyphRenders = (familyCss: string, weight: number, ch: string): boolean => {
        if (!ctx) return true; // bez canvasu nic netvrdíme
        const w = (font: string) => { ctx.font = font; return ctx.measureText(ch).width; };
        const inFam1 = w(`${weight} 32px ${familyCss}, monospace`);
        const fall1 = w(`${weight} 32px monospace`);
        const inFam2 = w(`${weight} 32px ${familyCss}, serif`);
        const fall2 = w(`${weight} 32px serif`);
        // Znak měřený stejně jako v obou náhradních písmech = rodina ho v této váze nemá.
        return !(Math.abs(inFam1 - fall1) < 0.01 && Math.abs(inFam2 - fall2) < 0.01);
    };

    const fontIssueKeys = new Set<string>(); // ať stejný problém nehlásíme pro každý odstavec zvlášť

    // --- celostránkové přetečení ---

    if (document.documentElement.scrollWidth > vw + 1) {
        issues.push({
            type: 'pretece-stranka',
            selector: 'html',
            text: '',
            detail: `scrollWidth ${document.documentElement.scrollWidth}px > viewport ${vw}px`,
        });
    }

    for (const el of Array.from(document.querySelectorAll('body *'))) {
        if (issues.length >= 20) break; // víc než dost na jeden report
        // Vizuálně skryté přístupnostní popisky jsou záměrně oříznuté na 1 px.
        if (el.closest('[data-allow-text-clip], .sr-only')) continue;

        // zajímají nás jen prvky s vlastním textem (ne pouhé obaly)
        const ownText = Array.from(el.childNodes)
            .filter((n) => n.nodeType === Node.TEXT_NODE)
            .map((n) => n.textContent ?? '')
            .join(' ')
            .trim();
        if (ownText.length < 2) continue;

        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;

        const rect = el.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) continue;

        const text = ownText.replace(/\s+/g, ' ').slice(0, 60);
        const lineClamp = (cs as CSSStyleDeclaration & { webkitLineClamp?: string }).webkitLineClamp;
        const hasEllipsis = cs.textOverflow === 'ellipsis' || (lineClamp !== undefined && lineClamp !== 'none');

        // --- 1) rozměry ---

        // text částečně vyčnívá z displeje (celé off-canvas prvky, např. zavřené menu, neřešíme)
        const partlyOffRight = rect.right > vw + 1 && rect.left < vw;
        const partlyOffLeft = rect.left < -1 && rect.right > 0;
        if ((partlyOffRight || partlyOffLeft) && !inHorizontalScroller(el)) {
            if (!(el.parentElement && flagged.has(el.parentElement))) {
                flagged.add(el);
                issues.push({
                    type: 'mimo-viewport',
                    selector: shortSelector(el),
                    text,
                    detail: `left ${Math.round(rect.left)}px, right ${Math.round(rect.right)}px, viewport ${vw}px`,
                });
            }
        } else {
            const clipsX = cs.overflowX === 'hidden' || cs.overflowX === 'clip';
            const clipsY = cs.overflowY === 'hidden' || cs.overflowY === 'clip';
            if (clipsX && !hasEllipsis && el.scrollWidth > el.clientWidth + 2) {
                issues.push({
                    type: 'oriznuty-text-x',
                    selector: shortSelector(el),
                    text,
                    detail: `obsah ${el.scrollWidth}px se nevejde do ${el.clientWidth}px`,
                });
            } else if (clipsY && !hasEllipsis && el.scrollHeight > el.clientHeight + 4) {
                issues.push({
                    type: 'oriznuty-text-y',
                    selector: shortSelector(el),
                    text,
                    detail: `obsah ${el.scrollHeight}px se nevejde do ${el.clientHeight}px`,
                });
            }
        }

        // --- 2) písmo a česká diakritika (všechny unikátní české znaky v prvku vč. text-transform: uppercase) ---

        const rawMatches = ownText.match(/[ěščřžýáíéúůťďňóĚŠČŘŽÝÁÍÉÚŮŤĎŇÓ]/g);
        if (!rawMatches) continue;

        const famRaw = (cs.fontFamily.split(',')[0] ?? '').replace(/['"]/g, '').trim();
        const family = normFamily(famRaw);
        const SYSTEM_FAMILIES = new Set([
            'system-ui',
            'ui-sans-serif',
            'sans-serif',
            'serif',
            'ui-serif',
            'monospace',
            'ui-monospace',
            '-apple-system',
            'blinkmacsystemfont',
        ]);
        if (!family || SYSTEM_FAMILIES.has(family)) continue;

        const faces = facesByFamily.get(family);
        if (!faces || faces.length === 0) {
            const missingKey = `${family}|missing-font-face`;
            if (!fontIssueKeys.has(missingKey)) {
                fontIssueKeys.add(missingKey);
                issues.push({
                    type: 'pismo-nedeklarovano',
                    selector: shortSelector(el),
                    text,
                    detail: `prvek vyžaduje webfont "${famRaw}", ale v document.fonts pro něj neexistuje žádné @font-face — mobilní prohlížeč vykreslil náhradní písmo`,
                });
            }
            continue;
        }

        const wantedWeight = parseInt(cs.fontWeight, 10) || 400;
        const loaded = faces.filter((f) => f.status === 'loaded');
        if (loaded.length === 0) {
            const unloadKey = `${family}|unloaded`;
            if (!fontIssueKeys.has(unloadKey)) {
                fontIssueKeys.add(unloadKey);
                issues.push({
                    type: 'pismo-nenacteno',
                    selector: shortSelector(el),
                    text,
                    detail: `písmo "${family}" má ${faces.length} řezů, ale žádný se nenačetl (status: ${faces.map((f) => f.status).join(', ')})`,
                });
            }
            continue;
        }

        const uniqueChars = Array.from(
            new Set(
                rawMatches.map((c) =>
                    cs.textTransform === 'uppercase'
                        ? c.toLocaleUpperCase('cs-CZ')
                        : cs.textTransform === 'lowercase'
                          ? c.toLocaleLowerCase('cs-CZ')
                          : c
                )
            )
        );

        const quoted = `"${famRaw}"`;
        for (const ch of uniqueChars) {
            const code = ch.codePointAt(0)!;
            const issueKey = `${family}|${wantedWeight}|${ch}`;
            if (fontIssueKeys.has(issueKey)) continue;

            if (!glyphRenders(quoted, wantedWeight, ch)) {
                fontIssueKeys.add(issueKey);
                const coveredBy = loaded
                    .filter((f) => rangeCovers(f, code))
                    .map((f) => f.weight)
                    .join(', ');
                if (wantedWeight >= 600 && glyphRenders(quoted, 400, ch)) {
                    issues.push({
                        type: 'tucny-rez-bez-ceskych-znaku',
                        selector: shortSelector(el),
                        text,
                        detail: `znak „${ch}“ (U+${code.toString(16).toUpperCase()}) má písmo "${family}" jen v netučném řezu — ve váze ${wantedWeight} se kreslí náhradním písmem`,
                    });
                } else {
                    issues.push({
                        type: 'pismo-bez-ceskych-znaku',
                        selector: shortSelector(el),
                        text,
                        detail: `písmo "${family}" ve váze ${wantedWeight} znak „${ch}“ (U+${code.toString(16).toUpperCase()}) neobsahuje — kreslí se náhradním písmem (řezy deklarující znak: ${coveredBy || 'žádný'})`,
                    });
                }
            }
        }
    }

    // --- 3) přesah skutečné kresby znaků (háčky, čárky, kroužky) přes rámeček/pozadí prvku a kolize řádků ---
    if (ctx && issues.length < 20) {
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
            return {
                el: boxEl,
                checkTop,
                checkBottom,
                innerTop: r.top + bt,
                innerBottom: r.bottom - bb,
            };
        };

        const range = document.createRange();
        type GlyphBox = { ch: string; left: number; right: number; baselineY: number; inkTopY: number; inkBottomY: number; selector: string; word: string };
        const blockGlyphs = new Map<Element, GlyphBox[]>();
        const reportedBoxes = new Set<Element>();

        for (const el of Array.from(document.querySelectorAll('body *'))) {
            if (issues.length >= 20) break;
            if (el.closest('[data-allow-text-clip], .sr-only')) continue;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
            if (cs.clip === 'rect(0px, 0px, 0px, 0px)') continue;
            const elRect = el.getBoundingClientRect();
            if (elRect.width < 4 || elRect.height < 4) continue;

            // Najdeme těsný vizuální obal (samotný prvek, případně bezprostřední rodič u tlačítka/štítku)
            const ownBox = parseBoxBounds(el);
            const parentBox =
                !ownBox && cs.position === 'static' && el.parentElement
                    ? parseBoxBounds(el.parentElement)
                    : null;
            const activeBox = ownBox || parentBox;

            const fontSpec = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            const lineBlock = el.closest('h1, h2, h3, h4, p, button, a, label, li') || el;

            for (const node of Array.from(el.childNodes)) {
                if (node.nodeType !== Node.TEXT_NODE) continue;
                const raw = node.nodeValue || '';
                if (!raw.trim()) continue;

                for (let idx = 0; idx < raw.length; idx++) {
                    const origChar = raw[idx];
                    if (/\s/.test(origChar)) continue;
                    // Pro výkon měříme znaky s diakritikou, velká písmena v rámečku a znaky se spodním přesahem
                    const renderedChar =
                        cs.textTransform === 'uppercase'
                            ? origChar.toLocaleUpperCase('cs-CZ')
                            : cs.textTransform === 'lowercase'
                              ? origChar.toLocaleLowerCase('cs-CZ')
                              : origChar;

                    const isTallOrDescender = /[ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýžgjpqyQ()]/.test(renderedChar);
                    if (!isTallOrDescender && !ownBox) continue;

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

                    if (activeBox && !reportedBoxes.has(activeBox.el)) {
                        if (activeBox.checkTop && inkTopY < activeBox.innerTop + 0.5) {
                            reportedBoxes.add(activeBox.el);
                            issues.push({
                                type: 'pretekajici-diakritika-nahoru',
                                selector: shortSelector(activeBox.el),
                                text: raw.trim().slice(0, 40),
                                detail: `znak „${renderedChar}“ přetéká přes horní okraj/rámeček o ${(activeBox.innerTop - inkTopY).toFixed(1)}px (inkTop=${inkTopY.toFixed(1)}, boxInnerTop=${activeBox.innerTop.toFixed(1)})`,
                            });
                        } else if (activeBox.checkBottom && inkBottomY > activeBox.innerBottom - 0.5) {
                            reportedBoxes.add(activeBox.el);
                            issues.push({
                                type: 'pretekajici-pismo-dolu',
                                selector: shortSelector(activeBox.el),
                                text: raw.trim().slice(0, 40),
                                detail: `znak „${renderedChar}“ přetéká přes spodní okraj/rámeček o ${(inkBottomY - activeBox.innerBottom).toFixed(1)}px`,
                            });
                        }
                    }

                    if (isTallOrDescender && cs.position !== 'absolute' && cs.position !== 'fixed') {
                        if (!blockGlyphs.has(lineBlock)) blockGlyphs.set(lineBlock, []);
                        blockGlyphs.get(lineBlock)!.push({
                            ch: renderedChar,
                            left: cr.left,
                            right: cr.right,
                            baselineY,
                            inkTopY,
                            inkBottomY,
                            selector: shortSelector(el),
                            word: raw.trim().slice(0, 40),
                        });
                    }
                }
            }
        }

        // Kontrola svislé kolize mezi 1. a 2. řádkem téhož nadpisu/odstavce (např. háček na 2. řádku naráží do 1. řádku)
        for (const [blk, glyphs] of blockGlyphs.entries()) {
            if (issues.length >= 20 || glyphs.length < 2) continue;
            let collided = false;
            for (let i = 0; i < glyphs.length && !collided; i++) {
                for (let j = i + 1; j < glyphs.length && !collided; j++) {
                    const a = glyphs[i];
                    const b = glyphs[j];
                    if (Math.abs(a.baselineY - b.baselineY) < 8) continue; // stejný řádek
                    const upper = a.baselineY < b.baselineY ? a : b;
                    const lower = a.baselineY < b.baselineY ? b : a;
                    const overlapX = Math.min(upper.right, lower.right) - Math.max(upper.left, lower.left);
                    if (overlapX > 2 && lower.inkTopY < upper.inkBottomY - 0.5) {
                        collided = true;
                        issues.push({
                            type: 'kolize-radku-diakritika',
                            selector: shortSelector(blk),
                            text: `${upper.word} / ${lower.word}`,
                            detail: `znak „${lower.ch}“ na nižším řádku zasahuje o ${(upper.inkBottomY - lower.inkTopY).toFixed(1)}px do vyššího řádku („${upper.ch}“)`,
                        });
                    }
                }
            }
        }
    }

    return issues;
};

test.describe('Mobilní vykreslení textů', () => {
    for (const path of PATHS) {
        test(`Texty na ${path} se vejdou na displej a kreslí se správným písmem`, async ({ page }) => {
            const found: string[] = [];

            if (path.startsWith('/checkout')) {
                await page.goto('/');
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
            }

            for (const width of WIDTHS) {
                await page.setViewportSize({ width, height: 844 });
                await page.goto(path);
                await page.waitForLoadState('networkidle');

                // projet stránku po obrazovkách, ať se donačte lazy obsah a animace doběhnou
                await page.evaluate(async () => {
                    const step = window.innerHeight;
                    for (let y = 0; y <= document.body.scrollHeight; y += step) {
                        window.scrollTo(0, y);
                        await new Promise((r) => setTimeout(r, 100));
                    }
                    window.scrollTo(0, 0);
                });
                await page.evaluate(() => document.fonts.ready);

                const issues = await page.evaluate(auditTextRendering);
                for (const i of issues) {
                    found.push(`[${width}px] ${i.type}: ${i.selector} — „${i.text}“ (${i.detail})`);
                }
            }

            expect
                .soft(found, `Problémy s textem na ${path}:\n${found.join('\n')}`)
                .toEqual([]);
        });
    }

    test('Mobilní portály (hamburger menu, košík, etiketa složení) používají stejný font s českou diakritikou jako desktop', async ({ page }) => {
        // 1. Zjistíme primární rodinu písma na desktopu (1280px)
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/', { waitUntil: 'networkidle', timeout: 60000 });
        await page.evaluate(() => document.fonts.ready);
        const desktopHeadingFont = await page.evaluate(() =>
            (getComputedStyle(document.querySelector('h1')!).fontFamily.split(',')[0] ?? '')
                .replace(/['"]/g, '')
                .trim()
                .toLowerCase()
        );

        // 2. Přepneme na mobil (360×800) a ověříme shodu fontu + všechny mobilní portály
        await page.setViewportSize({ width: 360, height: 800 });
        await page.goto('/', { waitUntil: 'networkidle', timeout: 60000 });
        await page.evaluate(() => document.fonts.ready);

        const mobileHeadingFont = await page.evaluate(() =>
            (getComputedStyle(document.querySelector('h1')!).fontFamily.split(',')[0] ?? '')
                .replace(/['"]/g, '')
                .trim()
                .toLowerCase()
        );
        expect(mobileHeadingFont, 'Mobilní zobrazení nesmí přepnout na jiný primární font než desktop').toBe(desktopHeadingFont);

        // Zkontrolovat mobilní navigaci (přímo viditelné odkazy v liště, případně otevřené hamburger menu)
        const menuBtn = page.locator('button[aria-label="Otevřít menu"]');
        await expect(menuBtn).toBeVisible({ timeout: 20000 });
        await menuBtn.click();
        await expect(page.locator('[role="dialog"]')).toBeVisible();
        const menuLink = page.locator('[role="dialog"] ul a').first();
        await expect(menuLink).toBeVisible();
        const menuPortalFont = await menuLink.evaluate((element) =>
                (getComputedStyle(element).fontFamily.split(',')[0] ?? '')
                    .replace(/['"]/g, '')
                    .trim()
                    .toLowerCase()
        );
        expect(menuPortalFont, 'Mobilní menu v portálu musí dědit primární font Sora').toBe(desktopHeadingFont);
        expect(await page.evaluate(auditTextRendering), 'Chyby písma/diakritiky v otevřeném mobilním menu').toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.locator('[role="dialog"]')).toBeHidden();

        // Otevřít modál etikety složení na mobilu
        const labelBtn = page.getByRole('button', { name: /Složení a nutriční hodnoty/i });
        await labelBtn.scrollIntoViewIfNeeded();
        await labelBtn.click();
        await expect(page.locator('[role="dialog"]').first()).toBeVisible();
        expect(await page.evaluate(auditTextRendering), 'Chyby písma/diakritiky v mobilním modálu složení').toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.locator('[role="dialog"]')).toBeHidden();

        // Přidat položku do košíku a zkontrolovat otevřený mobilní CartDrawer
        const addBtn = page.getByTestId('add-to-cart-hero-btn');
        await addBtn.scrollIntoViewIfNeeded();
        await addBtn.click();
        const checkoutBtn = page.getByTestId('cart-drawer-checkout-btn');
        await expect(checkoutBtn).toBeVisible();
        // Počkat na dokončení vyjížděcí animace šuplíku košíku zprava do 360px viewportu
        await expect.poll(async () => {
            const box = await checkoutBtn.boundingBox();
            return box !== null && box.x >= 0 && box.x + box.width <= 360;
        }, { timeout: 5000 }).toBe(true);
        expect(await page.evaluate(auditTextRendering), 'Chyby písma/diakritiky v mobilním košíku').toEqual([]);
    });
});
