import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminConfirmModal } from '../components/AdminConfirmModal';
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
  const [pendingDeleteReward, setPendingDeleteReward] = useState<Reward | null>(null);
  const [deletingReward, setDeletingReward] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const handleConfirmDelete = async () => {
    if (!pendingDeleteReward) return;
    setDeletingReward(true);
    setDeleteError(null);
    try {
      await giftDataService.deleteReward(pendingDeleteReward.id);
      setPendingDeleteReward(null);
      await loadRewards();
    } catch (err) {
      if (isPermissionError(err)) {
        setPendingDeleteReward(null);
        setAuthError('You are not an authorized admin');
      } else {
        setDeleteError(
          err instanceof Error ? err.message : 'Unable to delete this reward right now.'
        );
      }
    } finally {
      setDeletingReward(false);
    }
  };

  return (
    <AdminLayout title="Rewards" authError={authError}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent flex items-center gap-2">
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
          className="inline-flex items-center gap-2 rounded-xl border border-[#FFF8E4]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-4 py-2.5 text-sm font-bold text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_24px_rgba(233,210,154,0.25)] hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4 text-[#6F1418]" aria-hidden="true" />
          Add Reward
        </button>
      </div>

      {loading ? (
        <div className="space-y-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl border border-[#E9D29A]/25 bg-[#0D1F3A] animate-pulse"
            />
          ))}
        </div>
      ) : rewards.length === 0 ? (
        <div className="rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0A192F]/96 to-[#030812]/99 p-12 text-center shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
          <p className="text-base font-semibold text-[#FFF4D6]">No rewards configured yet</p>
          <p className="mt-1 text-sm text-[#C9D8E8]/75">
            Add at least one Christmas reward so you can pre-assign it when generating gift links.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#FFF8E4]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-5 py-2.5 text-sm font-bold text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] cursor-pointer"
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
                className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 p-5 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_14px_38px_rgba(2,6,14,0.55)] transition-colors duration-200 ${
                  reward.enabled
                    ? 'border-[#E9D29A]/35 hover:border-[#E9D29A]/55'
                    : 'border-[#A8DDF5]/12 opacity-65'
                }`}
              >
                <div className="flex items-start gap-4">
                  <RewardArtBadge imageKey={reward.imageKey} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold tracking-wide text-[#F8FCFF] truncate">
                        {reward.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => void handleToggle(reward)}
                        aria-pressed={reward.enabled}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          reward.enabled
                            ? 'border-emerald-400/40 bg-[#0E3F24]/65 text-emerald-200'
                            : 'border-[#7F1D1D]/50 bg-[#6D1318]/35 text-rose-200'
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

                <div className="mt-5 pt-4 border-t border-[#E9D29A]/14 flex flex-wrap items-center justify-between gap-4">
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D29A]/35 bg-[#0D213D] px-3 py-1.5 text-xs font-medium text-[#FFF4D6] hover:border-[#E9D29A]/65 transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setPendingDeleteReward(reward);
                      }}
                      aria-label={`Delete ${reward.title}`}
                      className="inline-flex items-center justify-center rounded-lg border border-[#991B1B]/55 bg-[#6D1318]/35 p-1.5 text-rose-200 hover:bg-[#991B1B]/55 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <p className="pt-1 text-right text-[11px] text-[#C9D8E8]/65">
            Showing latest 300
          </p>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0A192F] to-[#030812] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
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

      <AdminConfirmModal
        open={Boolean(pendingDeleteReward)}
        title="Delete Christmas Reward"
        description={`Are you sure you want to delete "${
          pendingDeleteReward?.title || 'this reward'
        }"? Rewards referenced by existing gift links are protected and cannot be deleted.`}
        confirmLabel="Delete Reward"
        errorMessage={deleteError}
        loading={deletingReward}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deletingReward) {
            setPendingDeleteReward(null);
            setDeleteError(null);
          }
        }}
      />
    </AdminLayout>
  );
};
