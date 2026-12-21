import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FloatingContactBar } from './components/FloatingContactBar';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { CityMarketPage } from './pages/CityMarketPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { ComparePage } from './pages/ComparePage';
import { SellPropertyPage } from './pages/SellPropertyPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AuthPage } from './pages/AuthPage';
import { AccountPage } from './pages/AccountPage';
import { AgentDashboardPage } from './pages/AgentDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { LegalPage } from './pages/LegalPage';
import { ClientDeskPage } from './pages/ClientDeskPage';
import { BrokersPage } from './pages/BrokersPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const { quotaExceeded, toastMessage, siteContent } = useApp();

  const isAdminRoute = pathname.startsWith('/admin');
  const isAdminLoginRoute = pathname === '/admin/login';

  // Record session-deduplicated public website traffic analytics on non-admin routes
  useEffect(() => {
    if (isAdminRoute) return;
    const KEY = 'aurelia_visitor_sid_v1';
    const SENT_KEY = 'aurelia_visitor_hit_logged_v1';
    try {
      let sid = sessionStorage.getItem(KEY);
      if (!sid) {
        sid =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem(KEY, sid);
      }
      if (sessionStorage.getItem(SENT_KEY) === '1') return;
      sessionStorage.setItem(SENT_KEY, '1');
      void fetch('/api/analytics/hit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sid, path: pathname }),
      }).catch(() => undefined);
    } catch {
      // ignore storage errors
    }
  }, [isAdminRoute, pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#171717]">
      <OfflineIndicator />

      {!isAdminRoute && siteContent.announcementActive && siteContent.announcementText && (
        <div className="bg-[#171717] text-[#C6A66B] border-b border-[#C6A66B]/30 px-4 py-2 text-xs text-center tracking-wide">
          {siteContent.announcementText}
        </div>
      )}

      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {!isAdminLoginRoute && <Navbar />}
      <ScrollToTop />

      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/buy" element={<MarketplacePage defaultMode="buy" />} />
          <Route path="/rent" element={<MarketplacePage defaultMode="rent" />} />
          <Route path="/properties" element={<MarketplacePage defaultMode="all" />} />
          <Route path="/city/:slug" element={<CityMarketPage />} />
          <Route path="/property/:id" element={<PropertyDetailPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/sell" element={<SellPropertyPage />} />
          <Route path="/requirements" element={<ClientDeskPage defaultTab="requirements" />} />
          <Route path="/office-visitors" element={<ClientDeskPage defaultTab="visitors" />} />
          <Route path="/brokers" element={<BrokersPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy-policy" element={<LegalPage mode="privacy" />} />
          <Route path="/terms" element={<LegalPage mode="terms" />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/agent" element={<AgentDashboardPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>

      {!isAdminLoginRoute && (
        <div className="pb-14 md:pb-0">
          <Footer />
        </div>
      )}

      {!isAdminRoute && <FloatingContactBar />}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-24 right-5 z-50 bg-[#171717] text-[#F8F6F1] border border-[#C6A66B]/40 px-5 py-3 text-sm shadow-xl max-w-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <AppShell />
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
