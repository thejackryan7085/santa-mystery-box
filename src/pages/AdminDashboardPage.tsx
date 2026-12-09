import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  Layers,
  Link2,
  TimerOff,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { giftDataService } from '../services/giftDataService';
import type { DashboardKPIs, GiftLink } from '../types/christmas';

function formatClaimedDate(iso: string | null): string {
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

export const AdminDashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [recentLinks, setRecentLinks] = useState<GiftLink[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const [kpiData, linksData] = await Promise.all([
        giftDataService.getDashboardKPIs(),
        giftDataService.listGiftLinks(),
      ]);
      if (!active) return;
      setKpis(kpiData);
      setRecentLinks(linksData.slice(0, 8));
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async (link: GiftLink) => {
    const fullUrl = `${window.location.origin}/gift/${link.demoToken}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(link.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const kpiCards = kpis
    ? [
        {
          label: 'Total Gift Links',
          value: kpis.totalGiftLinks,
          icon: Link2,
          iconClass: 'text-[#A8DDF5] border-[#A8DDF5]/30 bg-[#A8DDF5]/10',
        },
        {
          label: 'Claimed Gifts',
          value: kpis.claimedGifts,
          icon: CheckCircle2,
          iconClass: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10',
        },
        {
          label: 'Unclaimed Gifts',
          value: kpis.unclaimedGifts,
          icon: Clock,
          iconClass: 'text-[#E9D29A] border-[#E9D29A]/30 bg-[#E9D29A]/10',
        },
        {
          label: 'Active Rewards',
          value: kpis.activeRewards,
          icon: Gift,
          iconClass: 'text-purple-300 border-purple-300/30 bg-purple-300/10',
        },
        {
          label: 'Expired Links',
          value: kpis.expiredLinks,
          icon: TimerOff,
          iconClass: 'text-rose-300 border-rose-300/30 bg-rose-300/10',
        },
        {
          label: 'Total Campaigns',
          value: kpis.totalCampaigns,
          icon: Layers,
          iconClass: 'text-sky-300 border-sky-300/30 bg-sky-300/10',
        },
      ]
    : [];

  return (
    <AdminLayout title="Dashboard">
      {/* 6 Overview KPI Cards */}
      <section aria-label="Overview metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
        {loading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 rounded-2xl border border-[#A8DDF5]/12 bg-[#0B1D36] p-6 animate-pulse"
              />
            ))
          : kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[#A8DDF5]/15 bg-[#0B1D36]/90 p-5 sm:p-6 shadow-[0_8px_28px_rgba(0,0,0,0.28)]"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[#C9D8E8]/85 truncate">
                      {card.label}
                    </p>
                    <p className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FCFF] tabular-nums">
                      {card.value.toLocaleString()}
                    </p>
                  </div>
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${card.iconClass}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
              );
            })}
      </section>

      {/* Recent Gift Links Table (Contained scrollable card, zero overflow) */}
      <section className="mt-7 w-full max-w-full rounded-2xl border border-[#A8DDF5]/15 bg-[#0B1D36]/90 shadow-[0_8px_28px_rgba(0,0,0,0.28)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A8DDF5]/12 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-[#F8FCFF]">
              Recent Gift Links
            </h2>
            <p className="text-xs text-[#C9D8E8]/75">
              Latest customer invitations and reward claim status
            </p>
          </div>
          <Link
            to="/admin/links"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#A8DDF5]/25 bg-[#102B4C] px-3.5 py-2 text-xs font-medium text-[#F8FCFF] hover:border-[#E9D29A]/60 hover:text-[#E9D29A] transition-colors whitespace-nowrap shrink-0"
          >
            View All
          </Link>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#A8DDF5]/10 text-xs font-medium text-[#C9D8E8]/75">
                <th className="px-4 py-3.5 sm:pl-6 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Gift Link</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Reward</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Claimed At</th>
                <th className="px-4 py-3.5 sm:pr-6 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A8DDF5]/10 text-sm">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-xs text-[#C9D8E8]">
                    Loading recent gift links...
                  </td>
                </tr>
              )}
              {!loading && recentLinks.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#C9D8E8]">
                    No gift links created yet. Generate your first batch in Gift Links.
                  </td>
                </tr>
              )}
              {!loading &&
                recentLinks.map((link) => (
                  <tr
                    key={link.id}
                    className="hover:bg-[#102B4C]/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 sm:pl-6 font-medium text-[#F8FCFF] max-w-[140px] truncate">
                      {link.customerName || 'Holiday Guest'}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#A8DDF5]">
                      <span
                        className="block max-w-[145px] xl:max-w-[200px] truncate"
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
                    <td className="px-4 py-3.5 text-[#C9D8E8] max-w-[160px] truncate">
                      {link.rewardTitle || '—'}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#C9D8E8]/85 whitespace-nowrap">
                      {formatClaimedDate(link.claimedAt)}
                    </td>
                    <td className="px-4 py-3.5 sm:pr-6 text-right whitespace-nowrap shrink-0">
                      <div className="inline-flex items-center gap-1.5">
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
                          title="Open gift link in new tab"
                          className="inline-flex items-center justify-center rounded-lg border border-[#A8DDF5]/20 bg-[#071426] p-1.5 text-[#A8DDF5] hover:border-[#E9D29A]/50 hover:text-[#E9D29A] shrink-0"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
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
