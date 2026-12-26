-- Sjednotí adresu distributora v textech webu podle obchodního rejstříku (ARES, IČO 24045560).
-- Mění jen přesný starý text, ostatní úpravy z administrace zůstanou. Opakované spuštění nic nezmění.

UPDATE public.site_content
SET content = replace(
        content::text,
        'Chaloupkova 3002/1A 612 00 Brno.',
        'Chaloupkova 3002/1a, Královo Pole, 612 00 Brno.'
    )::jsonb
WHERE content::text LIKE '%Chaloupkova 3002/1A 612 00 Brno.%';
