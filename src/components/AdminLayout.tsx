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
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#030812] text-[#F8FCFF] flex flex-col">
      {/* Obsidian-Midnight Christmas Sky & Festive Glow Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#0C213D_0%,#050E1E_48%,#02060F_100%)]" />
        <div
          className="absolute -top-24 left-1/4 h-72 w-72 rounded-full blur-3xl opacity-22"
          style={{ background: 'radial-gradient(circle, rgba(142,27,32,0.5) 0%, transparent 72%)' }}
        />
        <div
          className="absolute top-1/3 right-0 h-80 w-80 rounded-full blur-3xl opacity-16"
          style={{ background: 'radial-gradient(circle, rgba(20,83,45,0.45) 0%, transparent 72%)' }}
        />
      </div>

      {/* Subtle Snowfall Behind Admin Cards */}
      <SnowfallCanvas density={30} withGoldSparkles={false} className="fixed z-0 opacity-45" />

      {/* Top Evergreen Garland & Lights Trim */}
      <FestiveGarland className="relative z-30 shrink-0 bg-[#030812]/95" />

      {/* Mobile-First Single-Column Stacked Cards Container */}
      <main className="relative z-10 w-full max-w-2xl mx-auto px-4 py-6 sm:py-8 space-y-5.5 flex-1">
        {/* CARD 1 — Header */}
        <header className="rounded-2xl border border-[#E9D29A]/50 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 px-4 py-4 sm:px-6 sm:py-5 shadow-[inset_0_1px_0_rgba(255,245,214,0.14),0_20px_52px_rgba(1,4,10,0.75)]">
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-xl border border-[#E9D29A]/60 bg-[#030812] shadow-[inset_0_1px_0_rgba(255,248,225,0.2),0_0_18px_rgba(233,210,154,0.2)] flex items-center justify-center">
                {!logoError ? (
                  <img
                    src={getVictoriaLogoUrl()}
                    alt="Victoria Smith Logo"
                    width={56}
                    height={56}
                    decoding="async"
                    loading="lazy"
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
                <h1 className="font-display text-sm sm:text-lg font-bold tracking-[0.12em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent truncate">
                  VICTORIA SMITH ADMIN
                </h1>
                <div className="mt-1 flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-medium text-emerald-300/95 truncate">
                    Admin: {adminEmail}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#991B1B]/80 bg-gradient-to-b from-[#8A1C22] to-[#4A0A0D] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#FEE2E2] shadow-[inset_0_1px_0_rgba(255,215,215,0.18),0_6px_18px_rgba(69,10,10,0.45)] hover:brightness-115 transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 hidden sm:inline" aria-hidden="true" />
              Logout
            </button>
          </div>
        </header>

        {/* LIVE INTERNATIONAL CLOCK CARD */}
        <section
          aria-label="Live international clock"
          className="rounded-2xl border border-[#E9D29A]/50 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 p-4 sm:p-6 shadow-[inset_0_1px_0_rgba(255,245,214,0.14),0_20px_52px_rgba(1,4,10,0.75)]"
        >
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E9D29A]/45 bg-[#030812] text-[#E9D29A] shadow-[inset_0_1px_0_rgba(255,248,225,0.1)]">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] text-[#E9D29A]/90">
                  LIVE INTERNATIONAL CLOCK
                </span>
                <span className="rounded-md border border-[#E9D29A]/45 bg-[#E9D29A]/12 px-2 py-0.5 text-[11px] font-bold text-[#FFF4D6]">
                  {clock.zoneLabel}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono-tabular text-xl sm:text-2xl font-bold tracking-wide text-[#F8FCFF]">
                  {clock.time}
                </span>
                <span className="text-xs sm:text-sm font-medium text-[#C9D8E8]/90">
                  {clock.dateStr}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="admin-timezone-select"
              className="block text-[11px] font-semibold tracking-[0.14em] text-[#E9D29A]/90 mb-1.5"
            >
              SELECT TIME ZONE
            </label>
            <select
              id="admin-timezone-select"
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="w-full rounded-xl border border-[#E9D29A]/35 bg-[#030812]/95 px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200 cursor-pointer"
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
          className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-[#E9D29A]/35 bg-[#040B18]/94 p-1.5 shadow-[inset_0_1px_0_rgba(255,245,214,0.08)]"
        >
          <div className="flex flex-wrap items-center gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#6D1318]/85 via-[#8E1B20]/80 to-[#0E3F24]/75 text-[#FFF4D6] border border-[#E9D29A]/45 shadow-[inset_0_1px_0_rgba(255,246,214,0.18)]'
                      : 'text-[#C9D8E8]/80 hover:text-[#F8FCFF] hover:bg-[#0D213D]/60 border border-transparent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#E9D29A] hover:text-[#FFF4D6] hover:underline whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Storefront</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </nav>

        {/* Main Card Stack */}
        {authError ? (
          <div
            role="alert"
            className="rounded-2xl border border-[#991B1B]/65 bg-gradient-to-b from-[#0A192F]/96 to-[#030812]/99 p-7 text-center shadow-[0_24px_65px_rgba(1,4,10,0.82)]"
          >
            <p className="font-display text-lg font-bold tracking-wide text-rose-300">{authError}</p>
            <p className="mt-2 text-xs sm:text-sm text-[#C9D8E8]">
              Signed in as <span className="font-mono-tabular text-[#F8FCFF]">{adminEmail}</span>.
              Please sign in with an authorized Victoria Smith admin account.
            </p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#FFF6DB]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-5 py-2.5 text-xs font-bold text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] cursor-pointer"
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
