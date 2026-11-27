import type { VercelRequest, VercelResponse } from '@vercel/node';
import inboundEmailHandler from './_handlers/inbound-email.js';
import sendReplyHandler from './_handlers/send-reply.js';
import unsubscribeHandler from './_handlers/unsubscribe.js';
import abandonedCartHandler from './_handlers/abandoned-cart.js';
import cronAbandonedCartsHandler from './_handlers/cron-abandoned-carts.js';
import cronMonthlyReportHandler from './_handlers/cron-monthly-report.js';

const ROUTES: Record<string, (req: VercelRequest, res: VercelResponse) => Promise<unknown> | unknown> = {
    'inbound-email': inboundEmailHandler,
    'send-reply': sendReplyHandler,
    'unsubscribe': unsubscribeHandler,
    'abandoned-cart': abandonedCartHandler,
    'cron-abandoned-carts': cronAbandonedCartsHandler,
    'cron-monthly-report': cronMonthlyReportHandler,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const rawRoute = req.query.__route;
    const fromQuery = Array.isArray(rawRoute) ? rawRoute[0] : rawRoute;
    const pathname = (req.url || '').split('?')[0].replace(/^\/api\//, '').replace(/\/$/, '');
    const route = fromQuery || pathname;
    const target = ROUTES[route];
    if (!target) {
        return res.status(404).json({ error: `Unknown route: ${route}` });
    }
    return await target(req, res);
}
