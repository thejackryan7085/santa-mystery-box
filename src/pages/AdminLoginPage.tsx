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

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    const res = await giftDataService.loginAdminWithGoogle();
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Google sign-in failed.');
      return;
    }
    navigate('/admin/dashboard');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#071426] text-[#F8FCFF] flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_15%,#143861_0%,#0B1E38_42%,#071426_75%)]"
      />
      <SnowfallCanvas density={48} withGoldSparkles className="fixed z-0 opacity-70" />

      <FestiveGarland className="relative z-20 shrink-0" />

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="relative w-full max-w-md rounded-3xl border border-[#E9D29A]/30 bg-gradient-to-b from-[#0E2442]/95 via-[#0B1D36]/95 to-[#071426]/98 p-7 sm:p-9 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
          <div className="pointer-events-none absolute top-4 left-5 opacity-75">
            <ChristmasTreeMotif className="h-9 w-7" />
          </div>
          <div className="pointer-events-none absolute top-4 right-5 opacity-75">
            <ChristmasTreeMotif className="h-9 w-7" />
          </div>

          <div className="flex flex-col items-center text-center">
            <VictoriaCrownLogo centered className="mb-4" />
            <div className="mb-2 inline-flex items-center rounded-md border border-[#E9D29A]/40 bg-gradient-to-r from-[#7F1D1D]/85 via-[#991B1B]/85 to-[#7F1D1D]/85 px-3 py-1">
              <span className="font-display text-[11px] font-semibold tracking-[0.16em] text-[#FBF0D0]">
                CHRISTMAS PORTAL
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#FBF0D0]">
              Admin Console
            </h1>
            <p className="mt-1.5 text-sm text-[#C9D8E8]">
              Authorized Victoria Smith administrators only.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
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
                className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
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
                className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/40 bg-[#7F1D1D]/25 px-4 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#FFF5D6]/50 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-3.5 text-sm font-bold text-[#071426] shadow-lg transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Signing In...' : 'Sign In with Email'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#E9D29A]/20" />
            <span className="text-xs text-[#C9D8E8]/60">or</span>
            <span className="h-px flex-1 bg-[#E9D29A]/20" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#E9D29A]/30 bg-gradient-to-r from-[#14532D]/40 via-[#102B4C] to-[#14532D]/40 px-5 py-3 text-sm font-semibold text-[#F8FCFF] hover:border-[#E9D29A]/65 hover:text-[#E9D29A] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            Sign In with Google
          </button>

          <div className="mt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#C9D8E8] hover:text-[#E9D29A] transition-colors"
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
