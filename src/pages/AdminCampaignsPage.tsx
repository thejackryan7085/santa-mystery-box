import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Edit2, Pause, Play, Plus, Square, X } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { giftDataService } from '../services/giftDataService';
import type { Campaign, CampaignStatus, GiftLink, Reward } from '../types/christmas';

function defaultExpiryValue(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const AdminCampaignsPage: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [links, setLinks] = useState<GiftLink[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [expiryDate, setExpiryDate] = useState(defaultExpiryValue);
  const [selectedRewardIds, setSelectedRewardIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [camps, rews, lnks] = await Promise.all([
      giftDataService.listCampaigns(),
      giftDataService.listRewards(),
      giftDataService.listGiftLinks(),
    ]);
    setCampaigns(camps);
    setRewards(rews);
    setLinks(lnks);
    setLoading(false);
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
    setExpiryDate(camp.expiresAt.slice(0, 10));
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
    setSaving(false);
    setModalOpen(false);
    await loadData();
  };

  const handleStatusChange = async (id: string, status: CampaignStatus) => {
    await giftDataService.setCampaignStatus(id, status);
    await loadData();
  };

  return (
    <AdminLayout title="Campaigns">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-sans text-lg font-semibold text-[#F8FCFF]">
            Campaign Lifecycle & Enforcement
          </h2>
          <p className="text-xs sm:text-sm text-[#C9D8E8]/80">
            Start, pause, or end holiday campaigns. Paused and ended campaigns immediately block customer gift claims.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-4 py-2.5 text-sm font-bold text-[#071426] shadow-md hover:scale-[1.01] transition-transform cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Campaign
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl border border-[#A8DDF5]/12 bg-[#0B1D36] animate-pulse"
            />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-2xl border border-[#A8DDF5]/15 bg-[#0B1D36] p-12 text-center">
          <p className="text-base font-medium text-[#F8FCFF]">No campaigns yet</p>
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
                className="rounded-2xl border border-[#A8DDF5]/18 bg-[#0B1D36]/90 p-5 sm:p-6 shadow-[0_8px_28px_rgba(0,0,0,0.28)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-sans text-lg font-semibold text-[#F8FCFF]">
                        {camp.name}
                      </h3>
                      {camp.status === 'active' && (
                        <span className="inline-flex items-center rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                          Active
                        </span>
                      )}
                      {camp.status === 'paused' && (
                        <span className="inline-flex items-center rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-200">
                          Paused · Claims Blocked
                        </span>
                      )}
                      {camp.status === 'ended' && (
                        <span className="inline-flex items-center rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-300">
                          Ended · Claims Blocked
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#C9D8E8]/85">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#A8DDF5]" aria-hidden="true" />
                        Expires {new Date(camp.expiresAt).toLocaleDateString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {camp.activeRewardIds.length} active rewards
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {campLinks.length} links ({claimedCount} claimed, {unclaimedCount} unclaimed)
                      </span>
                    </div>
                  </div>

                  {/* Lifecycle Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {camp.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(camp.id, 'active')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Start
                      </button>
                    )}
                    {camp.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(camp.id, 'paused')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                      >
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        Pause
                      </button>
                    )}
                    {camp.status !== 'ended' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(camp.id, 'ended')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        End
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(camp)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#A8DDF5]/25 bg-[#102B4C] px-3 py-1.5 text-xs font-medium text-[#F8FCFF] hover:border-[#E9D29A]/50 cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Campaign Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#A8DDF5]/25 bg-[#0B1D36] p-6 shadow-2xl">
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

              <div>
                <span className="block text-xs font-medium text-[#C9D8E8] mb-2">
                  Eligible Campaign Rewards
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
                        {rew.remainingQuantity} left
                      </span>
                    </label>
                  ))}
                </div>
              </div>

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
    </AdminLayout>
  );
};
