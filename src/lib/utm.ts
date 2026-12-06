export interface UtmAttribution {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_content?: string;
    utm_term?: string;
}

const SESSION_ID_KEY = "boostup_session_id";
const UTM_STORAGE_KEY = "boostup_utm_attribution";
const UTM_KEYS: (keyof UtmAttribution)[] = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
];

export function parseUtmParams(search: string): UtmAttribution | null {
    if (!search) return null;
    const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
    const result: UtmAttribution = {};
    let found = false;

    for (const key of UTM_KEYS) {
        const raw = params.get(key)?.trim();
        if (raw) {
            result[key] = raw.slice(0, 120);
            found = true;
        }
    }

    return found ? result : null;
}

export function captureAndGetUtm(search: string = ""): UtmAttribution | null {
    if (typeof window === "undefined") return parseUtmParams(search);
    try {
        const incoming = parseUtmParams(search);
        if (incoming) {
            sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(incoming));
            return incoming;
        }
        const stored = sessionStorage.getItem(UTM_STORAGE_KEY);
        if (!stored) return null;
        const parsed = JSON.parse(stored) as UtmAttribution;
        return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
        return null;
    }
}

export function getOrCreateSessionId(): string {
    if (typeof window === "undefined") return "server";
    try {
        let sessionId = localStorage.getItem(SESSION_ID_KEY);
        if (!sessionId) {
            sessionId = crypto.randomUUID();
            localStorage.setItem(SESSION_ID_KEY, sessionId);
        }
        return sessionId;
    } catch {
        return crypto.randomUUID();
    }
}

export function isLocalAnalyticsHost(hostname: string = ""): boolean {
    return hostname === "localhost" || hostname === "127.0.0.1";
}
