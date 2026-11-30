import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { SITE_CONTENT } from '@/config/site-content';
import { SITE_CONTENT_EN } from '@/config/site-content-en';
import { useLanguage } from '@/context/LanguageContext';
import { cleanSiteDisplayContent } from '@/lib/displayText';

type SiteContent = typeof SITE_CONTENT;
type LocalizedContent = SiteContent & { lang: string };

interface ContentContextType {
    content: LocalizedContent;
    loading: boolean;
    refreshContent: () => Promise<void>;
    // Raw language versions for CMS editing
    contentCZ: SiteContent;
    contentEN: SiteContent;
}

const ContentContext = createContext<ContentContextType | undefined>(undefined);

const mergeContent = (base: SiteContent, dbContent: Partial<SiteContent> | null): SiteContent => {
    if (!dbContent) return base;

    // Helper to ensure Blog exists in a navigation array
    const ensureBlogInNav = (nav: any[], contactLabel: string = "Kontakt") => {
        if (!nav) return nav;
        if (nav.some(item => item.label === "Blog")) return nav;
        const contactIndex = nav.findIndex(item => item.label === contactLabel);
        if (contactIndex === -1) return [...nav, { label: "Blog", href: "/blog" }];
        
        const newNav = [...nav];
        newNav.splice(contactIndex, 0, { label: "Blog", href: "/blog" });
        return newNav;
    };

    const navigation = ensureBlogInNav(dbContent.navigation || base.navigation, "Kontakt");
    
    const footer = { ...base.footer, ...(dbContent.footer || {}) };
    if (footer.links) {
        footer.links = footer.links.map(group => {
            if (group.title === "NAVIGACE" || group.title === "NAVIGATION") {
                return {
                    ...group,
                    items: ensureBlogInNav(group.items, group.title === "NAVIGACE" ? "Kontakt" : "Contact")
                };
            }
            if (group.title === "PODPORA" || group.title === "SUPPORT") {
                const targetLabel = group.title === "PODPORA" ? "Odstoupení od smlouvy" : "Withdrawal Form";
                const hasItem = group.items.some(item => item.label === targetLabel);
                
                if (!hasItem) {
                    const newItems = [...group.items];
                    // Insert before Cookies or at the end
                    const insertIdx = newItems.findIndex(item => item.label === "Cookies" || item.href === "/cookies");
                    const newItem = { label: targetLabel, href: "/odstoupeni-od-smlouvy" };
                    if (insertIdx !== -1) {
                        newItems.splice(insertIdx, 0, newItem);
                    } else {
                        newItems.push(newItem);
                    }
                    return { ...group, items: newItems };
                }
            }
            return group;
        });
    }

    return {
        ...base,
        ...dbContent,
        navigation,
        footer,
        hero: { ...base.hero, ...(dbContent.hero || {}) },
        mission: { ...base.mission, ...(dbContent.mission || {}) },
        social: base.social,
        cta: { ...base.cta, ...(dbContent.cta || {}) },
        contact: { ...base.contact, ...(dbContent.contact || {}) },
        flavors: (() => {
            const merged = { ...base.flavors };
            if (dbContent.flavors) {
                Object.keys(dbContent.flavors).forEach(key => {
                    if (merged[key]) {
                        merged[key] = { ...merged[key], ...dbContent.flavors![key] };
                    } else {
                        merged[key] = dbContent.flavors![key];
                    }
                });
            }
            return merged;
        })(),
        typography: { ...base.typography, ...(dbContent.typography || {}) },
        textStyles: { ...base.textStyles, ...(dbContent.textStyles || {}) },
        badgeVisible: { ...base.badgeVisible, ...(dbContent.badgeVisible || {}) },
        pricing: { ...base.pricing, ...(dbContent.pricing || {}) },
        admin: {
            ...base.admin,
            ...(dbContent.admin || {}),
            auth: { ...base.admin.auth, ...(dbContent.admin?.auth || {}) },
            navigation: { ...base.admin.navigation, ...(dbContent.admin?.navigation || {}) },
            dashboard: { ...base.admin.dashboard, ...(dbContent.admin?.dashboard || {}) },
            inventory: { 
                ...base.admin.inventory, 
                ...(dbContent.admin?.inventory || {}),
                manufacture: { ...base.admin.inventory.manufacture, ...(dbContent.admin?.inventory?.manufacture || {}) }
            },
            invoices: { ...base.admin.invoices, ...(dbContent.admin?.invoices || {}) },
            orders: { 
                ...base.admin.orders, 
                ...(dbContent.admin?.orders || {}),
                cancelDialog: { ...base.admin.orders.cancelDialog, ...(dbContent.admin?.orders?.cancelDialog || {}) },
                detail: { ...base.admin.orders.detail, ...(dbContent.admin?.orders?.detail || {}) }
            },
            contentManager: { ...base.admin.contentManager, ...(dbContent.admin?.contentManager || {}) },
            emailManager: { ...base.admin.emailManager, ...(dbContent.admin?.emailManager || {}) }
        }
    };
};

export const ContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { language } = useLanguage();
    const [dbContentCZ, setDbContentCZ] = useState<Partial<SiteContent> | null>(null);
    const [dbContentEN, setDbContentEN] = useState<Partial<SiteContent> | null>(null);
    const [loading, setLoading] = useState(true);
    const [previewContent, setPreviewContent] = useState<Partial<SiteContent> | null>(null);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('preview') === 'true') {
                const lang = urlParams.get('lang') || 'cs';
                try {
                    const item = localStorage.getItem(`boostup_preview_content_${lang}`);
                    if (item) {
                        setPreviewContent(JSON.parse(item));
                        console.log("Preview mode activated with local draft");
                    }
                } catch (e) {
                    console.error("Preview content parse error:", e);
                }
            }
        }
    }, []);

    const baseCZ = SITE_CONTENT;
    const baseEN = { ...SITE_CONTENT, ...SITE_CONTENT_EN } as SiteContent;

    const contentCZ = React.useMemo(() => mergeContent(baseCZ, dbContentCZ), [baseCZ, dbContentCZ]);
    const contentEN = React.useMemo(() => mergeContent(baseEN, dbContentEN), [baseEN, dbContentEN]);

    const activeContentBase = language === 'en' ? contentEN : contentCZ;
    const content = React.useMemo<LocalizedContent>(() => ({
        ...cleanSiteDisplayContent(previewContent ? (previewContent as SiteContent) : activeContentBase),
        lang: language,
    }), [previewContent, activeContentBase, language]);

    const fetchContent = async () => {
        try {
            setLoading(true);

            if (!supabase) {
                console.warn('ContentContext: Supabase client not initialized. Falling back to static content.');
                return;
            }

            const { data, error } = await supabase
                .from('site_content')
                .select('id, content')
                .in('id', ['main', 'en']);

            if (error) {
                console.error('Error fetching site content:', error);
                return;
            }

            if (data) {
                const czData = data.find(d => d.id === 'main')?.content;
                const enData = data.find(d => d.id === 'en')?.content;
                if (czData) setDbContentCZ(czData);
                if (enData) setDbContentEN(enData);
            }
        } catch (err) {
            console.error('Unexpected error fetching content:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchContent();
    }, []);

    const value = {
        content,
        loading,
        refreshContent: fetchContent,
        contentCZ,
        contentEN
    };

    return (
        <ContentContext.Provider value={value}>
            {loading ? (
                <div data-testid="admin-loader" className="h-screen w-full flex items-center justify-center bg-background">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
            ) : children}
        </ContentContext.Provider>
    );
};

export const useContent = () => {
    const context = useContext(ContentContext);
    if (context === undefined) {
        throw new Error('useContent must be used within a ContentProvider');
    }
    return context;
};
