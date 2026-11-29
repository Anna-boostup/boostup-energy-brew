
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";

// Lazy-loaded pages
const Index = lazy(() => import("./pages/Index"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const PaymentError = lazy(() => import("./pages/PaymentError"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Logout = lazy(() => import("./pages/Logout"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));

// Account pages
const AccountLayout = lazy(() => import("./pages/account/AccountLayout"));
const AccountOrders = lazy(() => import("./pages/account/Orders"));
const AccountProfile = lazy(() => import("./pages/account/Profile"));
const ReferralProgram = lazy(() => import("./pages/account/ReferralProgram"));
const CompanyProfile = lazy(() => import("./pages/account/CompanyProfile"));
const Subscriptions = lazy(() => import("./pages/account/Subscriptions"));
const AccountHelp = lazy(() => import("./pages/account/AccountHelp"));
const CompanyAccountLayout = lazy(() => import("./pages/account/CompanyAccountLayout"));

// Legal pages
const TermsOfService = lazy(() => import("./pages/legal/TermsOfService"));
const PrivacyPolicy = lazy(() => import("./pages/legal/PrivacyPolicy"));
const CookiesPolicy = lazy(() => import("./pages/legal/CookiesPolicy"));
const Returns = lazy(() => import("./pages/legal/Returns"));
const WithdrawalForm = lazy(() => import("./pages/legal/WithdrawalForm"));
const SubscriptionCancel = lazy(() => import("./pages/legal/SubscriptionCancel"));
const RecurringPaymentTerms = lazy(() => import("./pages/legal/RecurringPaymentTerms"));
const ShippingAndPayment = lazy(() => import("./pages/legal/ShippingAndPayment"));

import ProtectedRoute from "./components/ProtectedRoute";
import PreviewAccountBrand from "./components/PreviewAccountBrand";

import { useAuth } from "./context/AuthContext";
import { Loader2 } from "lucide-react";

// Guard to enforce customer vs company account separation.
// Administration lives exclusively in the standalone CRM repository, so even
// users with role="admin" use the regular customer/company account on the e-shop.
const RoleGuard = ({ children, allowedType }: { children: React.ReactNode, allowedType: 'personal' | 'company' }) => {
  const { profile, loading } = useAuth();

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 data-testid="admin-loader" className="animate-spin text-primary" /></div>;

  if (!profile) return <Navigate to="/login" replace />;

  const currentType = profile.account_type === 'company' ? 'company' : 'personal';

  if (currentType !== allowedType) {
    return <Navigate to={currentType === 'company' ? "/company-account" : "/account"} replace />;
  }

  return <>{children}</>;
};

import { CartProvider } from "./context/CartContext";
import { InventoryProvider } from "./context/InventoryContext";
import { AuthProvider } from "./context/AuthContext";
import { ContentProvider } from "./context/ContentContext";
import { CookieProvider } from "./context/CookieContext";
import { LanguageProvider } from "./context/LanguageContext";
import { CookieBanner } from "./components/CookieBanner";
import { AnnouncementBanner } from "./components/AnnouncementBanner";

import { HelmetProvider } from 'react-helmet-async';
import ScrollToTop from './components/ScrollToTop';
import { useDynamicFonts } from './hooks/useDynamicFonts';
import { useAnalytics } from './hooks/useAnalytics';
import { useMetaPixel } from './hooks/useMetaPixel';
import { Analytics } from "@vercel/analytics/react";
import ErrorBoundary from "./components/ErrorBoundary";

// Applies typography CSS variables from the CMS content
const FontLoader = () => { useDynamicFonts(); return null; };

// Tracks page views for internal insights
const AnalyticsTracker = () => { useAnalytics(); return null; };

// Tracks page views for Meta Pixel (Facebook)
const MetaPixelTracker = () => { useMetaPixel(); return null; };

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
      <HelmetProvider>
        <AuthProvider>
          <LanguageProvider>
            <ContentProvider>
            <FontLoader />
            <CookieProvider>
              <InventoryProvider>
                <CartProvider>
                  <Toaster />
                  <Sonner />
                  <Analytics />
                  <BrowserRouter>
                    <AnalyticsTracker />
                    <MetaPixelTracker />
                    <ScrollToTop />
                    <AnnouncementBanner />
                    <CookieBanner />
                    <Suspense fallback={
                      <div className="h-screen w-full flex items-center justify-center bg-background">
                        <Loader2 data-testid="admin-loader" className="animate-spin text-primary w-8 h-8" />
                      </div>
                    }>
                      <Routes>
                        <Route path="/" element={<Index />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/logout" element={<Logout />} />
                        <Route path="/reset-password" element={<ResetPassword />} />

                        {/* Account Routes (Personal) */}
                        <Route path="/account" element={
                          <ProtectedRoute>
                            <RoleGuard allowedType="personal">
                              <PreviewAccountBrand><AccountLayout /></PreviewAccountBrand>
                            </RoleGuard>
                          </ProtectedRoute>
                        }>
                          <Route index element={<Navigate to="/account/profile" replace />} />
                          <Route path="profile" element={<AccountProfile />} />
                          <Route path="orders" element={<AccountOrders />} />
                          <Route path="subscriptions" element={<Subscriptions />} />
                          <Route path="referrals" element={<ReferralProgram />} />
                          <Route path="help" element={<AccountHelp />} />
                        </Route>

                        {/* Company Account Routes */}
                        <Route path="/company-account" element={
                          <ProtectedRoute>
                            <RoleGuard allowedType="company">
                              <PreviewAccountBrand><CompanyAccountLayout /></PreviewAccountBrand>
                            </RoleGuard>
                          </ProtectedRoute>
                        }>
                          <Route index element={<Navigate to="/company-account/profile" replace />} />
                          <Route path="profile" element={<CompanyProfile />} />
                          <Route path="orders" element={<AccountOrders />} />
                          <Route path="subscriptions" element={<Subscriptions />} />
                        </Route>

                        <Route path="/checkout" element={<CheckoutPage />} />
                        <Route path="/pokladna" element={<Navigate to="/checkout" replace />} />
                        <Route path="/payment/success" element={<PaymentSuccess />} />
                        <Route path="/payment/error" element={<PaymentError />} />

                        {/* Legal Routes */}
                        <Route path="/obchodni-podminky" element={<TermsOfService />} />
                        <Route path="/ochrana-osobnich-udaju" element={<PrivacyPolicy />} />
                        <Route path="/cookies" element={<CookiesPolicy />} />
                        <Route path="/doprava-a-platba" element={<ShippingAndPayment />} />
                        <Route path="/reklamace" element={<Returns />} />
                        <Route path="/odstoupeni-od-smlouvy" element={<WithdrawalForm />} />
                        <Route path="/zruseni-predplatneho" element={<SubscriptionCancel />} />
                        <Route path="/podminky-opakovane-platby" element={<RecurringPaymentTerms />} />
                        <Route path="/unsubscribe" element={<Unsubscribe />} />

                        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                  </BrowserRouter>
                </CartProvider>
              </InventoryProvider>
            </CookieProvider>
          </ContentProvider>
          </LanguageProvider>
        </AuthProvider>
      </HelmetProvider>
    </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
