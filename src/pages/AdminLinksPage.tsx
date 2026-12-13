import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminConfirmModal } from '../components/AdminConfirmModal';
import { useAdminTimezone } from '../contexts/AdminTimezoneContext';
import { giftDataService, isPermissionError } from '../services/giftDataService';
import type { Campaign, GiftLink, Reward } from '../types/christmas';
import { formatAdminTimestamp } from '../utils/dateTime';
import { formatCsvCell } from '../utils/csv';

type FilterStatus = 'all' | 'unclaimed' | 'claimed' | 'expired';

function buildGiftUrl(rawToken: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${window.location.origin}${base}gift/${rawToken}`;
}

export const AdminLinksPage: React.FC = () => {
  const { timeZone } = useAdminTimezone();
  const [links, setLinks] = useState<GiftLink[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [selectedRewardId, setSelectedRewardId] = useState<string>('');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [customCampaignName, setCustomCampaignName] = useState('');
  const [generating, setGenerating] = useState(false);
  const [lastBatchMessage, setLastBatchMessage] = useState<string | null>(null);
  const [linkCopiedNotice, setLinkCopiedNotice] = useState(false);
  const copyNoticeTimerRef = useRef<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailedUrl, setCopyFailedUrl] = useState<string | null>(null);
  const [pendingDeleteLink, setPendingDeleteLink] = useState<GiftLink | null>(null);
  const [deletingLink, setDeletingLink] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const [linksData, campsData, rewardsData] = await Promise.all([
        giftDataService.listGiftLinks(),
        giftDataService.listCampaigns(),
        giftDataService.listRewards(),
      ]);
      setLinks(linksData);
      setCampaigns(campsData);
      setRewards(rewardsData);

      if (!selectedCampaignId && campsData.length > 0) {
        const active = campsData.find((c) => c.status === 'active') || campsData[0];
        setSelectedCampaignId(active.id);
      }

      if (!selectedRewardId && rewardsData.length > 0) {
        const counts: Record<string, number> = {};
        for (const l of linksData) {
          if (l.rewardId) counts[l.rewardId] = (counts[l.rewardId] || 0) + 1;
        }
        const firstEligible =
          rewardsData.find(
            (r) => r.enabled && (r.maxQuantity === 0 || r.maxQuantity - (counts[r.id] || 0) > 0)
          ) || rewardsData[0];
        if (firstEligible) {
          setSelectedRewardId(firstEligible.id);
        }
      }
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCampaignId, selectedRewardId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Count total links already created per rewardId to enforce maxQuantity capacity
  const linksCountByRewardId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of links) {
      if (l.rewardId) {
        counts[l.rewardId] = (counts[l.rewardId] || 0) + 1;
      }
    }
    return counts;
  }, [links]);

  const getRewardRemaining = useCallback(
    (reward: Reward): number | null => {
      if (reward.maxQuantity <= 0) return null;
      const created = linksCountByRewardId[reward.id] || 0;
      return Math.max(0, reward.maxQuantity - created);
    },
    [linksCountByRewardId]
  );

  const selectedReward = useMemo(
    () => rewards.find((r) => r.id === selectedRewardId) || null,
    [rewards, selectedRewardId]
  );

  const selectedRewardRemaining = selectedReward ? getRewardRemaining(selectedReward) : null;
  const exceedsRemaining =
    selectedRewardRemaining !== null && selectedRewardRemaining < 1;

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.demoToken.toLowerCase().includes(q) ||
        l.tokenHash.toLowerCase().includes(q) ||
        l.campaignName.toLowerCase().includes(q) ||
        (l.rewardTitle && l.rewardTitle.toLowerCase().includes(q))
      );
    });
  }, [links, searchQuery, statusFilter]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setLastBatchMessage(null);
    setLinkCopiedNotice(false);

    if (!selectedRewardId || !selectedReward) {
      setFormError('Please select a Christmas reward before generating gift links.');
      return;
    }

    if (selectedRewardRemaining !== null && selectedRewardRemaining < 1) {
      setFormError(
        `Cannot generate a link for "${selectedReward.title}". No remaining quota out of ${selectedReward.maxQuantity}.`
      );
      return;
    }

    setGenerating(true);
    try {
      const created = await giftDataService.generateGiftLinksBatch({
        count: 1,
        rewardId: selectedRewardId,
        campaignId: selectedCampaignId,
        customCampaignName: customCampaignName.trim() || undefined,
        expiresAt: null,
      });
      setCustomCampaignName('');
      if (created[0]?.demoToken) {
        const fullUrl = buildGiftUrl(created[0].demoToken);
        try {
          await navigator.clipboard.writeText(fullUrl);
          setCopyFailedUrl(null);
          setLinkCopiedNotice(true);
          if (copyNoticeTimerRef.current) {
            window.clearTimeout(copyNoticeTimerRef.current);
          }
          copyNoticeTimerRef.current = window.setTimeout(() => {
            setLinkCopiedNotice(false);
          }, 3000);
        } catch {
          setCopyFailedUrl(fullUrl);
        }
      }
      setLastBatchMessage(
        `Generated ${created.length} unique link for "${selectedReward.title}".`
      );
      await loadData();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      } else {
        setFormError(
          err instanceof Error ? err.message : 'Unable to generate gift links. Please try again.'
        );
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (link: GiftLink) => {
    if (!link.demoToken) return;
    const fullUrl = buildGiftUrl(link.demoToken);
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopyFailedUrl(null);
      setCopiedId(link.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopyFailedUrl(fullUrl);
    }
  };

  const handleDownloadCsv = () => {
    const headers = [
      'Customer',
      'Gift Link',
      'Token Hash',
      'Campaign',
      'Status',
      'Reward',
      'Created At',
      'Claimed At',
      'Expires At',
    ];
    const rows = filteredLinks.map((l) => [
      l.customerName || '',
      l.demoToken ? buildGiftUrl(l.demoToken) : '',
      l.tokenHash,
      l.campaignName,
      l.status,
      l.rewardTitle || '',
      l.createdAt,
      l.claimedAt || '',
      l.expiresAt || '',
    ]);
    const csv = [
      headers.map(formatCsvCell).join(','),
      ...rows.map((r) => r.map(formatCsvCell).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `victoria-smith-gift-links-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteLink || pendingDeleteLink.status === 'claimed') return;
    setDeletingLink(true);
    setDeleteError(null);
    try {
      await giftDataService.deleteGiftLink(pendingDeleteLink.id);
      setPendingDeleteLink(null);
      await loadData();
    } catch (err) {
      if (isPermissionError(err)) {
        setPendingDeleteLink(null);
        setAuthError('You are not an authorized admin');
      } else {
        setDeleteError(
          err instanceof Error ? err.message : 'Unable to delete this gift link right now.'
        );
      }
    } finally {
      setDeletingLink(false);
    }
  };

  return (
    <AdminLayout title="Gift Links" authError={authError}>
      <section className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0D1F3A]/96 via-[#081427]/98 to-[#050D1A]/99 p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent flex items-center gap-2">
              <Gift className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
              Unique Gift Link Generator
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#C9D8E8]/80">
              Select an active Christmas reward and generate cryptographically random one-time links with SHA-256 verification.
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          {/* Reward Picker (Required) */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="reward-select" className="block text-xs font-medium tracking-wide text-[#E9D29A]">
                Assigned Reward (Required)
              </label>
              {selectedReward && (
                <span className="text-[11px] font-mono-tabular text-[#A8DDF5]">
                  {selectedRewardRemaining === null
                    ? 'Unlimited remaining'
                    : `${selectedRewardRemaining} of ${selectedReward.maxQuantity} remaining`}
                </span>
              )}
            </div>
            <select
              id="reward-select"
              required
              value={selectedRewardId}
              onChange={(e) => {
                setSelectedRewardId(e.target.value);
                setFormError(null);
              }}
              className="w-full rounded-xl border border-[#E9D29A]/35 bg-[#040B16]/95 px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
            >
              <option value="">Select an Active Christmas Reward...</option>
              {rewards
                .filter((r) => r.enabled)
                .map((r) => {
                  const rem = getRewardRemaining(r);
                  const label =
                    rem === null
                      ? `${r.title} — Unlimited`
                      : `${r.title} — ${rem} of ${r.maxQuantity} remaining`;
                  return (
                    <option
                      key={r.id}
                      value={r.id}
                      disabled={rem === 0}
                    >
                      {label}
                    </option>
                  );
                })}
            </select>
          </div>

          <div>
            <label htmlFor="campaign-select" className="block text-xs font-medium tracking-wide text-[#C9D8E8] mb-1.5">
              Campaign
            </label>
            <select
              id="campaign-select"
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="w-full rounded-xl border border-[#E9D29A]/28 bg-[#040B16]/95 px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
            >
              <option value="">No Campaign (Direct Link)</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="custom-campaign" className="block text-xs font-medium tracking-wide text-[#C9D8E8] mb-1.5">
              Or New Campaign Name (Optional)
            </label>
            <input
              id="custom-campaign"
              type="text"
              value={customCampaignName}
              onChange={(e) => setCustomCampaignName(e.target.value)}
              placeholder="e.g. Winter VIP Drop"
              className="w-full rounded-xl border border-[#E9D29A]/28 bg-[#040B16]/95 px-3.5 py-2.5 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={generating || !selectedRewardId || exceedsRemaining}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FFF8E4]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-6 py-2.5 text-sm font-bold tracking-[0.06em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_24px_rgba(233,210,154,0.26)] hover:brightness-105 transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#6F1418]" aria-hidden="true" />
              {generating ? 'Generating...' : 'Generate Link'}
            </button>

            {linkCopiedNotice && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300"
              >
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Link copied
              </span>
            )}
          </div>
        </form>

        {(exceedsRemaining || formError) && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-[#991B1B]/60 bg-[#7F1D1D]/25 px-3.5 py-2 text-xs font-medium text-rose-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#E9D29A]" aria-hidden="true" />
            <span>
              {formError ||
                `No gift links remaining for "${selectedReward?.title}". Increase reward Max Quantity to generate another link.`}
            </span>
          </div>
        )}

        {lastBatchMessage && (
          <p className="mt-3 text-xs font-medium text-emerald-300">{lastBatchMessage}</p>
        )}

        {copyFailedUrl && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[#E9D29A]/45 bg-[#040B16]/95 p-3 text-xs text-[#FFF4D6] space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#E9D29A]">
                Copy failed — long-press to copy
              </span>
              <button
                type="button"
                onClick={() => setCopyFailedUrl(null)}
                aria-label="Dismiss manual copy box"
                className="rounded-md p-1 text-[#C9D8E8] hover:bg-[#102B4C] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <input
              type="text"
              readOnly
              value={copyFailedUrl}
              aria-label="Gift link URL to copy manually"
              onFocus={(e) => e.target.select()}
              className="w-full rounded-lg border border-[#E9D29A]/35 bg-[#071426] px-3 py-1.5 font-mono-tabular text-xs text-[#A8DDF5] focus:outline-none"
            />
          </div>
        )}
      </section>

      <section className="mt-6 w-full max-w-full rounded-2xl border border-[#E9D29A]/35 bg-gradient-to-b from-[#0D1F3A]/96 via-[#081427]/98 to-[#050D1A]/99 shadow-[inset_0_1px_0_rgba(255,248,225,0.1),0_18px_46px_rgba(2,6,14,0.62)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9D29A]/15 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
            <div className="relative w-full sm:flex-1 sm:max-w-xs min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C9D8E8]/60"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customer, token, reward..."
                className="w-full rounded-xl border border-[#E9D29A]/25 bg-[#040B16]/95 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 focus:border-[#E9D29A] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E9D29A]/25 bg-[#040B16] p-1 max-w-full">
              {(['all', 'unclaimed', 'claimed', 'expired'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-[#6D1318]/80 text-[#FFF4D6] border border-[#E9D29A]/35'
                      : 'text-[#C9D8E8]/75 hover:text-[#F8FCFF] border border-transparent'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredLinks.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9D29A]/38 bg-[#0D213D] px-4 py-2 text-xs font-semibold text-[#FFF4D6] hover:border-[#E9D29A] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download CSV ({filteredLinks.length})
          </button>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E9D29A]/15 text-xs font-medium text-[#E9D29A]/90">
                <th className="px-4 py-3.5 sm:pl-6 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Gift Link</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Assigned Reward</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Created</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Claimed</th>
                <th className="px-4 py-3.5 sm:pr-6 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9D29A]/10 text-sm">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#C9D8E8]">
                    Loading gift links...
                  </td>
                </tr>
              )}
              {!loading && filteredLinks.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#C9D8E8]">
                    No matching gift links found.
                  </td>
                </tr>
              )}
              {!loading &&
                filteredLinks.map((link) => {
                  const hasRawToken = Boolean(link.demoToken);
                  const displayLink = hasRawToken
                    ? `/gift/${link.demoToken}`
                    : `hash:${link.tokenHash.slice(0, 12)}…`;

                  return (
                    <tr key={link.id} className="hover:bg-[#102B4C]/35 transition-colors">
                      <td className="px-4 py-3.5 sm:pl-6 font-medium text-[#F8FCFF]">
                        <div className="max-w-[140px] truncate">{link.customerName}</div>
                        <div className="max-w-[140px] truncate text-[11px] text-[#C9D8E8]/65">
                          {link.campaignName || 'Direct Gift'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#A8DDF5]">
                        <span
                          className="block max-w-[140px] xl:max-w-[180px] truncate"
                          title={hasRawToken ? `/gift/${link.demoToken}` : link.tokenHash}
                        >
                          {displayLink}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap shrink-0">
                        {link.status === 'claimed' && (
                          <span className="inline-flex items-center rounded-full border border-emerald-400/40 bg-[#14532D]/60 px-2.5 py-0.5 text-xs font-medium text-emerald-200">
                            Claimed
                          </span>
                        )}
                        {link.status === 'unclaimed' && (
                          <span className="inline-flex items-center rounded-full border border-[#E9D29A]/45 bg-[#E9D29A]/15 px-2.5 py-0.5 text-xs font-medium text-[#FBF0D0]">
                            Unclaimed
                          </span>
                        )}
                        {link.status === 'expired' && (
                          <span className="inline-flex items-center rounded-full border border-rose-400/40 bg-[#7F1D1D]/55 px-2.5 py-0.5 text-xs font-medium text-rose-200">
                            Expired
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[#FBF0D0]">
                        <span className="block max-w-[160px] truncate">
                          {link.rewardTitle || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#C9D8E8]/80 whitespace-nowrap">
                        {formatAdminTimestamp(link.createdAt, timeZone)}
                      </td>
                      <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#C9D8E8]/80 whitespace-nowrap">
                        {formatAdminTimestamp(link.claimedAt, timeZone)}
                      </td>
                      <td className="px-4 py-3.5 sm:pr-6 text-right whitespace-nowrap shrink-0">
                        <div className="inline-flex items-center gap-2">
                          {hasRawToken ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleCopy(link)}
                                title="Copy full gift link"
                                className="inline-flex items-center gap-1 rounded-lg border border-[#A8DDF5]/20 bg-[#071426] px-2.5 py-1.5 text-xs text-[#C9D8E8] hover:border-[#E9D29A]/50 hover:text-[#E9D29A] cursor-pointer shrink-0"
                              >
                                {copiedId === link.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                              <Link
                                to={`/gift/${link.demoToken}`}
                                target="_blank"
                                rel="noreferrer"
                                title="Open gift link"
                                aria-label={`Open gift link for ${link.rewardTitle || link.tokenHash.slice(0, 8)}`}
                                className="inline-flex items-center justify-center rounded-lg border border-[#A8DDF5]/20 bg-[#071426] p-1.5 text-[#A8DDF5] hover:border-[#E9D29A]/50 hover:text-[#E9D29A] shrink-0"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            </>
                          ) : (
                            <span className="text-[11px] italic text-[#C9D8E8]/60">
                              Link not recoverable (created before update)
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setPendingDeleteLink(link);
                            }}
                            aria-label={`Delete link ${link.tokenHash}`}
                            className="inline-flex items-center justify-center rounded-lg border border-[#991B1B]/50 bg-[#7F1D1D]/25 p-1.5 text-rose-200 hover:bg-[#991B1B]/45 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#E9D29A]/12 px-4 py-2.5 text-[11px] text-[#C9D8E8]/65 sm:px-6">
          Showing latest 300 ({filteredLinks.length} shown)
        </div>
      </section>

      <AdminConfirmModal
        open={Boolean(pendingDeleteLink)}
        title={
          pendingDeleteLink?.status === 'claimed'
            ? 'Claimed Link Protected'
            : 'Delete Gift Link'
        }
        description={
          pendingDeleteLink?.status === 'claimed'
            ? `Gift link ${
                pendingDeleteLink.demoToken
                  ? `/gift/${pendingDeleteLink.demoToken}`
                  : pendingDeleteLink.tokenHash.slice(0, 12)
              } has already been claimed${
                pendingDeleteLink.customerName
                  ? ` by ${pendingDeleteLink.customerName}`
                  : ''
              }.`
            : `Are you sure you want to delete this ${
                pendingDeleteLink?.status || 'unclaimed'
              } gift link${
                pendingDeleteLink?.rewardTitle
                  ? ` for "${pendingDeleteLink.rewardTitle}"`
                  : ''
              }? This action cannot be undone.`
        }
        confirmLabel="Delete Link"
        blockedMessage={
          pendingDeleteLink?.status === 'claimed'
            ? 'Claimed gift links cannot be deleted because their claim history must be preserved.'
            : null
        }
        errorMessage={deleteError}
        loading={deletingLink}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deletingLink) {
            setPendingDeleteLink(null);
            setDeleteError(null);
          }
        }}
      />
    </AdminLayout>
  );
};
