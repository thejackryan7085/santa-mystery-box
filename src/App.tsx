import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { GiftClaimPage } from './pages/GiftClaimPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminRewardsPage } from './pages/AdminRewardsPage';
import { AdminLinksPage } from './pages/AdminLinksPage';
import { AdminCampaignsPage } from './pages/AdminCampaignsPage';
import { AdminClaimsPage } from './pages/AdminClaimsPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { giftDataService } from './services/giftDataService';

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (!giftDataService.isAdminAuthenticated()) {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
};

export function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}

export default App;
