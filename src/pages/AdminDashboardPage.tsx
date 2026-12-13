import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { AdminConfirmModal } from '../components/AdminConfirmModal';
import { useAdminTimezone } from '../contexts/AdminTimezoneContext';
import { giftDataService, isPermissionError } from '../services/giftDataService';
import type {
  Campaign,
  CampaignStatus,
  DashboardKPIs,
  GiftLink,
  Reward,
} from '../types/christmas';
import { formatAdminTimestamp } from '../utils/dateTime';
import { formatCsvCell } from '../utils/csv';

type FilterStatus = 'all' | 'unclaimed' | 'claimed' | 'expired';

const REWARD_DOT_COLORS = [
  'bg-[#E9D29A]',
  'bg-rose-400',
  'bg-emerald-400',
  'bg-[#A8DDF5]',
  'bg-amber-300',
];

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

function inferImageKeyFromTitle(title: string): Reward['imageKey'] {
  const lower = title.toLowerCase();
  if (lower.includes('winter')) return 'winter-wonderland';
  if (lower.includes('cozy')) return 'cozy-set';
  if (lower.includes('snowflake')) return 'snowflake';
  if (lower.includes('aurora')) return 'aurora';
  if (lower.includes('bell') || lower.includes('gold')) return 'golden-bell';
  return 'custom';
}

export const AdminDashboardPage: React.FC = () => {
  const { timeZone } = useAdminTimezone();

  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [links, setLinks] = useState<GiftLink[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  // Card 2 — Generate Link state
  const [selectedRewardId, setSelectedRewardId] = useState<string>('');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [newlyGeneratedLinks, setNewlyGeneratedLinks] = useState<GiftLink[]>([]);
  const [linkCopiedNotice, setLinkCopiedNotice] = useState(false);
  const copyNoticeTimerRef = useRef<number | null>(null);

  // Card 3 — Quick Reward Add state
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [addingReward, setAddingReward] = useState(false);
  const [rewardActionMsg, setRewardActionMsg] = useState<string | null>(null);

  // Card 4 — Saved Links & Claim History state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFailedInfo, setCopyFailedInfo] = useState<{
    scope: 'generate' | 'saved';
    url: string;
  } | null>(null);

  // Card 5 — Campaigns inline create state
  const [showNewCampaignForm, setShowNewCampaignForm] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  const [newCampaignExpiry, setNewCampaignExpiry] = useState(defaultExpiryDateValue);
  const [creatingCampaign, setCreatingCampaign] = useState(false);

  // Safe Delete Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'reward' | 'link' | 'campaign';
    id: string;
    title: string;
    description: string;
    confirmLabel: string;
    blockedMessage?: string;
  } | null>(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const [kpiData, rewardsData, linksData, campsData] = await Promise.all([
        giftDataService.getDashboardKPIs(),
        giftDataService.listRewards(),
        giftDataService.listGiftLinks(),
        giftDataService.listCampaigns(),
      ]);
      setKpis(kpiData);
      setRewards(rewardsData);
      setLinks(linksData);
      setCampaigns(campsData);

      // Default campaign selection
      if (!selectedCampaignId && campsData.length > 0) {
        const activeCamp = campsData.find((c) => c.status === 'active') || campsData[0];
        setSelectedCampaignId(activeCamp.id);
      }

      // Default active reward selection
      const counts: Record<string, number> = {};
      for (const l of linksData) {
        if (l.rewardId) counts[l.rewardId] = (counts[l.rewardId] || 0) + 1;
      }
      const activeEligible = rewardsData.filter(
        (r) => r.enabled && (r.maxQuantity === 0 || r.maxQuantity - (counts[r.id] || 0) > 0)
      );
      if (
        !selectedRewardId ||
        !activeEligible.some((r) => r.id === selectedRewardId)
      ) {
        setSelectedRewardId(activeEligible[0]?.id || '');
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
    void loadAll();
  }, [loadAll]);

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
      return Math.max(0, reward.maxQuantity - (linksCountByRewardId[reward.id] || 0));
    },
    [linksCountByRewardId]
  );

  // Card 2 dropdown must list ONLY active rewards
  const activeRewards = useMemo(() => rewards.filter((r) => r.enabled), [rewards]);

  const selectedReward = useMemo(
    () => activeRewards.find((r) => r.id === selectedRewardId) || null,
    [activeRewards, selectedRewardId]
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

  const handleCopyUrl = async (copyKey: string, rawToken: string) => {
    if (!rawToken) return;
    const fullUrl = buildGiftUrl(rawToken);
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopyFailedInfo(null);
      setCopiedId(copyKey);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopyFailedInfo({
        scope: copyKey.startsWith('new_') ? 'generate' : 'saved',
        url: fullUrl,
      });
    }
  };

  // Card 2 — Generate Link
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerateError(null);
    setLinkCopiedNotice(false);

    if (!selectedRewardId || !selectedReward) {
      setGenerateError('Please select an active reward before generating a gift link.');
      return;
    }

    if (selectedRewardRemaining !== null && selectedRewardRemaining < 1) {
      setGenerateError(
        `Cannot generate a link for "${selectedReward.title}". No remaining quota left.`
      );
      return;
    }

    setGenerating(true);
    try {
      const created = await giftDataService.generateGiftLinksBatch({
        count: 1,
        rewardId: selectedRewardId,
        campaignId: selectedCampaignId,
        expiresAt: null,
      });
      setNewlyGeneratedLinks((prev) => [...created, ...prev].slice(0, 100));

      if (created[0]?.demoToken) {
        const fullUrl = buildGiftUrl(created[0].demoToken);
        try {
          await navigator.clipboard.writeText(fullUrl);
          setCopyFailedInfo(null);
          setLinkCopiedNotice(true);
          if (copyNoticeTimerRef.current) {
            window.clearTimeout(copyNoticeTimerRef.current);
          }
          copyNoticeTimerRef.current = window.setTimeout(() => {
            setLinkCopiedNotice(false);
          }, 3000);
        } catch {
          setCopyFailedInfo({ scope: 'generate', url: fullUrl });
        }
      }

      await loadAll();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      } else {
        setGenerateError(
          err instanceof Error ? err.message : 'Unable to generate gift link.'
        );
      }
    } finally {
      setGenerating(false);
    }
  };

  // Card 3 — Add / Toggle / Delete Reward
  const handleAddReward = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newRewardTitle.trim();
    if (!title) return;
    setAddingReward(true);
    setRewardActionMsg(null);
    try {
      await giftDataService.saveReward({
        title,
        description: `Exclusive Victoria Smith Christmas surprise: ${title}.`,
        imageKey: inferImageKeyFromTitle(title),
        maxQuantity: 0,
        remainingQuantity: 999999,
        enabled: true,
      });
      setNewRewardTitle('');
      setRewardActionMsg(`Added "${title}" to active Christmas rewards.`);
      await loadAll();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    } finally {
      setAddingReward(false);
    }
  };

  const handleToggleReward = async (reward: Reward) => {
    try {
      await giftDataService.toggleReward(reward.id, !reward.enabled);
      await loadAll();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    }
  };

  const requestDeleteReward = (reward: Reward) => {
    setDeleteError(null);
    setDeleteTarget({
      type: 'reward',
      id: reward.id,
      title: 'Delete Christmas Reward',
      description: `Are you sure you want to delete "${reward.title}"? Rewards referenced by existing gift links cannot be deleted.`,
      confirmLabel: 'Delete Reward',
    });
  };

  // Card 4 — Delete Link & CSV Export
  const requestDeleteLink = (link: GiftLink) => {
    setDeleteError(null);
    const label = link.demoToken
      ? `/gift/${link.demoToken}`
      : link.tokenHash.slice(0, 12);
    if (link.status === 'claimed') {
      setDeleteTarget({
        type: 'link',
        id: link.id,
        title: 'Claimed Link Protected',
        description: `Gift link ${label} has already been claimed${
          link.customerName ? ` by ${link.customerName}` : ''
        }.`,
        confirmLabel: 'Delete Link',
        blockedMessage:
          'Claimed gift links cannot be deleted because their claim history must be preserved.',
      });
      return;
    }

    setDeleteTarget({
      type: 'link',
      id: link.id,
      title: 'Delete Gift Link',
      description: `Are you sure you want to delete gift link ${label}${
        link.rewardTitle ? ` (${link.rewardTitle})` : ''
      }? This action cannot be undone.`,
      confirmLabel: 'Delete Link',
    });
  };

  const requestDeleteCampaign = (camp: Campaign) => {
    setDeleteError(null);
    setDeleteTarget({
      type: 'campaign',
      id: camp.id,
      title: 'Delete Campaign',
      description: `Are you sure you want to delete campaign "${camp.name}"? Campaigns referenced by existing gift links cannot be deleted.`,
      confirmLabel: 'Delete Campaign',
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteTarget.blockedMessage) return;
    setDeletingTarget(true);
    setDeleteError(null);
    try {
      if (deleteTarget.type === 'reward') {
        await giftDataService.deleteReward(deleteTarget.id);
      } else if (deleteTarget.type === 'link') {
        await giftDataService.deleteGiftLink(deleteTarget.id);
        setNewlyGeneratedLinks((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      } else {
        await giftDataService.deleteCampaign(deleteTarget.id);
      }
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      if (isPermissionError(err)) {
        setDeleteTarget(null);
        setAuthError('You are not an authorized admin');
      } else {
        setDeleteError(
          err instanceof Error ? err.message : 'Unable to complete delete right now.'
        );
      }
    } finally {
      setDeletingTarget(false);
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
      'Created At (UTC)',
      'Claimed At (UTC)',
      'Expires At (UTC)',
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

  // Card 5 — Campaigns lifecycle
  const handleCampaignStatus = async (id: string, status: CampaignStatus) => {
    try {
      await giftDataService.setCampaignStatus(id, status);
      await loadAll();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignName.trim()) return;
    setCreatingCampaign(true);
    try {
      const expiresAt = newCampaignExpiry
        ? new Date(`${newCampaignExpiry}T23:59:59Z`).toISOString()
        : '';
      await giftDataService.createCampaign({
        name: newCampaignName.trim(),
        expiresAt,
        activeRewardIds: rewards.filter((r) => r.enabled).map((r) => r.id),
      });
      setNewCampaignName('');
      setShowNewCampaignForm(false);
      await loadAll();
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      }
    } finally {
      setCreatingCampaign(false);
    }
  };

  const statItems = [
    {
      label: 'Total Links',
      value: kpis?.totalGiftLinks ?? links.length,
      accent: 'text-[#A8DDF5]',
    },
    {
      label: 'Claimed',
      value: kpis?.claimedGifts ?? links.filter((l) => l.status === 'claimed').length,
      accent: 'text-emerald-300',
    },
    {
      label: 'Unclaimed',
      value: kpis?.unclaimedGifts ?? links.filter((l) => l.status === 'unclaimed').length,
      accent: 'text-[#E9D29A]',
    },
    {
      label: 'Active Rewards',
      value: kpis?.activeRewards ?? activeRewards.length,
      accent: 'text-rose-200',
    },
  ];

  return (
    <AdminLayout title="Dashboard" authError={authError}>
      {/* Compact Strip of Small KPI Stat Cards Above Card 2 */}
      <section aria-label="Gift link metrics" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statItems.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#E9D29A]/35 bg-gradient-to-b from-[#0A192F]/94 to-[#030812]/97 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,248,225,0.08),0_10px_24px_rgba(2,6,14,0.45)]"
          >
            <p className="text-[11px] font-medium tracking-wide text-[#C9D8E8]/80 truncate">{stat.label}</p>
            <p className={`mt-1 font-mono-tabular text-xl sm:text-2xl font-bold ${stat.accent}`}>
              {loading ? '—' : stat.value.toLocaleString()}
            </p>
          </div>
        ))}
      </section>

      {/* CARD 2 — GENERATE GIFT LINK */}
      <section className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#E9D29A]/90">
          COLLECTION: GIFTLINKS · 1 LINK = 1 CHRISTMAS SURPRISE
        </p>
        <h2 className="mt-1 font-display text-lg sm:text-xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent">
          GENERATE GIFT LINK
        </h2>

        <form onSubmit={handleGenerate} className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="dash-reward-select"
                className="block text-[11px] font-semibold tracking-[0.14em] text-[#E9D29A]/90"
              >
                SELECT WHICH REWARD CUSTOMER WILL WIN *
              </label>
              {selectedReward && (
                <span className="text-[11px] font-mono-tabular text-[#A8DDF5]">
                  {selectedRewardRemaining === null
                    ? 'Unlimited left'
                    : `${selectedRewardRemaining} / ${selectedReward.maxQuantity} left`}
                </span>
              )}
            </div>
            <select
              id="dash-reward-select"
              required
              value={selectedRewardId}
              onChange={(e) => {
                setSelectedRewardId(e.target.value);
                setGenerateError(null);
              }}
              className="w-full rounded-xl border border-[#E9D29A]/35 bg-[#040B16]/95 px-3.5 py-3 text-sm font-medium text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200 cursor-pointer"
            >
              {activeRewards.length === 0 && (
                <option value="">No active rewards available — activate or add one below</option>
              )}
              {activeRewards.map((r) => {
                const rem = getRewardRemaining(r);
                const suffix =
                  rem === null ? 'Unlimited' : `${rem} of ${r.maxQuantity} left`;
                return (
                  <option key={r.id} value={r.id} disabled={rem === 0}>
                    {r.title} ({suffix})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="dash-campaign-select"
              className="block text-[11px] font-semibold tracking-[0.14em] text-[#C9D8E8]/75 mb-1.5"
            >
              CAMPAIGN (OPTIONAL)
            </label>
            <select
              id="dash-campaign-select"
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="w-full rounded-xl border border-[#E9D29A]/28 bg-[#040B16]/95 px-3.5 py-2.5 text-xs sm:text-sm text-[#F8FCFF] focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
            >
              <option value="">Direct Link (No Campaign)</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>
          </div>

          {(exceedsRemaining || generateError) && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-[#991B1B]/70 bg-[#7F1D1D]/25 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#E9D29A]" aria-hidden="true" />
              <span>
                {generateError ||
                  `No gift links remaining for "${selectedReward?.title}".`}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={generating || !selectedRewardId || exceedsRemaining}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-5 py-3.5 text-sm font-bold tracking-[0.12em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.72),0_12px_30px_rgba(233,210,154,0.3)] hover:brightness-105 active:scale-[0.99] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="h-4 w-4 text-[#6F1418]" aria-hidden="true" />
            {generating ? 'GENERATING...' : 'GENERATE LINK'}
          </button>

          {linkCopiedNotice && (
            <p
              role="status"
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-300"
            >
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Link copied</span>
            </p>
          )}

          {copyFailedInfo?.scope === 'generate' && (
            <div
              role="alert"
              className="rounded-xl border border-[#E9D29A]/45 bg-[#040B16]/95 p-3 text-xs text-[#FFF4D6] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#E9D29A]">
                  Copy failed — long-press to copy
                </span>
                <button
                  type="button"
                  onClick={() => setCopyFailedInfo(null)}
                  aria-label="Dismiss manual copy box"
                  className="rounded-md p-1 text-[#C9D8E8] hover:bg-[#102B4C] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                readOnly
                value={copyFailedInfo.url}
                aria-label="Gift link URL to copy manually"
                onFocus={(e) => e.target.select()}
                className="w-full rounded-lg border border-[#E9D29A]/35 bg-[#071426] px-3 py-1.5 font-mono-tabular text-xs text-[#A8DDF5] focus:outline-none"
              />
            </div>
          )}
        </form>

        {/* Newly Generated Links Appear Below the Button */}
        {newlyGeneratedLinks.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#E9D29A]/20 space-y-2.5">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300">
              NEWLY GENERATED ({newlyGeneratedLinks.length}) — COPY WHILE RAW TOKENS ARE IN MEMORY
            </p>
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {newlyGeneratedLinks.map((lnk) => {
                const fullUrl = buildGiftUrl(lnk.demoToken);
                return (
                  <div
                    key={lnk.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-[#040B16]/92 px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-mono-tabular text-xs font-semibold text-[#A8DDF5] truncate">
                        {fullUrl}
                      </p>
                      <p className="text-[11px] text-[#E9D29A] truncate">
                        {lnk.rewardTitle}
                        {lnk.customerName ? ` · ${lnk.customerName}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(`new_${lnk.id}`, lnk.demoToken)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E9D29A]/45 bg-[#0D213D] px-2.5 py-1.5 text-xs font-semibold text-[#FFF4D6] hover:border-[#E9D29A] transition-colors cursor-pointer"
                      >
                        {copiedId === `new_${lnk.id}` ? (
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
                        to={`/gift/${lnk.demoToken}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open generated gift link"
                        className="inline-flex items-center justify-center rounded-lg border border-[#E9D29A]/30 bg-[#040B16] p-1.5 text-[#A8DDF5] hover:text-[#E9D29A] transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* CARD 3 — REWARD MANAGEMENT */}
      <section className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#E9D29A]/90">
              COLLECTION: REWARDS
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent">
              REWARD MANAGEMENT
            </h2>
            <p className="mt-1 text-xs text-[#C9D8E8]/80">
              Only active rewards appear in the selector above. Existing links keep their assigned rewards.
            </p>
          </div>

          <span className="shrink-0 rounded-full border border-[#E9D29A]/40 bg-[#0E3F24]/60 px-3 py-1.5 text-xs font-semibold text-[#FFF4D6] tabular-nums whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,246,214,0.14)]">
            {activeRewards.length} Active / {rewards.length} Total
          </span>
        </div>

        <form onSubmit={handleAddReward} className="mt-4 space-y-3">
          <input
            type="text"
            required
            value={newRewardTitle}
            onChange={(e) => setNewRewardTitle(e.target.value)}
            placeholder="Enter new reward (e.g. Winter Wonderland Gift Box, Cozy Set...)"
            className="w-full rounded-xl border border-[#E9D29A]/30 bg-[#040B16]/95 px-4 py-3 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
          />
          <button
            type="submit"
            disabled={addingReward || !newRewardTitle.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#FFF8E4]/75 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-5 py-3 text-sm font-bold tracking-[0.1em] text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.72),0_10px_24px_rgba(233,210,154,0.26)] hover:brightness-105 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:opacity-55"
          >
            <Plus className="h-4 w-4 text-[#6F1418]" aria-hidden="true" />
            {addingReward ? 'ADDING REWARD...' : '+ ADD REWARD'}
          </button>
        </form>

        {rewardActionMsg && (
          <p className="mt-2.5 text-xs font-medium text-emerald-300">{rewardActionMsg}</p>
        )}

        <div className="mt-4 space-y-2.5">
          {loading ? (
            <div className="h-24 rounded-xl border border-[#E9D29A]/15 bg-[#040B16]/60 animate-pulse" />
          ) : rewards.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#C9D8E8]/75">
              No rewards yet. Add your first Christmas reward above.
            </p>
          ) : (
            rewards.map((reward, idx) => {
              const dotClass = REWARD_DOT_COLORS[idx % REWARD_DOT_COLORS.length];
              const rem = getRewardRemaining(reward);

              return (
                <div
                  key={reward.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#E9D29A]/25 bg-[#040B16]/88 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] hover:border-[#E9D29A]/40 transition-colors duration-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#F8FCFF] truncate">
                      {reward.title}
                    </span>
                    {reward.enabled ? (
                      <span className="shrink-0 rounded-md border border-emerald-400/40 bg-[#0E3F24]/70 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                        Active
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-md border border-[#A8DDF5]/20 bg-[#0D213D]/60 px-2 py-0.5 text-[11px] font-medium text-[#C9D8E8]/70">
                        Inactive
                      </span>
                    )}
                    {rem !== null && (
                      <span className="hidden sm:inline shrink-0 text-[11px] font-mono-tabular text-[#C9D8E8]/70">
                        ({rem}/{reward.maxQuantity} left)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleReward(reward)}
                      className="rounded-lg border border-[#E9D29A]/35 bg-[#0D213D] px-3 py-1.5 text-xs font-medium text-[#FFF4D6] hover:border-[#E9D29A] transition-colors cursor-pointer"
                    >
                      {reward.enabled ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeleteReward(reward)}
                      className="rounded-lg border border-[#991B1B]/75 bg-[#6D1318]/65 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-[#991B1B]/80 transition-colors cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <p className="mt-2.5 text-right text-[11px] text-[#C9D8E8]/65">
          Showing latest 300
        </p>
      </section>

      {/* CARD 4 — SAVED LINKS & CLAIM HISTORY */}
      <section className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#E9D29A]/90">
              COLLECTIONS: GIFTLINKS · CLAIMS
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent">
              SAVED LINKS &amp; CLAIM HISTORY
            </h2>
          </div>

          <span className="shrink-0 rounded-full border border-[#E9D29A]/40 bg-[#6D1318]/60 px-3 py-1.5 text-xs font-semibold text-[#FFF4D6] tabular-nums whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,246,214,0.14)]">
            {links.length} Saved
          </span>
        </div>

        {/* Search, Filter & Export */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[180px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C9D8E8]/55"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, reward, token..."
              className="w-full rounded-xl border border-[#E9D29A]/28 bg-[#040B16]/95 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E9D29A]/28 bg-[#040B16] p-1">
            {(['all', 'unclaimed', 'claimed', 'expired'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#6D1318]/80 text-[#FFF4D6] border border-[#E9D29A]/30'
                    : 'text-[#C9D8E8]/75 hover:text-[#F8FCFF] border border-transparent'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredLinks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9D29A]/38 bg-[#0D213D] px-3 py-2 text-xs font-semibold text-[#FFF4D6] hover:border-[#E9D29A] transition-colors disabled:opacity-45 cursor-pointer shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV
          </button>
        </div>

        {copyFailedInfo?.scope === 'saved' && (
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
                onClick={() => setCopyFailedInfo(null)}
                aria-label="Dismiss manual copy box"
                className="rounded-md p-1 text-[#C9D8E8] hover:bg-[#102B4C] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <input
              type="text"
              readOnly
              value={copyFailedInfo.url}
              aria-label="Gift link URL to copy manually"
              onFocus={(e) => e.target.select()}
              className="w-full rounded-lg border border-[#E9D29A]/35 bg-[#071426] px-3 py-1.5 font-mono-tabular text-xs text-[#A8DDF5] focus:outline-none"
            />
          </div>
        )}

        {/* Links List */}
        <div className="mt-4 max-h-[540px] overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <div className="h-28 rounded-xl border border-[#E9D29A]/15 bg-[#040B16]/60 animate-pulse" />
          ) : filteredLinks.length === 0 ? (
            <p className="py-8 text-center text-xs sm:text-sm text-[#C9D8E8]/75">
              No matching gift links found.
            </p>
          ) : (
            filteredLinks.map((link) => {
              const hasRawToken = Boolean(link.demoToken);
              const linkCodeLabel = hasRawToken
                ? `/gift/${link.demoToken}`
                : `HASH-${link.tokenHash.slice(0, 10).toUpperCase()}`;

              return (
                <div
                  key={link.id}
                  className="rounded-xl border border-[#E9D29A]/25 bg-[#040B16]/88 p-3.5 sm:p-4 space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] hover:border-[#E9D29A]/40 transition-colors duration-200"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono-tabular text-xs sm:text-sm font-bold text-[#F8FCFF] truncate">
                        {linkCodeLabel}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[#E9D29A]/35 bg-[#0D213D] px-2.5 py-0.5 text-xs font-semibold text-[#FFF4D6]">
                          {link.rewardTitle || 'Christmas Gift'}
                        </span>

                        {link.status === 'claimed' && (
                          <span className="rounded-md border border-emerald-400/40 bg-[#0E3F24]/70 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                            Claimed
                          </span>
                        )}
                        {link.status === 'unclaimed' && (
                          <span className="rounded-md border border-[#E9D29A]/45 bg-[#E9D29A]/12 px-2.5 py-0.5 text-xs font-semibold text-[#FFF4D6]">
                            Unclaimed
                          </span>
                        )}
                        {link.status === 'expired' && (
                          <span className="rounded-md border border-[#991B1B]/65 bg-[#6D1318]/60 px-2.5 py-0.5 text-xs font-semibold text-rose-200">
                            Expired
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {hasRawToken ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleCopyUrl(`saved_${link.id}`, link.demoToken)}
                            title="Copy full gift link"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E9D29A]/35 bg-[#0D213D] px-2.5 py-1.5 text-xs font-semibold text-[#FFF4D6] hover:border-[#E9D29A] transition-colors cursor-pointer"
                          >
                            {copiedId === `saved_${link.id}` ? (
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
                            className="inline-flex items-center justify-center rounded-lg border border-[#E9D29A]/25 bg-[#081529] p-1.5 text-[#A8DDF5] hover:text-[#E9D29A] transition-colors"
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
                        onClick={() => requestDeleteLink(link)}
                        aria-label={`Delete link ${link.tokenHash}`}
                        className="inline-flex items-center justify-center rounded-lg border border-[#991B1B]/65 bg-[#6D1318]/50 p-1.5 text-rose-200 hover:bg-[#991B1B]/70 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-[#C9D8E8]/85 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {link.customerName && (
                      <span>
                        Customer: <strong className="text-[#F8FCFF]">{link.customerName}</strong>
                      </span>
                    )}
                    {link.campaignName && (
                      <span>
                        Campaign: <span className="text-[#A8DDF5]">{link.campaignName}</span>
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#E9D29A]/12 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#C9D8E8]/80">
                    <span>Created: {formatAdminTimestamp(link.createdAt, timeZone)}</span>
                    <span>
                      Claimed:{' '}
                      {link.claimedAt ? formatAdminTimestamp(link.claimedAt, timeZone) : '—'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <p className="mt-2.5 text-right text-[11px] text-[#C9D8E8]/65">
          Showing latest 300 ({filteredLinks.length} shown)
        </p>
      </section>

      {/* CARD 5 — CAMPAIGNS MANAGEMENT */}
      <section className="rounded-2xl border border-[#E9D29A]/45 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#E9D29A]/90">
              COLLECTION: CAMPAIGNS
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#FFF8E3] via-[#ECD396] to-[#C8A152] bg-clip-text text-transparent">
              CAMPAIGNS MANAGEMENT
            </h2>
            <p className="mt-1 text-xs text-[#C9D8E8]/80">
              Pause or end any campaign to immediately block claims on its gift links.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="rounded-full border border-[#E9D29A]/40 bg-[#0E3F24]/60 px-3 py-1.5 text-xs font-semibold text-[#FFF4D6] tabular-nums shadow-[inset_0_1px_0_rgba(255,246,214,0.14)]">
              {campaigns.length} Total
            </span>
            <button
              type="button"
              onClick={() => setShowNewCampaignForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#FFF8E4]/70 bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-3 py-1.5 text-xs font-bold text-[#040B16] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] hover:brightness-105 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New
            </button>
          </div>
        </div>

        {showNewCampaignForm && (
          <form
            onSubmit={handleCreateCampaign}
            className="mt-4 rounded-xl border border-[#E9D29A]/30 bg-[#040B16]/92 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                placeholder="Campaign name (e.g. Christmas Gala 2026)"
                className="w-full rounded-xl border border-[#E9D29A]/30 bg-[#071324] px-3.5 py-2.5 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 focus:border-[#E9D29A] focus:outline-none"
              />
              <input
                type="date"
                required
                value={newCampaignExpiry}
                onChange={(e) => setNewCampaignExpiry(e.target.value)}
                className="w-full rounded-xl border border-[#E9D29A]/30 bg-[#071324] px-3.5 py-2.5 text-sm font-mono-tabular text-[#F8FCFF] focus:border-[#E9D29A] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewCampaignForm(false)}
                className="rounded-lg border border-[#A8DDF5]/25 px-3 py-1.5 text-xs text-[#C9D8E8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingCampaign}
                className="rounded-lg bg-gradient-to-b from-[#FFF3D1] via-[#E9CF92] to-[#BD913F] px-4 py-1.5 text-xs font-bold text-[#040B16] cursor-pointer disabled:opacity-60"
              >
                {creatingCampaign ? 'Creating...' : 'Create Campaign'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 space-y-3">
          {campaigns.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#C9D8E8]/75">
              No campaigns configured yet.
            </p>
          ) : (
            campaigns.map((camp) => {
              const campLinks = links.filter((l) => l.campaignId === camp.id);
              const claimedCount = campLinks.filter((l) => l.status === 'claimed').length;

              return (
                <div
                  key={camp.id}
                  className="rounded-xl border border-[#E9D29A]/25 bg-[#040B16]/88 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] hover:border-[#E9D29A]/40 transition-colors duration-200"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold tracking-wide text-[#F8FCFF] truncate">
                        {camp.name}
                      </h3>
                      {camp.status === 'active' && (
                        <span className="rounded-md border border-emerald-400/40 bg-[#0E3F24]/70 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                          Active
                        </span>
                      )}
                      {camp.status === 'paused' && (
                        <span className="rounded-md border border-[#E9D29A]/45 bg-[#E9D29A]/12 px-2 py-0.5 text-[11px] font-semibold text-[#FFF4D6]">
                          Paused
                        </span>
                      )}
                      {camp.status === 'ended' && (
                        <span className="rounded-md border border-[#991B1B]/65 bg-[#6D1318]/60 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                          Ended
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-tabular text-[#C9D8E8]/80">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-[#E9D29A]" aria-hidden="true" />
                        Expires:{' '}
                        {camp.expiresAt
                          ? formatAdminTimestamp(camp.expiresAt, timeZone)
                          : 'No expiry'}
                      </span>
                      <span>
                        {campLinks.length} links ({claimedCount} claimed)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {camp.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleCampaignStatus(camp.id, 'active')}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-[#0E3F24]/65 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-[#166534]/80 transition-colors cursor-pointer"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        Start
                      </button>
                    )}
                    {camp.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => void handleCampaignStatus(camp.id, 'paused')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E9D29A]/45 bg-[#E9D29A]/15 px-2.5 py-1.5 text-xs font-semibold text-[#FFF4D6] hover:bg-[#E9D29A]/25 transition-colors cursor-pointer"
                      >
                        <Pause className="h-3 w-3" aria-hidden="true" />
                        Pause
                      </button>
                    )}
                    {camp.status !== 'ended' && (
                      <button
                        type="button"
                        onClick={() => void handleCampaignStatus(camp.id, 'ended')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#991B1B]/65 bg-[#6D1318]/50 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-[#991B1B]/70 transition-colors cursor-pointer"
                      >
                        <Square className="h-3 w-3" aria-hidden="true" />
                        End
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => requestDeleteCampaign(camp)}
                      aria-label={`Delete campaign ${camp.name}`}
                      className="inline-flex items-center justify-center rounded-lg border border-[#991B1B]/65 bg-[#6D1318]/50 p-1.5 text-rose-200 hover:bg-[#991B1B]/70 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <p className="mt-2.5 text-right text-[11px] text-[#C9D8E8]/65">
          Showing latest 300
        </p>
      </section>

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.title || 'Confirm Delete'}
        description={deleteTarget?.description || ''}
        confirmLabel={deleteTarget?.confirmLabel || 'Delete'}
        blockedMessage={deleteTarget?.blockedMessage || null}
        errorMessage={deleteError}
        loading={deletingTarget}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deletingTarget) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      />
    </AdminLayout>
  );
};
