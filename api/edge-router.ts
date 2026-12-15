import aresHandler from './_handlers/ares.js';
import subscriptionAdminHandler from './_handlers/subscription-admin.js';
import subscriptionCancelPublicHandler from './_handlers/subscription-cancel-public.js';
import subscriptionManageHandler from './_handlers/subscription-manage.js';
import syncPaymentsHandler from './_handlers/sync-payments.js';
import goPayPaymentStatusHandler from './_handlers/gopay-payment-status.js';
import githubToSlackHandler from './_handlers/github-to-slack.js';
import vercelToSlackHandler from './_handlers/vercel-to-slack.js';

export const config = {
    runtime: 'edge',
};

const ROUTES: Record<string, (req: Request) => Promise<Response> | Response> = {
    'ares': aresHandler,
    'subscription-admin': subscriptionAdminHandler,
    'subscription-cancel-public': subscriptionCancelPublicHandler,
    'subscription-manage': subscriptionManageHandler,
    'sync-payments': syncPaymentsHandler,
    'gopay-payment-status': goPayPaymentStatusHandler,
    'github-to-slack': githubToSlackHandler,
    'vercel-to-slack': vercelToSlackHandler,
};

export default async function handler(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const fromQuery = url.searchParams.get('__route');
    const fromPath = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');
    const route = fromQuery || fromPath;
    const target = ROUTES[route];
    if (!target) {
        return new Response(JSON.stringify({ error: `Unknown route: ${route}` }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
        });
    }
    return await target(req);
}
