import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { RewardArtBadge } from '../components/RewardArtBadge';
import { giftDataService, isPermissionError } from '../services/giftDataService';
import type { Reward } from '../types/christmas';

interface RewardFormState {
  id?: string;
  title: string;
  description: string;
  imageKey: Reward['imageKey'];
  maxQuantity: number;
  enabled: boolean;
}

const DEFAULT_FORM: RewardFormState = {
  title: '',
  description: '',
  imageKey: 'winter-wonderland',
  maxQuantity: 50,
  enabled: true,
};

export const AdminRewardsPage: React.FC = () => {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RewardFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const loadRewards = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const data = await giftDataService.listRewards();
      setRewards(data);
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRewards();
  }, [loadRewards]);

  const openCreateModal = () => {
    setForm(DEFAULT_FORM);
    setModalOpen(true);
  };

  const openEditModal = (reward: Reward) => {
    setForm({
      id: reward.id,
      title: reward.title,
      description: reward.description,
      imageKey: reward.imageKey,
      maxQuantity: reward.maxQuantity,
      enabled: reward.enabled,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const maxQ = Math.max(0, Number(form.maxQuantity) || 0);
      await giftDataService.saveReward({
        id: form.id,
        title: form.title.trim(),
        description: form.description.trim(),
        imageKey: form.imageKey,
        maxQuantity: maxQ,
        remainingQuantity: maxQ,
        enabled: form.enabled,
      });
      setModalOpen(false);
      await loadRewards();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
        setModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (reward: Reward) => {
    try {
      await giftDataService.toggleReward(reward.id, !reward.enabled);
      await loadRewards();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await giftDataService.deleteReward(id);
      await loadRewards();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    }
  };

  return (
    <AdminLayout title="Rewards" authError={authError}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#FBF0D0] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
            Holiday Reward Catalog
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#C9D8E8]/80">
            Configure Christmas gifts and inventory limits. Rewards are pre-assigned when generating gift links.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl border border-[#FFF5D6]/50 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-4 py-2.5 text-sm font-bold text-[#071426] shadow-[0_8px_20px_rgba(233,210,154,0.22)] hover:scale-[1.01] transition-transform cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Reward
        </button>
      </div>

      {loading ? (
        <div className="space-y-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl border border-[#E9D29A]/25 bg-[#0E1E38] animate-pulse"
            />
          ))}
        </div>
      ) : rewards.length === 0 ? (
        <div className="rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0E1E38]/95 to-[#081326]/98 p-12 text-center shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          <p className="text-base font-semibold text-[#FBF0D0]">No rewards configured yet</p>
          <p className="mt-1 text-sm text-[#C9D8E8]/75">
            Add at least one Christmas reward so you can pre-assign it when generating gift links.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-2.5 text-sm font-bold text-[#071426] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create First Reward
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {rewards.map((reward) => {
            const remaining =
              reward.maxQuantity === 0
                ? null
                : Math.max(0, reward.maxQuantity - reward.claimedCount);

            return (
              <div
                key={reward.id}
                className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-b from-[#0D213E]/95 to-[#08162A]/95 p-5 shadow-[0_10px_28px_rgba(0,0,0,0.3)] transition-colors ${
                  reward.enabled
                    ? 'border-[#E9D29A]/25 hover:border-[#E9D29A]/45'
                    : 'border-[#A8DDF5]/10 opacity-65'
                }`}
              >
                <div className="flex items-start gap-4">
                  <RewardArtBadge imageKey={reward.imageKey} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#F8FCFF] truncate">
                        {reward.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => void handleToggle(reward)}
                        aria-pressed={reward.enabled}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                          reward.enabled
                            ? 'border-emerald-400/40 bg-[#14532D]/55 text-emerald-200'
                            : 'border-[#7F1D1D]/50 bg-[#7F1D1D]/25 text-rose-200'
                        }`}
                      >
                        {reward.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#C9D8E8]/85 line-clamp-2">
                      {reward.description}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E9D29A]/12 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#C9D8E8]">
                    <div>
                      <span className="text-[#C9D8E8]/70">Inventory: </span>
                      {remaining === null ? (
                        <span className="font-mono-tabular font-semibold text-[#E9D29A]">
                          Unlimited ({reward.claimedCount} claimed)
                        </span>
                      ) : (
                        <span className="font-mono-tabular font-semibold text-[#F8FCFF]">
                          {remaining} / {reward.maxQuantity} left ({reward.claimedCount} claimed)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(reward)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D29A]/30 bg-[#102B4C] px-3 py-1.5 text-xs font-medium text-[#F8FCFF] hover:border-[#E9D29A]/60 hover:text-[#E9D29A] cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(reward.id)}
                      aria-label={`Delete ${reward.title}`}
                      className="inline-flex items-center justify-center rounded-lg border border-[#991B1B]/50 bg-[#7F1D1D]/25 p-1.5 text-rose-200 hover:bg-[#991B1B]/45 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#E9D29A]/35 bg-[#0B1D36] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E9D29A]/15 pb-4">
              <h3 className="font-display text-lg font-bold text-[#FBF0D0]">
                {form.id ? 'Edit Reward' : 'Add Christmas Reward'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#C9D8E8] hover:bg-[#102B4C] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                  Reward Title
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Winter Wonderland Gift Box"
                  className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe this festive non-monetary surprise..."
                  className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                  Max Quantity (0 = Unlimited)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={form.maxQuantity}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      maxQuantity: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#F8FCFF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                  className="h-4 w-4 accent-[#E9D29A]"
                />
                Reward Enabled
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E9D29A]/15">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#A8DDF5]/25 px-4 py-2 text-sm font-medium text-[#C9D8E8] hover:text-[#F8FCFF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-2 text-sm font-bold text-[#071426] hover:brightness-105 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Reward'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
