import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Save, ShieldAlert } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { giftDataService } from '../services/giftDataService';
import type { AdminSettings } from '../types/christmas';

export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    void giftDataService.getSettings().then(setSettings);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedMsg(null);
    const updated = await giftDataService.updateSettings(settings);
    setSettings(updated);
    setSaving(false);
    setSavedMsg('Settings saved to local demo store.');
  };

  const handleResetDemo = async () => {
    await giftDataService.resetDemoStore();
    const fresh = await giftDataService.getSettings();
    setSettings(fresh);
    setConfirmReset(false);
    setSavedMsg('Demo store reset to initial 5 rewards and sample links.');
  };

  return (
    <AdminLayout title="Settings">
      <div className="max-w-2xl space-y-6">
        <section className="rounded-2xl border border-[#E9D29A]/22 bg-gradient-to-b from-[#0D213D]/95 to-[#08162A]/95 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)]">
          <h2 className="font-display text-base sm:text-lg font-bold text-[#FBF0D0]">
            Brand &amp; Campaign Preferences
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#C9D8E8]/80">
            Manage Victoria Smith holiday display defaults.
          </p>

          {settings && (
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                  Brand Display Name
                </label>
                <input
                  type="text"
                  value={settings.brandName}
                  onChange={(e) =>
                    setSettings((s) => (s ? { ...s, brandName: e.target.value } : s))
                  }
                  className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                  Campaign Headline
                </label>
                <input
                  type="text"
                  value={settings.campaignHeadline}
                  onChange={(e) =>
                    setSettings((s) => (s ? { ...s, campaignHeadline: e.target.value } : s))
                  }
                  className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                  Default Link Expiry (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={settings.defaultExpiryDays}
                  onChange={(e) =>
                    setSettings((s) =>
                      s ? { ...s, defaultExpiryDays: Number(e.target.value) || 30 } : s
                    )
                  }
                  className="w-36 rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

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
                  className="inline-flex items-center gap-2 rounded-xl border border-[#FFF5D6]/50 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-2.5 text-sm font-bold text-[#071426] hover:brightness-105 cursor-pointer disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {saving ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Backend Mode Status */}
        <section className="rounded-2xl border border-[#E9D29A]/25 bg-gradient-to-b from-[#0D213D]/95 to-[#08162A]/95 p-6">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-[#E9D29A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold text-[#FBF0D0]">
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
