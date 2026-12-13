import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { VictoriaCrownLogo } from '../components/VictoriaCrownLogo';
import { ChristmasTreeMotif, FestiveGarland } from '../components/FestiveGarland';
import { SnowfallCanvas } from '../components/SnowfallCanvas';
import { giftDataService } from '../services/giftDataService';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = giftDataService.onAuthChange((user) => {
      if (user) {
        navigate('/admin/dashboard', { replace: true });
      }
    });
    return unsubscribe;
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await giftDataService.loginAdmin(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      return;
    }
    navigate('/admin/dashboard');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#040B16] text-[#F8FCFF] flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_15%,#11325A_0%,#081931_44%,#040B16_80%)]"
      />
      <SnowfallCanvas density={45} withGoldSparkles className="fixed z-0 opacity-65" />

      <FestiveGarland className="relative z-20 shrink-0" />

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="relative w-full max-w-md rounded-3xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0D213D]/96 via-[#081529]/98 to-[#040B16]/99 p-7 sm:p-9 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,248,225,0.14),0_26px_80px_rgba(2,6,14,0.75)]">
          <div className="pointer-events-none absolute top-4 left-5 opacity-75">
            <ChristmasTreeMotif className="h-9 w-7" />
          </div>
          <div className="pointer-events-none absolute top-4 right-5 opacity-75">
            <ChristmasTreeMotif className="h-9 w-7" />
          </div>

          <div className="flex flex-col items-center text-center">
            <VictoriaCrownLogo centered className="mb-4" />
            <div className="mb-2.5 inline-flex items-center rounded-md border border-[#E9D29A]/45 bg-gradient-to-r from-[#6D1318]/90 via-[#8E1B20]/90 to-[#6D1318]/90 px-3 py-1 shadow-[inset_0_1px_0_rgba(255,245,214,0.18)]">
              <span className="font-display text-[11px] font-semibold tracking-[0.2em] text-[#FFF4D6]">
                CHRISTMAS PORTAL
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF9E6] via-[#ECD396] to-[#C29644] bg-clip-text text-transparent">
              Admin Console
            </h1>
            <p className="mt-1.5 text-sm text-[#C9D8E8]/90">
              Authorized Victoria Smith administrators only.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium tracking-wide text-[#C9D8E8] mb-1.5">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@victoriasmith.com"
                className="w-full rounded-xl border border-[#E9D29A]/30 bg-[#040B16]/95 px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium tracking-wide text-[#C9D8E8] mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#E9D29A]/30 bg-[#040B16]/95 px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/40 bg-[#7F1D1D]/25 px-4 py-2.5 text-xs text-rose-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#FFF8E4]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-5 py-3.5 text-sm font-bold tracking-[0.06em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_12px_32px_rgba(233,210,154,0.28)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.01] hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              <Lock className="h-4 w-4 text-[#6F1418]" aria-hidden="true" />
              {submitting ? 'Signing In...' : 'Sign In with Email'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs tracking-wide text-[#C9D8E8] hover:text-[#F6E6BE] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Customer Homepage
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
