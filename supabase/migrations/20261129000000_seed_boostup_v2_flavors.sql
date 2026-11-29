-- Seed 4 aktivních příchutí nového e-shopu BoostUp (Ginger Twist, Apple Spice, Currant Pop, Berry Riot)
-- Používá ON CONFLICT DO NOTHING, aby nikdy nepřepsal reálné skladové zásoby na produkci/testu.

INSERT INTO public.inventory (sku, name, price, quantity, description, image_url, is_active)
VALUES
    ('ginger', 'Ginger Twist (Jablko + zázvor)', 79, 500, 'Svěží, lehce pikantní profil se zázvorem.', '/boostup/bottle-ginger-v2.webp', true),
    ('ginger-3', 'Ginger Twist — First Sip (3 ks)', 229, 500, 'Jablko + zázvor · balení 3 ks', '/boostup/bottle-ginger-v2.webp', true),
    ('ginger-12', 'Ginger Twist — Daily Drive (12 ks)', 849, 500, 'Jablko + zázvor · balení 12 ks', '/boostup/bottle-ginger-v2.webp', true),
    ('ginger-21', 'Ginger Twist — Full Power (21 ks)', 1399, 500, 'Jablko + zázvor · balení 21 ks', '/boostup/bottle-ginger-v2.webp', true),

    ('apple', 'Apple Spice (Jablko + skořice)', 79, 500, 'Jemné jablko a hřejivá skořice.', '/boostup/bottle-apple-v2.webp', true),
    ('apple-3', 'Apple Spice — First Sip (3 ks)', 229, 500, 'Jablko + skořice · balení 3 ks', '/boostup/bottle-apple-v2.webp', true),
    ('apple-12', 'Apple Spice — Daily Drive (12 ks)', 849, 500, 'Jablko + skořice · balení 12 ks', '/boostup/bottle-apple-v2.webp', true),
    ('apple-21', 'Apple Spice — Full Power (21 ks)', 1399, 500, 'Jablko + skořice · balení 21 ks', '/boostup/bottle-apple-v2.webp', true),

    ('currant', 'Currant Pop (Černý rybíz)', 79, 500, 'Tmavý, výrazný rybíz s plnou chutí.', '/boostup/bottle-currant-v2.webp', true),
    ('currant-3', 'Currant Pop — First Sip (3 ks)', 229, 500, 'Černý rybíz · balení 3 ks', '/boostup/bottle-currant-v2.webp', true),
    ('currant-12', 'Currant Pop — Daily Drive (12 ks)', 849, 500, 'Černý rybíz · balení 12 ks', '/boostup/bottle-currant-v2.webp', true),
    ('currant-21', 'Currant Pop — Full Power (21 ks)', 1399, 500, 'Černý rybíz · balení 21 ks', '/boostup/bottle-currant-v2.webp', true),

    ('berry', 'Berry Riot (Malina)', 79, 500, 'Šťavnaté bobulové ovoce.', '/boostup/bottle-berry-v2.webp', true),
    ('berry-3', 'Berry Riot — First Sip (3 ks)', 229, 500, 'Malina · balení 3 ks', '/boostup/bottle-berry-v2.webp', true),
    ('berry-12', 'Berry Riot — Daily Drive (12 ks)', 849, 500, 'Malina · balení 12 ks', '/boostup/bottle-berry-v2.webp', true),
    ('berry-21', 'Berry Riot — Full Power (21 ks)', 1399, 500, 'Malina · balení 21 ks', '/boostup/bottle-berry-v2.webp', true),

    ('mix-3', 'MIX příchutí — First Sip (3 ks)', 229, 500, 'Vlastní mix příchutí BoostUp (3 ks)', NULL, true),
    ('mix-12', 'MIX příchutí — Daily Drive (12 ks)', 849, 500, 'Vlastní mix příchutí BoostUp (12 ks)', NULL, true),
    ('mix-21', 'MIX příchutí — Full Power (21 ks)', 1399, 500, 'Vlastní mix příchutí BoostUp (21 ks)', NULL, true)
ON CONFLICT (sku) DO NOTHING;
