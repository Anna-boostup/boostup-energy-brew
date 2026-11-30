import type { VercelRequest, VercelResponse } from '@vercel/node';
import createPacketaPacketHandler from './_handlers/create-packeta-packet.js';
import getPacketaLabelHandler from './_handlers/get-packeta-label.js';
import getBulkPacketaLabelsHandler from './_handlers/get-bulk-packeta-labels.js';
import syncPacketaStatusHandler from './_handlers/sync-packeta-status.js';

const ROUTES: Record<string, (req: VercelRequest, res: VercelResponse) => Promise<unknown> | unknown> = {
    'create-packeta-packet': createPacketaPacketHandler,
    'get-packeta-label': getPacketaLabelHandler,
    'get-bulk-packeta-labels': getBulkPacketaLabelsHandler,
    'sync-packeta-status': syncPacketaStatusHandler,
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
