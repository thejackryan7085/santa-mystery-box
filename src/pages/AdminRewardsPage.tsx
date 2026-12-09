import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { RewardArtBadge } from '../components/RewardArtBadge';
import { giftDataService } from '../services/giftDataService';
import type { Reward } from '../types/christmas';

interface RewardFormState {
  id?: string;
  title: string;
  description: string;
  imageKey: Reward['imageKey'];
  weight: number;
  maxQuantity: number;
  remainingQuantity: number;
  enabled: boolean;
}

const DEFAULT_FORM: RewardFormState = {
  title: '',
  description: '',
  imageKey: 'winter-wonderland',
  weight: 20,
  maxQuantity: 50,
  remainingQuantity: 50,
  enabled: true,
};

export const AdminRewardsPage: React.FC = () => {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RewardFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const loadRewards = useCallback(async () => {
    setLoading(true);
    const data = await giftDataService.listRewards();
    setRewards(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRewards();
  }, [loadRewards]);

  const totalWeight = rewards
    .filter((r) => r.enabled && r.remainingQuantity > 0)
    .reduce((acc, r) => acc + r.weight, 0);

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
      weight: reward.weight,
      maxQuantity: reward.maxQuantity,
      remainingQuantity: reward.remainingQuantity,
      enabled: reward.enabled,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    await giftDataService.saveReward({
      id: form.id,
      title: form.title.trim(),
      description: form.description.trim(),
      imageKey: form.imageKey,
      weight: Math.max(1, Number(form.weight)),
      maxQuantity: Math.max(1, Number(form.maxQuantity)),
      remainingQuantity: Math.min(
        Math.max(0, Number(form.remainingQuantity)),
        Math.max(1, Number(form.maxQuantity))
      ),
      enabled: form.enabled,
    });
    setSaving(false);
    setModalOpen(false);
    await loadRewards();
  };

  const handleToggle = async (reward: Reward) => {
    await giftDataService.toggleReward(reward.id, !reward.enabled);
    await loadRewards();
  };

  const handleDelete = async (id: string) => {
    await giftDataService.deleteReward(id);
    await loadRewards();
  };

  return (
    <AdminLayout title="Rewards">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-sans text-lg font-semibold text-[#F8FCFF]">
            Holiday Reward Catalog
          </h2>
          <p className="text-xs sm:text-sm text-[#C9D8E8]/80">
            Configure non-monetary Christmas gifts, selection weights, and available inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-4 py-2.5 text-sm font-bold text-[#071426] shadow-md hover:scale-[1.01] transition-transform cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Reward
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-40 rounded-2xl border border-[#A8DDF5]/12 bg-[#0B1D36] animate-pulse"
            />
          ))}
        </div>
      ) : rewards.length === 0 ? (
        <div className="rounded-2xl border border-[#A8DDF5]/15 bg-[#0B1D36] p-12 text-center">
          <p className="text-base font-medium text-[#F8FCFF]">No rewards configured yet</p>
          <p className="mt-1 text-sm text-[#C9D8E8]/75">
            Add at least one Christmas reward so gift links can select a surprise.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E9D29A] px-5 py-2.5 text-sm font-bold text-[#071426] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create First Reward
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {rewards.map((reward) => {
            const pct =
              reward.enabled && reward.remainingQuantity > 0 && totalWeight > 0
                ? Math.round((reward.weight / totalWeight) * 100)
                : 0;
            const stockRatio =
              reward.maxQuantity > 0
                ? Math.round((reward.remainingQuantity / reward.maxQuantity) * 100)
                : 0;

            return (
              <div
                key={reward.id}
                className={`flex flex-col justify-between rounded-2xl border bg-[#0B1D36]/90 p-5 transition-colors ${
                  reward.enabled ? 'border-[#A8DDF5]/18' : 'border-[#A8DDF5]/10 opacity-65'
                }`}
              >
                <div className="flex items-start gap-4">
                  <RewardArtBadge imageKey={reward.imageKey} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-sans text-base font-semibold text-[#F8FCFF] truncate">
                        {reward.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => void handleToggle(reward)}
                        aria-pressed={reward.enabled}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                          reward.enabled
                            ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                            : 'border-[#A8DDF5]/20 bg-[#071426] text-[#C9D8E8]'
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

                {/* Weight & Inventory Bar */}
                <div className="mt-5 pt-4 border-t border-[#A8DDF5]/10 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-5 text-xs text-[#C9D8E8]">
                    <div>
                      <span className="text-[#C9D8E8]/70">Weight: </span>
                      <span className="font-mono-tabular font-semibold text-[#E9D29A]">
                        {reward.weight}
                      </span>
                      <span className="text-[#A8DDF5]/80 ml-1 tabular-nums">({pct}%)</span>
                    </div>
                    <div>
                      <span className="text-[#C9D8E8]/70">Remaining: </span>
                      <span className="font-mono-tabular font-semibold text-[#F8FCFF]">
                        {reward.remainingQuantity} / {reward.maxQuantity}
                      </span>
                      <span className="text-[#C9D8E8]/60 ml-1 tabular-nums">({stockRatio}%)</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(reward)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#A8DDF5]/25 bg-[#102B4C] px-3 py-1.5 text-xs font-medium text-[#F8FCFF] hover:border-[#E9D29A]/50 cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(reward.id)}
                      aria-label={`Delete ${reward.title}`}
                      className="inline-flex items-center justify-center rounded-lg border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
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

      {/* Add / Edit Reward Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#A8DDF5]/25 bg-[#0B1D36] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#A8DDF5]/12 pb-4">
              <h3 className="font-sans text-lg font-semibold text-[#F8FCFF]">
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                    Weight (Odds)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={form.weight}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, weight: Number(e.target.value) || 1 }))
                    }
                    className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3 py-2 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                    Max Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    required
                    value={form.maxQuantity}
                    onChange={(e) => {
                      const maxQ = Number(e.target.value) || 1;
                      setForm((f) => ({
                        ...f,
                        maxQuantity: maxQ,
                        remainingQuantity: f.id ? Math.min(f.remainingQuantity, maxQ) : maxQ,
                      }));
                    }}
                    className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3 py-2 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                    Remaining
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={form.maxQuantity}
                    required
                    value={form.remainingQuantity}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        remainingQuantity: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3 py-2 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                    Gift Crest Theme
                  </label>
                  <select
                    value={form.imageKey}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        imageKey: e.target.value as Reward['imageKey'],
                      }))
                    }
                    className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                  >
                    <option value="winter-wonderland">Winter Wonderland</option>
                    <option value="cozy-set">Cozy Christmas Set</option>
                    <option value="snowflake">Snowflake Surprise</option>
                    <option value="aurora">Aurora Bundle</option>
                    <option value="golden-bell">Golden Bell Treat</option>
                  </select>
                </div>

                <label className="mt-4 flex items-center gap-2.5 text-sm text-[#F8FCFF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enabled}
                    onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                    className="h-4 w-4 accent-[#E9D29A]"
                  />
                  Reward Enabled
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#A8DDF5]/12">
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
                  className="rounded-xl bg-[#E9D29A] px-5 py-2 text-sm font-bold text-[#071426] hover:bg-[#F3E1B3] cursor-pointer disabled:opacity-60"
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
