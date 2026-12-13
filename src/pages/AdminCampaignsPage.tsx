import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Edit2, Pause, Play, Plus, Square, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminConfirmModal } from '../components/AdminConfirmModal';
import { useAdminTimezone } from '../contexts/AdminTimezoneContext';
import { giftDataService, isPermissionError } from '../services/giftDataService';
import type { Campaign, CampaignStatus, GiftLink, Reward } from '../types/christmas';
import { formatAdminTimestamp } from '../utils/dateTime';

function defaultExpiryValue(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const AdminCampaignsPage: React.FC = () => {
  const { timeZone } = useAdminTimezone();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [links, setLinks] = useState<GiftLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [expiryDate, setExpiryDate] = useState(defaultExpiryValue);
  const [selectedRewardIds, setSelectedRewardIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [pendingDeleteCampaign, setPendingDeleteCampaign] = useState<Campaign | null>(null);
  const [deletingCampaign, setDeletingCampaign] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const [camps, rews, lnks] = await Promise.all([
        giftDataService.listCampaigns(),
        giftDataService.listRewards(),
        giftDataService.listGiftLinks(),
      ]);
      setCampaigns(camps);
      setRewards(rews);
      setLinks(lnks);
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingId(null);
    setName('');
    setExpiryDate(defaultExpiryValue());
    setSelectedRewardIds(rewards.filter((r) => r.enabled).map((r) => r.id));
    setModalOpen(true);
  };

  const openEditModal = (camp: Campaign) => {
    setEditingId(camp.id);
    setName(camp.name);
    setExpiryDate(camp.expiresAt ? camp.expiresAt.slice(0, 10) : defaultExpiryValue());
    setSelectedRewardIds(camp.activeRewardIds);
    setModalOpen(true);
  };

  const toggleRewardSelection = (rewardId: string) => {
    setSelectedRewardIds((prev) =>
      prev.includes(rewardId) ? prev.filter((id) => id !== rewardId) : [...prev, rewardId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const expiresAt = new Date(`${expiryDate}T23:59:59`).toISOString();
      if (editingId) {
        await giftDataService.updateCampaign(editingId, {
          name: name.trim(),
          expiresAt,
          activeRewardIds: selectedRewardIds,
        });
      } else {
        await giftDataService.createCampaign({
          name: name.trim(),
          expiresAt,
          activeRewardIds: selectedRewardIds,
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
        setModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: CampaignStatus) => {
    try {
      await giftDataService.setCampaignStatus(id, status);
      await loadData();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteCampaign) return;
    setDeletingCampaign(true);
    setDeleteError(null);
    try {
      await giftDataService.deleteCampaign(pendingDeleteCampaign.id);
      setPendingDeleteCampaign(null);
      await loadData();
    } catch (err) {
      if (isPermissionError(err)) {
        setPendingDeleteCampaign(null);
        setAuthError('You are not an authorized admin');
      } else {
        setDeleteError(
          err instanceof Error ? err.message : 'Unable to delete this campaign right now.'
        );
      }
    } finally {
      setDeletingCampaign(false);
    }
  };

  const enabledRewardsCount = rewards.filter(
    (r) => r.enabled && (r.maxQuantity === 0 || r.claimedCount < r.maxQuantity)
  ).length;

  return (
    <AdminLayout title="Campaigns" authError={authError}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent">
            Campaign Lifecycle &amp; Enforcement
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#C9D8E8]/80">
            Start, pause, or end holiday campaigns. Paused and ended campaigns immediately block customer gift claims.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl border border-[#FFF8E4]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-4 py-2.5 text-sm font-bold text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_24px_rgba(233,210,154,0.25)] hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4 text-[#6F1418]" aria-hidden="true" />
          New Campaign
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl border border-[#E9D29A]/20 bg-[#0D1F3A] animate-pulse"
            />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-2xl border border-[#E9D29A]/35 bg-gradient-to-b from-[#0A192F]/96 to-[#030812]/99 p-12 text-center shadow-[inset_0_1px_0_rgba(255,248,225,0.1)]">
          <p className="text-base font-medium text-[#FFF4D6]">No campaigns yet</p>
          <p className="mt-1 text-sm text-[#C9D8E8]/75">
            Create a Christmas campaign to organize links and rewards.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {campaigns.map((camp) => {
            const campLinks = links.filter((l) => l.campaignId === camp.id);
            const claimedCount = campLinks.filter((l) => l.status === 'claimed').length;
            const unclaimedCount = campLinks.filter((l) => l.status === 'unclaimed').length;

            return (
              <div
                key={camp.id}
                className="rounded-2xl border border-[#E9D29A]/35 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_14px_38px_rgba(2,6,14,0.55)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-display text-lg font-bold tracking-wide text-[#F8FCFF]">
                        {camp.name}
                      </h3>
                      {camp.status === 'active' && (
                        <span className="inline-flex items-center rounded-full border border-emerald-400/40 bg-[#0E3F24]/70 px-2.5 py-0.5 text-xs font-medium text-emerald-200">
                          Active
                        </span>
                      )}
                      {camp.status === 'paused' && (
                        <span className="inline-flex items-center rounded-full border border-[#E9D29A]/45 bg-[#E9D29A]/12 px-2.5 py-0.5 text-xs font-medium text-[#FFF4D6]">
                          Paused · Claims Blocked
                        </span>
                      )}
                      {camp.status === 'ended' && (
                        <span className="inline-flex items-center rounded-full border border-rose-400/40 bg-[#6D1318]/60 px-2.5 py-0.5 text-xs font-medium text-rose-200">
                          Ended · Claims Blocked
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#C9D8E8]/85">
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                        <Calendar className="h-3.5 w-3.5 text-[#E9D29A]" aria-hidden="true" />
                        {camp.expiresAt
                          ? `Expires ${formatAdminTimestamp(camp.expiresAt, timeZone)}`
                          : 'No expiry'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {enabledRewardsCount} active rewards
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {campLinks.length} links ({claimedCount} claimed, {unclaimedCount} unclaimed)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {camp.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(camp.id, 'active')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-[#0E3F24]/65 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-[#166534]/75 transition-colors cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Start
                      </button>
                    )}
                    {camp.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(camp.id, 'paused')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D29A]/45 bg-[#E9D29A]/15 px-3 py-1.5 text-xs font-semibold text-[#FFF4D6] hover:bg-[#E9D29A]/25 transition-colors cursor-pointer"
                      >
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        Pause
                      </button>
                    )}
                    {camp.status !== 'ended' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(camp.id, 'ended')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#991B1B]/60 bg-[#6D1318]/45 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-[#991B1B]/60 transition-colors cursor-pointer"
                      >
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        End
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(camp)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D29A]/35 bg-[#0D213D] px-3 py-1.5 text-xs font-medium text-[#FFF4D6] hover:border-[#E9D29A]/65 transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setPendingDeleteCampaign(camp);
                      }}
                      aria-label={`Delete ${camp.name}`}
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
            <div className="flex items-center justify-between border-b border-[#A8DDF5]/12 pb-4">
              <h3 className="font-sans text-lg font-semibold text-[#F8FCFF]">
                {editingId ? 'Edit Campaign' : 'Create Holiday Campaign'}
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
                  Campaign Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Victoria Smith Christmas Gala"
                  className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C9D8E8] mb-1">
                  Campaign Expiry Date
                </label>
                <input
                  type="date"
                  required
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
                />
              </div>

              {rewards.length > 0 && (
                <div>
                  <span className="block text-xs font-medium text-[#C9D8E8] mb-2">
                    Enabled Campaign Rewards Pool
                  </span>
                  <div className="max-h-48 overflow-y-auto space-y-2 rounded-xl border border-[#A8DDF5]/20 bg-[#071426] p-3">
                    {rewards.map((rew) => (
                      <label
                        key={rew.id}
                        className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-[#102B4C]/40 cursor-pointer text-xs sm:text-sm"
                      >
                        <span className="flex items-center gap-2.5 text-[#F8FCFF]">
                          <input
                            type="checkbox"
                            checked={selectedRewardIds.includes(rew.id)}
                            onChange={() => toggleRewardSelection(rew.id)}
                            className="h-4 w-4 accent-[#E9D29A]"
                          />
                          {rew.title}
                        </span>
                        <span className="font-mono-tabular text-xs text-[#A8DDF5]">
                          {rew.maxQuantity === 0
                            ? 'Unlimited'
                            : `${Math.max(0, rew.maxQuantity - rew.claimedCount)} left`}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#A8DDF5]/12">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#A8DDF5]/25 px-4 py-2 text-sm font-medium text-[#C9D8E8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#E9D29A] px-5 py-2 text-sm font-bold text-[#071426] hover:bg-[#F3E1B3] cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(pendingDeleteCampaign)}
        title="Delete Campaign"
        description={`Are you sure you want to delete campaign "${
          pendingDeleteCampaign?.name || 'this campaign'
        }"? Campaigns referenced by existing gift links cannot be deleted.`}
        confirmLabel="Delete Campaign"
        errorMessage={deleteError}
        loading={deletingCampaign}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deletingCampaign) {
            setPendingDeleteCampaign(null);
            setDeleteError(null);
          }
        }}
      />
    </AdminLayout>
  );
};
