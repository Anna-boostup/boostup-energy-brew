import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import {
    captureAndGetUtm,
    getOrCreateSessionId,
    isLocalAnalyticsHost,
} from "@/lib/utm";

/**
 * useAnalytics Hook
 * Automatically tracks page views, UTM campaign attribution, and user sessions for native CRM insights.
 */
export const useAnalytics = () => {
    const location = useLocation();

    useEffect(() => {
        const sessionId = getOrCreateSessionId();
        const utm = captureAndGetUtm(location.search);

        if (isLocalAnalyticsHost(window.location.hostname)) return;

        const logPageView = async () => {
            try {
                const { error } = await supabase.from("analytics_events").insert({
                    event_type: "view",
                    page_path: location.pathname,
                    session_id: sessionId,
                    metadata: {
                        userAgent: navigator.userAgent,
                        referrer: document.referrer,
                        ...(utm ? { utm } : {}),
                        timestamp: new Date().toISOString(),
                    },
                });

                if (error) {
                    console.warn("Analytics error:", error.message);
                }
            } catch (err) {
                console.error("Critical analytics failure:", err);
            }
        };

        void logPageView();
    }, [location.pathname, location.search]);
};
