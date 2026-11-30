import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(
    req: VercelRequest,
    res: VercelResponse
) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const staticRoutes = [
            { path: '', priority: '1.0', changefreq: 'weekly' },
            { path: '/obchodni-podminky', priority: '0.5', changefreq: 'monthly' },
            { path: '/ochrana-osobnich-udaju', priority: '0.5', changefreq: 'monthly' },
            { path: '/reklamace', priority: '0.5', changefreq: 'monthly' },
            { path: '/cookies', priority: '0.5', changefreq: 'monthly' },
            { path: '/doprava-a-platba', priority: '0.5', changefreq: 'monthly' },
            { path: '/podminky-opakovane-platby', priority: '0.5', changefreq: 'monthly' },
        ];

        const baseUrl = 'https://www.drinkboostup.cz';
        const now = new Date().toISOString();

        let xml = `<?xml version="1.0" encoding="utf-8"?>\n`;
        xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

        for (const route of staticRoutes) {
            xml += `  <url>\n`;
            xml += `    <loc>${baseUrl}${route.path}</loc>\n`;
            xml += `    <lastmod>${now}</lastmod>\n`;
            xml += `    <changefreq>${route.changefreq}</changefreq>\n`;
            xml += `    <priority>${route.priority}</priority>\n`;
            xml += `  </url>\n`;
        }

        xml += `</urlset>`;

        res.setHeader('Content-Type', 'application/xml');
        res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=43200');

        return res.status(200).send(xml);
    } catch (error) {
        console.error('Unhandled error generating sitemap:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}
