import type { ReactNode } from "react";

// Keep this theme exclusive to the dedicated review website, even if this
// commit is later merged into another branch. Never changes account logic.
const isPreviewHost = () =>
  typeof window !== "undefined" &&
  [
    "www.preview.drinkboostup.cz",
    "preview.drinkboostup.cz",
    "www.test.drinkboostup.cz",
    "test.drinkboostup.cz",
  ].includes(window.location.hostname);

const styles = `
/* BoostUp brand manual: pp. 13, 16, 18, 21 and 30. */
html:has(.bu-preview-account) {
  --background: 49.7143 100% 93.1373%;
  --foreground: 100.4651 32.8244% 25.6863%;
  --card: 49.7143 100% 96%;
  --card-foreground: 100.4651 32.8244% 25.6863%;
  --popover: 49.7143 100% 96%;
  --popover-foreground: 100.4651 32.8244% 25.6863%;
  --primary: 100.4651 32.8244% 25.6863%;
  --primary-foreground: 49.7143 100% 93.1373%;
  --secondary: 61.5254 66.2921% 65.098%;
  --secondary-foreground: 100.4651 32.8244% 25.6863%;
  --muted: 53 36% 91%;
  --muted-foreground: 100 23% 32%;
  --accent: 61.5254 66.2921% 65.098%;
  --accent-foreground: 100.4651 32.8244% 25.6863%;
  --destructive: 345.8065 66.9065% 27.2549%;
  --destructive-foreground: 49.7143 100% 93.1373%;
  --border: 100 17% 68%;
  --input: 100 17% 60%;
  --ring: 100.4651 32.8244% 25.6863%;
  --olive: 100.4651 32.8244% 25.6863%;
  --olive-dark: 100.4651 32.8244% 25.6863%;
  --lime: 61.5254 66.2921% 65.098%;
  --lime-dark: 100.4651 32.8244% 25.6863%;
  --cream: 49.7143 100% 93.1373%;
  --terracotta: 345.8065 66.9065% 27.2549%;
  --shadow-button: none;
  --shadow-card: none;
  --radius: 12px;
}
.bu-preview-account {
  --bu-forest: #3A572C;
  --bu-cream: #FFF9DC;
  --bu-lime: #DEE16B;
  --bu-wine: #74172D;
  --bu-paper: #FFFCED;
  min-height: 100vh;
  font-family: "Sora", system-ui, sans-serif;
  font-weight: 400;
  line-height: 1.5;
  color: var(--bu-forest);
  background: var(--bu-cream);
}
.bu-preview-account .font-display,
.bu-preview-account .font-sans,
.bu-preview-account :is(h1,h2,h3,h4,h5,h6) {
  font-family: "Sora", system-ui, sans-serif;
}
.bu-preview-account :is(h1,h2,h3,h4) {
  font-style: normal;
  text-transform: none;
  letter-spacing: -0.025em;
  line-height: 1.25;
  font-weight: 700;
}
.bu-preview-account h1 {
  font-size: clamp(2rem, 4vw, 3.25rem);
  font-weight: 800;
  color: var(--bu-forest);
}
.bu-preview-account > div.min-h-screen { background: var(--bu-cream); }
.bu-preview-account > div > header {
  background: var(--bu-cream);
  color: var(--bu-forest);
  border-bottom: 1px solid var(--bu-forest);
  backdrop-filter: none;
}
.bu-preview-account > div > header > .container {
  max-width: 80rem;
  padding-inline: clamp(1rem, 3vw, 2rem);
}
.bu-preview-account header a:has(> img[src="/logo-green.png"]) {
  display: inline-flex;
  flex-shrink: 0;
  width: 132px;
  height: 28px;
  position: relative;
  align-items: center;
}
.bu-preview-account header a:has(> img[src="/logo-green.png"])::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--bu-forest);
  mask: url("/boostup/boostup-logo.png") left center / contain no-repeat;
  -webkit-mask: url("/boostup/boostup-logo.png") left center / contain no-repeat;
  pointer-events: none;
}
.bu-preview-account header img[src="/logo-green.png"] {
  display: block;
  width: 132px;
  height: 28px;
  opacity: 0;
}
.bu-preview-account header img[src="/logo-white.png"] { display: none; }
.bu-preview-account > div > .container {
  padding-inline: clamp(1rem, 3vw, 2rem);
  padding-bottom: 4rem;
}
.bu-preview-account > div > .container > h1,
.bu-preview-account > div > .container > div:has(> div > h1) {
  border-bottom: 1px solid var(--bu-forest);
  padding-bottom: 1.25rem;
  margin-bottom: 1.75rem;
}
.bu-preview-account > div > .container > div:has(> div > h1) > div:first-child {
  background: var(--bu-lime);
  border-radius: 12px;
  border: 2px solid var(--bu-forest);
}
.bu-preview-account > div > .container aside {
  display: block;
  background: var(--bu-forest);
  border-radius: 12px;
  padding: 0.875rem;
  align-self: start;
  color: var(--bu-cream);
  width: 100%;
}
.bu-preview-account aside nav {
  margin: 0;
  padding: 0;
  gap: 0.375rem;
}
.bu-preview-account aside nav a {
  color: var(--bu-cream);
  border-radius: 999px;
  border: 1px solid transparent;
  padding: 0.7rem 0.85rem;
  min-height: 44px;
  font-weight: 400;
  line-height: 1.3;
}
.bu-preview-account aside nav a.bg-primary {
  background: var(--bu-lime);
  color: var(--bu-forest);
  font-weight: 700;
}
.bu-preview-account aside nav a:not(.bg-primary):hover {
  background: transparent;
  border-color: var(--bu-lime);
  color: var(--bu-lime);
}
.bu-preview-account aside nav button {
  color: var(--bu-cream);
  border-radius: 999px;
  align-self: flex-start;
}
.bu-preview-account aside nav button:hover { background: var(--bu-cream); color: var(--bu-wine); }
.bu-preview-account aside nav :is(a,button):focus-visible {
  outline: 2px solid var(--bu-lime);
  outline-offset: 2px;
}
.bu-preview-account main { min-width: 0; }
.bu-preview-account main .max-w-4xl { max-width: none; }
/* Existing cards and forms, without replacing their data or event handlers. */
.bu-preview-account main .bg-card,
.bu-preview-account main [class~="bg-white/40"][class~="overflow-hidden"],
.bu-preview-account main [class~="bg-lime/5"][class~="overflow-hidden"] {
  background-color: var(--bu-paper);
  border: 2px solid var(--bu-forest);
  border-radius: 14px;
  box-shadow: none;
  backdrop-filter: none;
}
/* Match the 2px outline of homepage cards and selection panels. Keep
   table row separators and other internal dividers visually lighter. */
.bu-preview-account main :is(.rounded-lg,.rounded-xl,.rounded-2xl,.rounded-3xl)[class~="border"] {
  border-width: 2px;
}
.bu-preview-account main .bg-olive-dark {
  background-color: var(--bu-forest);
  color: var(--bu-cream);
}
.bu-preview-account main [class~="bg-white/40"] > div:first-child,
.bu-preview-account main .bg-card > [class~="bg-muted/30"] {
  background: var(--bu-lime);
  border-bottom: 2px solid var(--bu-forest);
}
.bu-preview-account main [class~="bg-white/40"] > div {
  padding: clamp(1rem, 3vw, 1.75rem);
}
.bu-preview-account main [class~="bg-white/40"] h3 { font-size: clamp(1.125rem, 2.5vw, 1.5rem); }
.bu-preview-account main [class~="bg-white/40"] > div:first-child [class~="w-12"][class~="h-12"] {
  background: var(--bu-forest);
  color: var(--bu-lime);
  border-radius: 10px;
  box-shadow: none;
  flex-shrink: 0;
}
.bu-preview-account main [class~="bg-white/40"] > div:first-child p {
  color: var(--bu-forest);
  text-transform: none;
  letter-spacing: 0;
  font-weight: 400;
}
.bu-preview-account main label {
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  margin-left: 0;
}
.bu-preview-account main input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]),
.bu-preview-account main select,
.bu-preview-account main textarea {
  border: 2px solid color-mix(in srgb, var(--bu-forest) 70%, var(--bu-paper));
  background-color: var(--bu-paper);
  color: var(--bu-forest);
  border-radius: 10px;
  box-shadow: none;
  font-family: inherit;
  font-weight: 400;
}
.bu-preview-account main input::placeholder,
.bu-preview-account main textarea::placeholder { color: #53674C; }
.bu-preview-account main input:not([type="checkbox"]):not([type="radio"]):focus-visible,
.bu-preview-account main select:focus-visible,
.bu-preview-account main textarea:focus-visible {
  outline: 2px solid var(--bu-forest);
  outline-offset: 2px;
}
.bu-preview-account main :is(button,a).inline-flex[class*="justify-center"] {
  border-radius: 999px;
  box-shadow: none;
  font-family: inherit;
  font-weight: 400;
  font-style: normal;
  text-transform: none;
  letter-spacing: 0;
}
.bu-preview-account main :is(button,a).inline-flex.bg-primary,
.bu-preview-account main button[type="submit"].bg-black,
.bu-preview-account main :is(button,a).inline-flex.bg-olive-dark {
  background: var(--bu-lime);
  color: var(--bu-forest);
  border: 2px solid var(--bu-forest);
}
.bu-preview-account main :is(button,a).inline-flex.bg-primary:not(:disabled):hover,
.bu-preview-account main button[type="submit"].bg-black:not(:disabled):hover,
.bu-preview-account main :is(button,a).inline-flex.bg-olive-dark:not(:disabled):hover {
  background: var(--bu-forest);
  color: var(--bu-cream);
}
.bu-preview-account main button[type="submit"].bg-black {
  height: auto;
  min-height: 48px;
  padding: 0.8rem 1.5rem;
  transform: none;
}
.bu-preview-account main table { font-size: 0.875rem; }
.bu-preview-account main thead { background: var(--bu-lime); }
.bu-preview-account main th { color: var(--bu-forest); font-weight: 700; }
.bu-preview-account main .text-lime { color: var(--bu-forest); }
.bu-preview-account main .bg-olive-dark .text-lime { color: var(--bu-lime); }

@media (min-width: 768px) {
  .bu-preview-account > div > .container aside {
    width: 16rem;
    position: sticky;
    top: 6.25rem;
  }
}
@media (max-width: 767px) {
  .bu-preview-account > div > .container > .flex.gap-8 { gap: 1.25rem; }
  .bu-preview-account aside nav {
    flex-wrap: wrap;
    overflow: visible;
    align-items: center;
  }
  .bu-preview-account aside nav a { font-size: 0.8125rem; padding: 0.55rem 0.7rem; min-height: 40px; }
  .bu-preview-account aside nav button { align-self: center; }
  .bu-preview-account main [class~="bg-white/40"] > div:first-child [class~="w-12"][class~="h-12"] {
    width: 2.5rem;
    height: 2.5rem;
  }
}
@media (max-width: 380px) {
  .bu-preview-account header a:has(> img[src="/logo-green.png"]),
  .bu-preview-account header img[src="/logo-green.png"] { width: 100px; height: 24px; }
}
/* Auth pages already use the new palette, logo and Sora. Bring their
   type hierarchy and pill buttons into line with the account styling. */
.bu-preview-auth .boostup-v2 > header { border-bottom-width: 1px; }
.bu-preview-auth .boostup-v2 > main > section {
  border-width: 2px;
  border-radius: 14px;
  background-color: #FFFCED;
  box-shadow: none;
}
.bu-preview-auth .boostup-v2 h1 {
  text-transform: none;
  line-height: 1.12;
  letter-spacing: -0.035em;
  font-weight: 800;
}
.bu-preview-auth .boostup-v2 button.cta-lead,
.bu-preview-auth .boostup-v2 button.w-full { font-weight: 400; }
.bu-preview-auth .boostup-v2 input { font-weight: 400; }
`;

export default function PreviewAccountBrand({
  children,
  kind = "account",
}: {
  children: ReactNode;
  kind?: "account" | "auth";
}) {
  if (!isPreviewHost()) return <>{children}</>;

  return (
    <div className={kind === "account" ? "bu-preview-account" : "bu-preview-auth"}>
      <style>{styles}</style>
      {children}
    </div>
  );
}
