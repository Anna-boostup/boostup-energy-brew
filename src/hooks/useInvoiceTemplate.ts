import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
    InvoiceTemplateConfig,
    DEFAULT_INVOICE_TEMPLATE,
    INVOICE_TEMPLATE_SETTINGS_KEY,
    parseInvoiceTemplate,
} from "@/config/invoice-template";

let cachedTemplate: InvoiceTemplateConfig | null = null;
let inflightFetch: Promise<InvoiceTemplateConfig> | null = null;
const listeners = new Set<(tpl: InvoiceTemplateConfig) => void>();

function notifyListeners(next: InvoiceTemplateConfig) {
    cachedTemplate = next;
    listeners.forEach((fn) => fn(next));
}

async function fetchTemplateFromDb(force = false): Promise<InvoiceTemplateConfig> {
    if (!force && cachedTemplate) return cachedTemplate;
    if (!force && inflightFetch) return inflightFetch;

    inflightFetch = (async () => {
        try {
            if (!supabase) return DEFAULT_INVOICE_TEMPLATE;
            const { data, error } = await supabase
                .from("app_settings")
                .select("value")
                .eq("key", INVOICE_TEMPLATE_SETTINGS_KEY)
                .maybeSingle();

            if (error || !data?.value) {
                cachedTemplate = cachedTemplate || { ...DEFAULT_INVOICE_TEMPLATE };
                return cachedTemplate;
            }

            const parsed = parseInvoiceTemplate(data.value);
            cachedTemplate = parsed;
            return parsed;
        } catch {
            return cachedTemplate || { ...DEFAULT_INVOICE_TEMPLATE };
        } finally {
            inflightFetch = null;
        }
    })();

    return inflightFetch;
}

export function useInvoiceTemplate() {
    const [template, setTemplate] = useState<InvoiceTemplateConfig>(
        () => cachedTemplate || { ...DEFAULT_INVOICE_TEMPLATE }
    );
    const [loading, setLoading] = useState<boolean>(!cachedTemplate);
    const [saving, setSaving] = useState<boolean>(false);

    useEffect(() => {
        let mounted = true;
        const listener = (next: InvoiceTemplateConfig) => {
            if (mounted) setTemplate(next);
        };
        listeners.add(listener);

        fetchTemplateFromDb(false).then((loaded) => {
            if (mounted) {
                setTemplate(loaded);
                setLoading(false);
            }
        });

        return () => {
            mounted = false;
            listeners.delete(listener);
        };
    }, []);

    const refreshTemplate = useCallback(async () => {
        setLoading(true);
        const fresh = await fetchTemplateFromDb(true);
        notifyListeners(fresh);
        setLoading(false);
        return fresh;
    }, []);

    const saveTemplate = useCallback(async (next: InvoiceTemplateConfig): Promise<boolean> => {
        setSaving(true);
        try {
            if (!supabase) return false;
            const sanitized = parseInvoiceTemplate(next);
            const { error } = await supabase
                .from("app_settings")
                .upsert(
                    {
                        key: INVOICE_TEMPLATE_SETTINGS_KEY,
                        value: JSON.stringify(sanitized),
                    },
                    { onConflict: "key" }
                );

            if (error) {
                console.error("[invoice-template] save error:", error.message);
                return false;
            }
            notifyListeners(sanitized);
            return true;
        } catch (err) {
            console.error("[invoice-template] unexpected save error:", err);
            return false;
        } finally {
            setSaving(false);
        }
    }, []);

    return {
        template,
        loading,
        saving,
        saveTemplate,
        refreshTemplate,
    };
}
