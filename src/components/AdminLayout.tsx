import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  CheckSquare,
  ChevronDown,
  ExternalLink,
  Gift,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { VictoriaCrownLogo } from './VictoriaCrownLogo';
import { giftDataService } from '../services/giftDataService';

interface AdminLayoutProps {
  title: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/rewards', label: 'Rewards', icon: Gift },
  { to: '/admin/links', label: 'Gift Links', icon: Link2 },
  { to: '/admin/campaigns', label: 'Campaigns', icon: Award },
  { to: '/admin/claims', label: 'Claims', icon: CheckSquare },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({ title, children }) => {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const adminEmail = giftDataService.getAdminEmail() || 'admin@victoriasmith.demo';

  const handleLogout = () => {
    giftDataService.logoutAdmin();
    navigate('/admin');
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#071426] text-[#F8FCFF] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#A8DDF5]/12 bg-[#061121]">
        <div className="flex h-20 items-center px-6 border-b border-[#A8DDF5]/10">
          <Link to="/admin/dashboard" className="focus-visible:outline-none">
            <VictoriaCrownLogo compact />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Admin sidebar">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#102B4C] text-[#F8FCFF] border border-[#A8DDF5]/20 shadow-[0_4px_16px_rgba(7,20,38,0.45)]'
                    : 'text-[#C9D8E8]/80 hover:bg-[#102B4C]/45 hover:text-[#F8FCFF] border border-transparent'
                }`
              }
            >
              <Icon className="h-4 w-4 text-[#A8DDF5] shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#A8DDF5]/10 p-4">
          <Link
            to="/"
            className="flex items-center justify-between rounded-xl border border-[#A8DDF5]/20 bg-[#0B1D36] px-4 py-2.5 text-xs font-medium text-[#C9D8E8] hover:border-[#E9D29A]/50 hover:text-[#E9D29A] transition-colors"
          >
            <span>Customer Homepage</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-[#A8DDF5]/15 bg-[#061121]">
            <div className="flex h-16 items-center justify-between px-5 border-b border-[#A8DDF5]/10">
              <VictoriaCrownLogo compact />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-[#C9D8E8] hover:bg-[#102B4C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#102B4C] text-[#F8FCFF] border border-[#A8DDF5]/20'
                        : 'text-[#C9D8E8]/80 hover:bg-[#102B4C]/45 hover:text-[#F8FCFF]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 text-[#A8DDF5]" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-[#A8DDF5]/10 p-4">
              <Link
                to="/"
                className="flex items-center justify-between rounded-xl border border-[#A8DDF5]/20 bg-[#0B1D36] px-4 py-2.5 text-xs font-medium text-[#C9D8E8]"
              >
                <span>Customer Homepage</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col min-w-0 w-full overflow-x-hidden">
        {/* Top Bar */}
        <header className="flex h-16 sm:h-20 items-center justify-between gap-3 border-b border-[#A8DDF5]/12 bg-[#071426]/95 px-4 sm:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden shrink-0 rounded-lg border border-[#A8DDF5]/20 bg-[#102B4C]/60 p-2 text-[#F8FCFF]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-sans text-lg sm:text-xl font-semibold text-[#F8FCFF] truncate">
              {title}
            </h1>
          </div>

          {/* Right Admin Menu */}
          <div className="relative flex items-center gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-[#A8DDF5]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#E9D29A]" aria-hidden="true" />
              Demo Mode Store
            </span>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-full border border-[#A8DDF5]/25 bg-[#102B4C]/70 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-[#F8FCFF] hover:border-[#E9D29A]/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#071426] text-xs font-semibold text-[#E9D29A] border border-[#E9D29A]/35">
                A
              </span>
              <span>Admin</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#C9D8E8]" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-[#A8DDF5]/20 bg-[#0B1D36] p-2 shadow-2xl">
                <div className="border-b border-[#A8DDF5]/10 px-3 py-2.5">
                  <p className="text-xs font-medium text-[#F8FCFF] truncate">{adminEmail}</p>
                  <p className="text-[11px] text-[#A8DDF5]">Local Demo Admin Session</p>
                </div>
                <Link
                  to="/admin/settings"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#C9D8E8] hover:bg-[#102B4C] hover:text-[#F8FCFF]"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  Settings & Demo Reset
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
