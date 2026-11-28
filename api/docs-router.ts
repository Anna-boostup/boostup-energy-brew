import type { VercelRequest, VercelResponse } from '@vercel/node';
import generateInvoiceHandler from './_handlers/generate-invoice.js';
import moneyS3ExportHandler from './_handlers/money-s3-export.js';
import sitemapXmlHandler from './_handlers/sitemap.xml.js';
import feedGoogleHandler from './_handlers/feed-google.js';
import feedHeurekaHandler from './_handlers/feed-heureka.js';

const ROUTES: Record<string, (req: VercelRequest, res: VercelResponse) => Promise<unknown> | unknown> = {
    'generate-invoice': generateInvoiceHandler,
    'money-s3-export': moneyS3ExportHandler,
    'sitemap.xml': sitemapXmlHandler,
    'feed-google': feedGoogleHandler,
    'feed-heureka': feedHeurekaHandler,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const rawRoute = req.query.__route;
    const fromQuery = Array.isArray(rawRoute) ? rawRoute[0] : rawRoute;
    const pathname = (req.url || '').split('?')[0].replace(/^\/api\//, '').replace(/^\//, '').replace(/\/$/, '');
    const route = fromQuery || pathname;
    const target = ROUTES[route];
    if (!target) {
        return res.status(404).json({ error: `Unknown route: ${route}` });
    }
    return await target(req, res);
}
