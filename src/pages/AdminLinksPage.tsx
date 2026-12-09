import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { giftDataService } from '../services/giftDataService';
import type { Campaign, GiftLink } from '../types/christmas';

type FilterStatus = 'all' | 'unclaimed' | 'claimed' | 'expired';

function defaultExpiryDateValue(): string {
  const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const AdminLinksPage: React.FC = () => {
  const [links, setLinks] = useState<GiftLink[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  // Batch generator state
  const [batchSize, setBatchSize] = useState<1 | 10 | 50 | 100>(1);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [customCampaignName, setCustomCampaignName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [expiryDate, setExpiryDate] = useState(defaultExpiryDateValue);
  const [generating, setGenerating] = useState(false);
  const [lastBatchMessage, setLastBatchMessage] = useState<string | null>(null);

  // Filter & search state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [linksData, campsData] = await Promise.all([
      giftDataService.listGiftLinks(),
      giftDataService.listCampaigns(),
    ]);
    setLinks(linksData);
    setCampaigns(campsData);
    if (!selectedCampaignId && campsData.length > 0) {
      const active = campsData.find((c) => c.status === 'active') || campsData[0];
      setSelectedCampaignId(active.id);
    }
    setLoading(false);
  }, [selectedCampaignId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.demoToken.toLowerCase().includes(q) ||
        l.campaignName.toLowerCase().includes(q) ||
        (l.rewardTitle && l.rewardTitle.toLowerCase().includes(q))
      );
    });
  }, [links, searchQuery, statusFilter]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setLastBatchMessage(null);
    const expiresAt = new Date(`${expiryDate}T23:59:59`).toISOString();
    const created = await giftDataService.generateGiftLinksBatch({
      count: batchSize,
      campaignId: selectedCampaignId,
      customCampaignName: customCampaignName.trim() || undefined,
      customerName: customerName.trim() || undefined,
      expiresAt,
    });
    setCustomerName('');
    setCustomCampaignName('');
    setLastBatchMessage(
      `Generated ${created.length} unique ${created.length === 1 ? 'link' : 'links'}.`
    );
    setGenerating(false);
    await loadData();
  };

  const handleCopy = async (link: GiftLink) => {
    const fullUrl = `${window.location.origin}/gift/${link.demoToken}`;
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
      'Campaign',
      'Status',
      'Reward',
      'Created At',
      'Claimed At',
      'Expires At',
    ];
    const rows = filteredLinks.map((l) => [
      `"${(l.customerName || '').replace(/"/g, '""')}"`,
      `"${window.location.origin}/gift/${l.demoToken}"`,
      `"${l.campaignName.replace(/"/g, '""')}"`,
      l.status,
      `"${(l.rewardTitle || '').replace(/"/g, '""')}"`,
      l.createdAt,
      l.claimedAt || '',
      l.expiresAt,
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
    await giftDataService.deleteGiftLink(id);
    await loadData();
  };

  return (
    <AdminLayout title="Gift Links">
      {/* Batch Link Generator */}
      <section className="rounded-2xl border border-[#A8DDF5]/15 bg-[#0B1D36]/90 p-5 sm:p-6 shadow-[0_8px_28px_rgba(0,0,0,0.28)]">
        <div className="mb-4">
          <h2 className="font-sans text-base sm:text-lg font-semibold text-[#F8FCFF]">
            Unique Gift Link Generator
          </h2>
          <p className="text-xs sm:text-sm text-[#C9D8E8]/80">
            Generate cryptographically random one-time links with SHA-256 verification.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          {/* Batch Size */}
          <div>
            <span className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
              Batch Count
            </span>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#A8DDF5]/20 bg-[#071426] p-1">
              {([1, 10, 50, 100] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setBatchSize(count)}
                  className={`rounded-lg py-2 text-xs font-semibold font-mono-tabular transition-colors cursor-pointer ${
                    batchSize === count
                      ? 'bg-[#E9D29A] text-[#071426]'
                      : 'text-[#C9D8E8] hover:text-[#F8FCFF]'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {/* Campaign Select or Custom */}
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
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>
          </div>

          {/* Optional Custom Campaign Name */}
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

          {/* Expiry Date */}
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

          {/* Optional Customer Name */}
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="customer-name" className="block text-xs font-medium text-[#C9D8E8] mb-1.5">
              Customer Name (Optional)
            </label>
            <input
              id="customer-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Clara Oswald (leave blank for anonymous guest codes)"
              className="w-full rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-3.5 py-2.5 text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/40 focus:border-[#E9D29A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F5E2B2] via-[#E9D29A] to-[#C9A45C] px-5 py-2.5 text-sm font-bold text-[#071426] shadow-md hover:scale-[1.01] transition-transform cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {generating ? 'Generating...' : `Generate ${batchSize} ${batchSize === 1 ? 'Link' : 'Links'}`}
          </button>
        </form>

        {lastBatchMessage && (
          <p className="mt-3 text-xs font-medium text-emerald-300">{lastBatchMessage}</p>
        )}
      </section>

      {/* Links Directory & Controls */}
      <section className="mt-6 w-full max-w-full rounded-2xl border border-[#A8DDF5]/15 bg-[#0B1D36]/90 shadow-[0_8px_28px_rgba(0,0,0,0.28)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A8DDF5]/12 px-4 py-4 sm:px-6">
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

            {/* Segmented Status Filter */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#A8DDF5]/15 bg-[#071426] p-1 max-w-full">
              {(['all', 'unclaimed', 'claimed', 'expired'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-[#102B4C] text-[#E9D29A]'
                      : 'text-[#C9D8E8]/75 hover:text-[#F8FCFF]'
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
            className="inline-flex items-center gap-2 rounded-xl border border-[#A8DDF5]/25 bg-[#102B4C] px-4 py-2 text-xs font-semibold text-[#F8FCFF] hover:border-[#E9D29A]/60 hover:text-[#E9D29A] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download CSV ({filteredLinks.length})
          </button>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#A8DDF5]/10 text-xs font-medium text-[#C9D8E8]/75">
                <th className="px-4 py-3.5 sm:pl-6 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Gift Link</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Reward</th>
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
                filteredLinks.map((link) => (
                  <tr key={link.id} className="hover:bg-[#102B4C]/35 transition-colors">
                    <td className="px-4 py-3.5 sm:pl-6 font-medium text-[#F8FCFF]">
                      <div className="max-w-[140px] truncate">{link.customerName}</div>
                      <div className="max-w-[140px] truncate text-[11px] text-[#C9D8E8]/65">
                        {link.campaignName}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#A8DDF5]">
                      <span
                        className="block max-w-[140px] xl:max-w-[180px] truncate"
                        title={`/gift/${link.demoToken}`}
                      >
                        /gift/{link.demoToken}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap shrink-0">
                      {link.status === 'claimed' && (
                        <span className="inline-flex items-center rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                          Claimed
                        </span>
                      )}
                      {link.status === 'unclaimed' && (
                        <span className="inline-flex items-center rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-200">
                          Unclaimed
                        </span>
                      )}
                      {link.status === 'expired' && (
                        <span className="inline-flex items-center rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-300">
                          Expired
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[#C9D8E8]">
                      <span className="block max-w-[150px] truncate">
                        {link.rewardTitle || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#C9D8E8]/80 whitespace-nowrap">
                      {formatShortDate(link.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#C9D8E8]/80 whitespace-nowrap">
                      {formatShortDate(link.claimedAt)}
                    </td>
                    <td className="px-4 py-3.5 sm:pr-6 text-right whitespace-nowrap shrink-0">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleCopy(link)}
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
                          className="inline-flex items-center justify-center rounded-lg border border-[#A8DDF5]/20 bg-[#071426] p-1.5 text-[#A8DDF5] hover:border-[#E9D29A]/50 hover:text-[#E9D29A] shrink-0"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleDelete(link.id)}
                          aria-label={`Delete link ${link.demoToken}`}
                          className="inline-flex items-center justify-center rounded-lg border border-rose-400/20 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
};
