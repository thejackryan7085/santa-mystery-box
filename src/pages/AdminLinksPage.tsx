import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminTimezone } from '../contexts/AdminTimezoneContext';
import { giftDataService, isPermissionError } from '../services/giftDataService';
import type { Campaign, GiftLink, Reward } from '../types/christmas';
import { formatAdminTimestamp } from '../utils/dateTime';

type FilterStatus = 'all' | 'unclaimed' | 'claimed' | 'expired';

function defaultExpiryDateValue(): string {
  const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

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

  const [batchSize, setBatchSize] = useState<1 | 10 | 50 | 100>(1);
  const [selectedRewardId, setSelectedRewardId] = useState<string>('');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [customCampaignName, setCustomCampaignName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [expiryDate, setExpiryDate] = useState(defaultExpiryDateValue);
  const [generating, setGenerating] = useState(false);
  const [lastBatchMessage, setLastBatchMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
    selectedRewardRemaining !== null && batchSize > selectedRewardRemaining;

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

    if (!selectedRewardId || !selectedReward) {
      setFormError('Please select a Christmas reward before generating gift links.');
      return;
    }

    if (selectedRewardRemaining !== null && batchSize > selectedRewardRemaining) {
      setFormError(
        `Cannot generate ${batchSize} links for "${selectedReward.title}". Only ${selectedRewardRemaining} remaining out of ${selectedReward.maxQuantity}.`
      );
      return;
    }

    setGenerating(true);
    try {
      const expiresAt = expiryDate ? new Date(`${expiryDate}T23:59:59`).toISOString() : '';
      const created = await giftDataService.generateGiftLinksBatch({
        count: batchSize,
        rewardId: selectedRewardId,
        campaignId: selectedCampaignId,
        customCampaignName: customCampaignName.trim() || undefined,
        customerName: customerName.trim() || undefined,
        expiresAt,
      });
      setCustomerName('');
      setCustomCampaignName('');
      setLastBatchMessage(
        `Generated ${created.length} unique ${created.length === 1 ? 'link' : 'links'} for "${selectedReward.title}". Copy or download CSV now while raw tokens are in memory.`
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
      setCopiedId(link.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Safe fallback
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
      `"${(l.customerName || '').replace(/"/g, '""')}"`,
      l.demoToken ? `"${buildGiftUrl(l.demoToken)}"` : '""',
      `"${l.tokenHash}"`,
      `"${l.campaignName.replace(/"/g, '""')}"`,
      l.status,
      `"${(l.rewardTitle || '').replace(/"/g, '""')}"`,
      l.createdAt,
      l.claimedAt || '',
      l.expiresAt || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `victoria-smith-gift-links-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    try {
      await giftDataService.deleteGiftLink(id);
      await loadData();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    }
  };

  return (
    <AdminLayout title="Gift Links" authError={authError}>
      <section className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0E1E38]/95 to-[#081326]/98 p-5 sm:p-6 shadow-[0_14px_40px_rgba(0,0,0,0.48)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#FBF0D0] flex items-center gap-2">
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
              <label htmlFor="reward-select" className="block text-xs font-medium text-[#E9D29A]">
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
              className="w-full rounded-xl border border-[#E9D29A]/35 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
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
            <span className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
              Batch Count
            </span>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#E9D29A]/25 bg-[#071426] p-1">
              {([1, 10, 50, 100] as const).map((count) => {
                const disabledByQuota =
                  selectedRewardRemaining !== null && count > selectedRewardRemaining;
                return (
                  <button
                    key={count}
                    type="button"
                    disabled={disabledByQuota}
                    onClick={() => {
                      setBatchSize(count);
                      setFormError(null);
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold font-mono-tabular transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                      batchSize === count
                        ? 'bg-gradient-to-b from-[#F5E2B2] to-[#C9A45C] text-[#071426]'
                        : 'text-[#C9D8E8] hover:text-[#F8FCFF]'
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="expiry-date" className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
              Expiry Date
            </label>
            <input
              id="expiry-date"
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="campaign-select" className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
              Campaign
            </label>
            <select
              id="campaign-select"
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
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
            <label htmlFor="custom-campaign" className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
              Or New Campaign Name (Optional)
            </label>
            <input
              id="custom-campaign"
              type="text"
              value={customCampaignName}
              onChange={(e) => setCustomCampaignName(e.target.value)}
              placeholder="e.g. Winter VIP Drop"
              className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="customer-name" className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
              Customer Name (Optional)
            </label>
            <input
              id="customer-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Clara Oswald"
              className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={generating || !selectedRewardId || exceedsRemaining}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FFF5D6]/50 bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-2.5 text-sm font-bold text-[#071426] shadow-[0_8px_22px_rgba(233,210,154,0.25)] hover:scale-[1.01] transition-transform cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {generating ? 'Generating...' : `Generate ${batchSize} ${batchSize === 1 ? 'Link' : 'Links'}`}
          </button>
        </form>

        {(exceedsRemaining || formError) && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#991B1B]/60 bg-[#7F1D1D]/25 px-3.5 py-2 text-xs font-medium text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#E9D29A]" aria-hidden="true" />
            <span>
              {formError ||
                `Only ${selectedRewardRemaining} gift ${selectedRewardRemaining === 1 ? 'link' : 'links'} remaining for "${selectedReward?.title}". Lower batch count or increase reward Max Quantity.`}
            </span>
          </div>
        )}

        {lastBatchMessage && (
          <p className="mt-3 text-xs font-medium text-emerald-300">{lastBatchMessage}</p>
        )}
      </section>

      <section className="mt-6 w-full max-w-full rounded-2xl border border-[#E9D29A]/20 bg-[#0B1D36]/95 shadow-[0_10px_30px_rgba(0,0,0,0.3)] overflow-hidden">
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
                className="w-full rounded-xl border border-[#A8DDF5]/20 bg-[#071426] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 focus:border-[#E9D29A] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E9D29A]/20 bg-[#071426] p-1 max-w-full">
              {(['all', 'unclaimed', 'claimed', 'expired'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-[#7F1D1D]/70 text-[#FBF0D0] border border-[#E9D29A]/30'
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
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9D29A]/35 bg-[#102B4C] px-4 py-2 text-xs font-semibold text-[#FBF0D0] hover:border-[#E9D29A] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download CSV ({filteredLinks.length})
          </button>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E9D29A]/15 text-xs font-medium text-[#E9D29A]/85">
                <th className="px-4 py-3.5 sm:pl-6 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Gift Link</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Assigned Reward</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Created</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Claimed</th>
                <th className="px-4 py-3.5 sm:pr-6 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A8DDF5]/10 text-sm">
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
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!hasRawToken}
                            onClick={() => void handleCopy(link)}
                            title={
                              hasRawToken
                                ? 'Copy full gift link'
                                : 'Raw token is only shown at generation time'
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#A8DDF5]/20 bg-[#071426] px-2.5 py-1.5 text-xs text-[#C9D8E8] hover:border-[#E9D29A]/50 hover:text-[#E9D29A] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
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
                          {hasRawToken ? (
                            <Link
                              to={`/gift/${link.demoToken}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Open gift link"
                              className="inline-flex items-center justify-center rounded-lg border border-[#A8DDF5]/20 bg-[#071426] p-1.5 text-[#A8DDF5] hover:border-[#E9D29A]/50 hover:text-[#E9D29A] shrink-0"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          ) : (
                            <span
                              title="Raw token is never stored in Firestore"
                              className="inline-flex items-center justify-center rounded-lg border border-[#A8DDF5]/10 bg-[#071426]/60 p-1.5 text-[#C9D8E8]/30 shrink-0"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(link.id)}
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
      </section>
    </AdminLayout>
  );
};
