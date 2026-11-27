# BoostUp homepage redesign — implementation plan

Goal: a lighter, cream-based homepage in the new order (Hero → Configurator → Storytelling → Energy graph → Founder → Mendel → Social proof → FAQ + CTA). Existing animations, product data, pricing, cart and anchors stay intact.

## 1. Proposed component structure

```text
src/routes/index.tsx            (order only; still owns Nav, Footer, CartProvider)
src/components/boostup/
  Nav.tsx                       keep; link order follows new section order
  HeroLight.tsx                 NEW  lighter hero, reuses HeroStory intro timeline
  FlavorShop.tsx                MOVE directly under hero, logic untouched
  story/
    StorySection.tsx            NEW  wrapper: "Co to je / Co dělá / Co je uvnitř"
    Benefits.tsx                REUSE (restyled to cream), existing trigger logic
    Inside.tsx                  REUSE (restyled), existing scrub timeline
    BotanicalStage.tsx          LATER phase: bottle + leaves + annotations
  EnergyGraph.tsx               NEW  SVG graph, data only from old site
  FounderStory.tsx              NEW  split from Closing.Why (Vojta quote + photo)
  MendelSection.tsx             NEW  split from Closing.Why (Mendel line)
  SocialProof.tsx               REUSE Closing.Reviews + Instagram Reels embeds
  Closing.tsx                   keep Faq, FinalCta, Footer
  ui/Annotation.tsx             NEW  handwritten-style label (shared)
src/lib/hero.ts                 NEW  heroFlavorId setting -> swap bottle in one line
```

## 2. Reuse / move / modify

| Component | Action |
|---|---|
| FlavorShop | Move only. No changes to state, pricing, `add()`, transitions. Keeps `#prichute` and `#koupit`. |
| HeroStory | Replaced by HeroLight, which copies its load-intro timeline (`data-hero-in`, `data-bottle`, `data-orb`). The desktop 300vh scroll story moves into StorySection so it isn't lost. `#top` and `#boostup` anchors are kept. |
| Benefits, Inside | Reused inside StorySection; only colours/spacing change, same ScrollTrigger code. `#slozeni` stays on Inside. |
| Why (Closing) | Split into FounderStory + MendelSection; `#proc` stays on FounderStory. |
| Reviews | Becomes SocialProof; sample label stays until real reviews arrive. |
| Faq, FinalCta, Footer, CartDrawer, cart.tsx, products.ts | Unchanged logic; light visual polish only. |
| Button | Add a `lift` hover (small bounce/raise) as a new variant option; existing hovers kept. |

## 3. Step-by-step sequence (each step verified on desktop + mobile + reduced motion)

1. **Design tokens + light theme** — add cream-surface tokens, annotation font (handwritten, for labels only), lift-hover utility. No layout change yet.
2. **Reorder** — move FlavorShop under the hero. Check all anchors, cart, flavour switching.
3. **HeroLight** — lighter hero, short headline, subtitle, 2–3 tags, swappable bottle via `hero.ts`. Reuse intro animation.
4. **StorySection** — wrap Benefits + Inside, carry over HeroStory's scroll story, restyle to cream.
5. **FounderStory + MendelSection** — split Why; add photo slot.
6. **SocialProof** — reviews + Reels embeds (client-only loading).
7. **EnergyGraph** — only once real data/source from the old site is confirmed.
8. **FAQ + Final CTA polish, lift hovers everywhere.**
9. **Later phase:** BotanicalStage with tea leaves, annotations and transitions.

## 4. Risks per phase

- **1 Tokens:** changing global tokens could recolour FlavorShop's per-flavour theme → add new tokens, don't redefine existing ones.
- **2 Reorder:** ScrollTrigger start/end positions shift → refresh after images load; re-test Benefits/Inside.
- **3 Hero:** removing the 300vh pinned stage changes page height for all triggers below; mobile layout of tags; copy must avoid new claims ("Brain. Body. Balance." and 6-hour claims are not allowed as new copy).
- **4 Story:** two pinned sections back-to-back can overlap or jitter → one pin per section, tested together; performance with large images.
- **5 Founder/Mendel:** need a real photo and confirmed wording of the Mendel connection.
- **6 Social proof:** Instagram embeds are heavy and run third-party scripts → lazy-load after hydration; no invented testimonials.
- **7 Graph:** risk of implying scientific claims → only reproduce old-site data verbatim with source, otherwise wait.
- **9 Botanical:** leaves/ingredients must be separate images around the untouched bottle, never edited into the label.

## 5. Recommended first step

Step 1 + 2 together: add light-theme tokens and the lift hover, then move FlavorShop under the current hero. Low risk, immediately visible, and it proves the existing animations and cart survive a reorder before deeper changes.

## Needed from you (before the relevant step)

- Final hero headline, subtitle and 2–3 benefit tags (step 3).
- Founder photo and approved quote (step 5).
- Exact wording of the Mendel University connection (step 5).
- Real reviews and Instagram Reel links (step 6).
- Old energy-graph image/data with source (step 7).
- Tea leaf / botanical photography (step 9).
