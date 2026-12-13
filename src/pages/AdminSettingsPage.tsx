import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Save, ShieldAlert } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { giftDataService } from '../services/giftDataService';
import type { AdminSettings } from '../types/christmas';

export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    void giftDataService
      .getSettings()
      .then(setSettings)
      .catch(() => {
        setSettings({
          brandName: 'VICTORIA SMITH',
          campaignHeadline: "Santa's Mystery Gift Box",
          defaultExpiryDays: 30,
        });
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedMsg(null);
    setSaveError(null);
    setAuthError(null);
    try {
      const updated = await giftDataService.updateSettings(settings);
      setSettings(updated);
      setSavedMsg(
        giftDataService.isDemoMode
          ? 'Settings saved to local demo store.'
          : 'Settings saved to Firestore.'
      );
    } catch (err) {
      if (
        err &&
        typeof err === 'object' &&
        ((err as { name?: string }).name === 'AdminAuthorizationError' ||
          String((err as { code?: string }).code || '').includes('permission-denied'))
      ) {
        setAuthError('You are not an authorized admin');
      } else {
        setSaveError(
          err instanceof Error ? err.message : 'Unable to save preferences right now.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    await giftDataService.resetDemoStore();
    const fresh = await giftDataService.getSettings();
    setSettings(fresh);
    setConfirmReset(false);
    setSavedMsg('Demo store reset to initial 5 rewards and sample links.');
  };

  return (
    <AdminLayout title="Settings" authError={authError}>
      <div className="max-w-2xl space-y-6">
        <section className="rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0D1F3A]/96 via-[#081427]/98 to-[#050D1A]/99 p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
          <h2 className="font-display text-base sm:text-lg font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent">
            Brand &amp; Campaign Preferences
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#C9D8E8]/80">
            Manage Victoria Smith holiday display defaults.
          </p>

          {settings && (
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium tracking-wide text-[#C9D8E8] mb-1">
                  Brand Display Name
                </label>
                <input
                  type="text"
                  value={settings.brandName}
                  onChange={(e) =>
                    setSettings((s) => (s ? { ...s, brandName: e.target.value } : s))
                  }
                  className="w-full rounded-xl border border-[#E9D29A]/28 bg-[#040B16]/95 px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium tracking-wide text-[#C9D8E8] mb-1">
                  Campaign Headline
                </label>
                <input
                  type="text"
                  value={settings.campaignHeadline}
                  onChange={(e) =>
                    setSettings((s) => (s ? { ...s, campaignHeadline: e.target.value } : s))
                  }
                  className="w-full rounded-xl border border-[#E9D29A]/28 bg-[#040B16]/95 px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium tracking-wide text-[#C9D8E8] mb-1">
                  Default Link Expiry (Days, 0 = No Expiry)
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={settings.defaultExpiryDays}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSettings((s) =>
                      s
                        ? {
                            ...s,
                            defaultExpiryDays: Number.isFinite(parsed)
                              ? Math.max(0, Math.min(365, Math.floor(parsed)))
                              : 0,
                          }
                        : s
                    );
                  }}
                  className="w-36 rounded-xl border border-[#E9D29A]/28 bg-[#040B16]/95 px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
                />
              </div>

              {saveError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/40 bg-[#450A0A]/80 px-3.5 py-2 text-xs text-rose-100"
                >
                  {saveError}
                </div>
              )}

              {savedMsg && (
                <div className="inline-flex items-center gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{savedMsg}</span>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#FFF8E4]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-5 py-2.5 text-sm font-bold text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_24px_rgba(233,210,154,0.25)] hover:brightness-105 transition-all cursor-pointer disabled:opacity-60"
                >
                  <Save className="h-4 w-4 text-[#6F1418]" aria-hidden="true" />
                  {saving ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Backend Mode Status */}
        <section className="rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0D1F3A]/96 via-[#081427]/98 to-[#050D1A]/99 p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-[#E9D29A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold tracking-wide text-[#FFF4D6]">
                {giftDataService.isDemoMode ? 'Demo Mode Data Service' : 'Firebase Cloud Firestore'}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#C9D8E8]/85 leading-relaxed">
                {giftDataService.isDemoMode ? (
                  <>
                    This workspace runs against the isolated local demo data service with SHA-256 token hashing and one-time claim locking.
                  </>
                ) : (
                  <>
                    Connected to Firebase project <code className="font-mono-tabular text-[#A8DDF5]">victoria-santa-mystery</code> with SHA-256 hashed gift link IDs, transactional claiming, and Firebase Authentication.
                  </>
                )}
              </p>

              {giftDataService.isDemoMode && (
                <div className="mt-4">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#A8DDF5]/30 bg-[#102B4C] px-4 py-2 text-xs font-semibold text-[#F8FCFF] hover:border-[#E9D29A]/60 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset Demo Data Store
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleResetDemo()}
                        className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-xl border border-[#A8DDF5]/25 px-4 py-2 text-xs font-medium text-[#C9D8E8] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
