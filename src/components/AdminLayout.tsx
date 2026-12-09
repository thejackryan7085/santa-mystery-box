import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Clock, ExternalLink, LogOut } from 'lucide-react';
import { getVictoriaLogoUrl } from './VictoriaCrownLogo';
import { ChristmasTreeMotif, FestiveGarland } from './FestiveGarland';
import { SnowfallCanvas } from './SnowfallCanvas';
import { useAdminTimezone } from '../contexts/AdminTimezoneContext';
import { giftDataService } from '../services/giftDataService';
import { ADMIN_TIMEZONES, formatLiveClockParts } from '../utils/dateTime';

interface AdminLayoutProps {
  title?: string;
  authError?: string | null;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { to: '/admin/dashboard', label: 'Overview' },
  { to: '/admin/links', label: 'Gift Links' },
  { to: '/admin/rewards', label: 'Rewards' },
  { to: '/admin/campaigns', label: 'Campaigns' },
  { to: '/admin/claims', label: 'Claims' },
  { to: '/admin/settings', label: 'Settings' },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({ authError, children }) => {
  const navigate = useNavigate();
  const { timeZone, setTimeZone } = useAdminTimezone();
  const [now, setNow] = useState<Date>(() => new Date());
  const [logoError, setLogoError] = useState(false);

  const adminEmail = giftDataService.getAdminEmail() || 'admin@victoriasmith.com';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    await giftDataService.logoutAdmin();
    navigate('/admin');
  };

  const clock = formatLiveClockParts(now, timeZone);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#071426] text-[#F8FCFF] flex flex-col">
      {/* Midnight Christmas Sky & Festive Glow Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#132F54_0%,#09182D_45%,#071426_100%)]" />
        <div
          className="absolute -top-24 left-1/4 h-72 w-72 rounded-full blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, rgba(153,27,27,0.55) 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/3 right-0 h-80 w-80 rounded-full blur-3xl opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(22,101,52,0.5) 0%, transparent 70%)' }}
        />
      </div>

      {/* Subtle Snowfall Behind Admin Cards */}
      <SnowfallCanvas density={32} withGoldSparkles={false} className="fixed z-0 opacity-50" />

      {/* Top Evergreen Garland & Lights Trim */}
      <FestiveGarland className="relative z-30 shrink-0 bg-[#071426]/85" />

      {/* Mobile-First Single-Column Stacked Cards Container */}
      <main className="relative z-10 w-full max-w-2xl mx-auto px-4 py-5 sm:py-7 space-y-5 flex-1">
        {/* CARD 1 — Header */}
        <header className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0E1E38]/95 to-[#081326]/98 px-4 py-4 sm:px-6 sm:py-5 shadow-[0_14px_40px_rgba(0,0,0,0.5)]">
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-xl border border-[#E9D29A]/55 bg-[#050A14] shadow-[0_0_16px_rgba(233,210,154,0.22)] flex items-center justify-center">
                {!logoError ? (
                  <img
                    src={getVictoriaLogoUrl()}
                    alt="Victoria Smith Logo"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-full w-full object-cover object-[50%_25%]"
                    draggable={false}
                  />
                ) : (
                  <ChristmasTreeMotif className="h-9 w-8" />
                )}
              </div>

              <div className="min-w-0">
                <h1 className="font-display text-sm sm:text-lg font-bold tracking-wider text-[#F8FCFF] truncate">
                  VICTORIA SMITH ADMIN
                </h1>
                <div className="mt-1 flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-medium text-emerald-300 truncate">
                    Admin: {adminEmail}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#991B1B]/80 bg-gradient-to-b from-[#7F1D1D] to-[#450A0A] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#FEE2E2] shadow-md hover:brightness-115 transition-all cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 hidden sm:inline" aria-hidden="true" />
              Logout
            </button>
          </div>
        </header>

        {/* LIVE INTERNATIONAL CLOCK CARD */}
        <section
          aria-label="Live international clock"
          className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0E1E38]/95 to-[#081326]/98 p-4 sm:p-6 shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
        >
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E9D29A]/45 bg-[#071426] text-[#E9D29A]">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold tracking-[0.14em] text-[#E9D29A]">
                  LIVE INTERNATIONAL CLOCK
                </span>
                <span className="rounded-md border border-[#E9D29A]/45 bg-[#E9D29A]/15 px-2 py-0.5 text-[11px] font-bold text-[#FBF0D0]">
                  {clock.zoneLabel}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono-tabular text-xl sm:text-2xl font-bold tracking-wide text-[#F8FCFF]">
                  {clock.time}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#C9D8E8]">
                  {clock.dateStr}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="admin-timezone-select"
              className="block text-[11px] font-semibold tracking-[0.12em] text-[#E9D29A] mb-1.5"
            >
              SELECT TIME ZONE
            </label>
            <select
              id="admin-timezone-select"
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="w-full rounded-xl border border-[#E9D29A]/35 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none cursor-pointer"
            >
              {ADMIN_TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Compact Single-Row Admin Route Navigation */}
        <nav
          aria-label="Admin sections"
          className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-[#E9D29A]/25 bg-[#0A182E]/90 p-1.5"
        >
          <div className="flex flex-wrap items-center gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#7F1D1D]/80 via-[#991B1B]/75 to-[#14532D]/70 text-[#FBF0D0] border border-[#E9D29A]/45'
                      : 'text-[#C9D8E8]/80 hover:text-[#F8FCFF] hover:bg-[#102B4C]/50 border border-transparent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#E9D29A] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Storefront</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </nav>

        {/* Main Card Stack */}
        {authError ? (
          <div className="rounded-2xl border border-[#991B1B]/60 bg-[#0B1D36]/95 p-7 text-center shadow-2xl">
            <p className="font-display text-lg font-bold text-rose-300">{authError}</p>
            <p className="mt-2 text-xs sm:text-sm text-[#C9D8E8]">
              Signed in as <span className="font-mono-tabular text-[#F8FCFF]">{adminEmail}</span>.
              Please sign in with an authorized Victoria Smith admin account.
            </p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-2.5 text-xs font-bold text-[#071426] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out &amp; Switch Account
            </button>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
};
