<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Homepage sections live in src/components/boostup/; scroll animations use GSAP ScrollTrigger inside gsap.matchMedia so mobile and reduced-motion get static layouts.
- Cart is client-only state (src/lib/cart.tsx, localStorage) until the existing e-shop checkout is wired in; never fake order submission.
- The single homepage owns its navigation, footer and cart provider; keep the root layout limited to shared query context and Outlet to preserve the restored first variant.
- Preserve hosted assets referenced by saved versions when retiring local pointers; deleting the CDN object breaks later restoration.
- The photo gallery uses Embla track transforms and autoplays only while visible; never use native element scrolling to center photos because it can pull the page to the gallery.
- Ingredient-layer details use the shared accessible Dialog with local selection state in Benefits; this keeps opening and closing details independent of scroll position and cart state.

- Main CTAs use the shared Button brand variants; size variants never override their pill radius, so navigation, founder, newsletter and purchase actions stay consistent.
- Situation tiles use a permanent second photo reveal and CSS hover/focus reveals for the rest; touch focus and reduced-motion styles keep the same content accessible without scroll-driven state.
- Keep navigation variants isolated at md (768px): mobile has a centred logo, hamburger left and cart right, with purchase CTA inside the menu only; md+ uses the original desktop layout and CTA, including its xl sizing. Close the mobile dialog when crossing to desktop so its portal, overlay and scroll lock cannot affect desktop navigation.
- At xl+ the desktop links plus their decorative lines sit in an absolutely centred wrapper (width = nav width minus room for the wider side group) so the logo and cart+CTA widths cannot shift them off the screen centre; below xl that wrapper is `display: contents`, keeping the links on their own full-width row.
