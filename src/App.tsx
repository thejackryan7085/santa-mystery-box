import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { GiftClaimPage } from './pages/GiftClaimPage';
import { giftDataService } from './services/giftDataService';
import { AdminTimezoneProvider } from './contexts/AdminTimezoneContext';

const AdminLoginPage = lazy(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminRewardsPage = lazy(() =>
  import('./pages/AdminRewardsPage').then((m) => ({ default: m.AdminRewardsPage }))
);
const AdminLinksPage = lazy(() =>
  import('./pages/AdminLinksPage').then((m) => ({ default: m.AdminLinksPage }))
);
const AdminCampaignsPage = lazy(() =>
  import('./pages/AdminCampaignsPage').then((m) => ({ default: m.AdminCampaignsPage }))
);
const AdminClaimsPage = lazy(() =>
  import('./pages/AdminClaimsPage').then((m) => ({ default: m.AdminClaimsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

const AdminLoadingSpinner: React.FC = () => (
  <div className="min-h-screen w-full bg-[#030812] text-[#F8FCFF] flex items-center justify-center">
    <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#A8DDF5]/25 border-t-[#E9D29A]" />
  </div>
);

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(() =>
    giftDataService.isAdminAuthenticated()
  );

  useEffect(() => {
    const unsubscribe = giftDataService.onAuthChange((user) => {
      setAuthenticated(Boolean(user));
      setChecking(false);
    });
    return unsubscribe;
  }, []);

  if (checking) {
    return <AdminLoadingSpinner />;
  }

  if (!authenticated) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};

export function App() {
  return (
    <AdminTimezoneProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Suspense fallback={<AdminLoadingSpinner />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/gift" element={<GiftClaimPage />} />
            <Route path="/gift/:token" element={<GiftClaimPage />} />

            <Route path="/admin" element={<AdminLoginPage />} />
            <Route
              path="/admin/dashboard"
              element={
                <RequireAdmin>
                  <AdminDashboardPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/rewards"
              element={
                <RequireAdmin>
                  <AdminRewardsPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/links"
              element={
                <RequireAdmin>
                  <AdminLinksPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/campaigns"
              element={
                <RequireAdmin>
                  <AdminCampaignsPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/claims"
              element={
                <RequireAdmin>
                  <AdminClaimsPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <RequireAdmin>
                  <AdminSettingsPage />
                </RequireAdmin>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AdminTimezoneProvider>
  );
}

export default App;
