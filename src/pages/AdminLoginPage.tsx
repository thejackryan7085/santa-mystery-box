import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { VictoriaCrownLogo } from '../components/VictoriaCrownLogo';
import { SnowfallCanvas } from '../components/SnowfallCanvas';
import { giftDataService } from '../services/giftDataService';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (giftDataService.isAdminAuthenticated()) {
      navigate('/admin/dashboard', { replace: true });
    }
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

  const handleDemoQuickSignIn = async () => {
    setError(null);
    setSubmitting(true);
    await giftDataService.loginAdmin('admin@victoriasmith.demo', 'demo-preview-session');
    setSubmitting(false);
    navigate('/admin/dashboard');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#071426] text-[#F8FCFF] flex flex-col items-center justify-center px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_15%,#102B4C_0%,#071426_65%)]"
      />
      <SnowfallCanvas density={40} withGoldSparkles={false} className="fixed z-0 opacity-60" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#A8DDF5]/20 bg-[#0B1D36]/90 p-7 sm:p-9 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        <div className="flex flex-col items-center text-center">
          <VictoriaCrownLogo centered className="mb-5" />
          <h1 className="font-display text-2xl font-bold text-[#F8FCFF]">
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
              placeholder="Enter password (min 6 characters)"
              className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-3.5 text-sm font-bold text-[#071426] shadow-lg transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        {/* Clear Demo Mode Helper (never pretends to be production auth) */}
        <div className="mt-6 rounded-2xl border border-[#A8DDF5]/20 bg-[#071426]/80 p-4">
          <div className="flex items-start gap-2.5 text-xs text-[#C9D8E8]">
            <ShieldCheck className="h-4 w-4 text-[#A8DDF5] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-[#F8FCFF]">Demo Preview Mode</p>
              <p className="mt-0.5 text-[#C9D8E8]/80 leading-relaxed">
                Public sign-up is disabled. Enter any valid email (6+ char password) or launch a demo session below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDemoQuickSignIn}
            disabled={submitting}
            className="mt-3 w-full rounded-xl border border-[#A8DDF5]/35 bg-[#102B4C] px-4 py-2.5 text-xs font-semibold text-[#A8DDF5] hover:border-[#E9D29A]/60 hover:text-[#E9D29A] transition-colors cursor-pointer"
          >
            Enter Demo Admin Dashboard
          </button>
        </div>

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
  );
};
