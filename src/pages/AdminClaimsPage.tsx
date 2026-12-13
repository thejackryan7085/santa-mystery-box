import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Download, Search } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminTimezone } from '../contexts/AdminTimezoneContext';
import { giftDataService, isPermissionError } from '../services/giftDataService';
import type { ClaimRecord } from '../types/christmas';
import { formatAdminTimestamp } from '../utils/dateTime';
import { formatCsvCell } from '../utils/csv';

type ClaimStatusFilter = 'all' | 'fulfilled' | 'pending';

function getClaimCode(claim: ClaimRecord): string {
  return (claim.claimCode || claim.linkId.slice(0, 8)).toUpperCase();
}

export const AdminClaimsPage: React.FC = () => {
  const { timeZone } = useAdminTimezone();
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ClaimStatusFilter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setAuthError(null);
      try {
        const data = await giftDataService.listClaims();
        if (!active) return;
        setClaims(data);
      } catch (err) {
        if (!active) return;
        if (isPermissionError(err)) {
          setAuthError('You are not an authorized admin');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return claims.filter((c) => {
      const isFulfilled = Boolean(c.fulfilled);
      if (statusFilter === 'fulfilled' && !isFulfilled) return false;
      if (statusFilter === 'pending' && isFulfilled) return false;
      if (!q) return true;
      const code = getClaimCode(c).toLowerCase();
      return (
        c.customerName.toLowerCase().includes(q) ||
        code.includes(q) ||
        c.rewardTitle.toLowerCase().includes(q) ||
        c.campaignName.toLowerCase().includes(q)
      );
    });
  }, [claims, query, statusFilter]);

  const handleToggleFulfilled = async (claim: ClaimRecord) => {
    if (togglingId) return;
    const nextFulfilled = !claim.fulfilled;
    setTogglingId(claim.id);
    setActionError(null);
    try {
      await giftDataService.setClaimFulfilled(claim.id, nextFulfilled);
      setClaims((prev) =>
        prev.map((c) => (c.id === claim.id ? { ...c, fulfilled: nextFulfilled } : c))
      );
    } catch (err) {
      if (isPermissionError(err)) {
        setAuthError('You are not an authorized admin');
      } else {
        setActionError(
          err instanceof Error ? err.message : 'Unable to update claim status right now.'
        );
      }
    } finally {
      setTogglingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Customer',
      'Claim Code',
      'Reward',
      'Campaign',
      'Status',
      'Claimed At',
      'Link ID',
    ];
    const rows = filtered.map((c) => [
      c.customerName,
      getClaimCode(c),
      c.rewardTitle,
      c.campaignName,
      c.fulfilled ? 'Fulfilled' : 'Pending',
      c.claimedAt,
      c.linkId,
    ]);
    const csv = [
      headers.map(formatCsvCell).join(','),
      ...rows.map((r) => r.map(formatCsvCell).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `victoria-smith-claims-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Claims" authError={authError}>
      <div className="w-full max-w-full rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0A192F]/96 via-[#050F20]/98 to-[#030812]/99 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9D29A]/15 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
            <div className="relative w-full sm:flex-1 sm:max-w-sm min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C9D8E8]/60"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search customer, claim code, reward..."
                className="w-full rounded-xl border border-[#E9D29A]/25 bg-[#040B16]/95 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E9D29A]/25 bg-[#040B16] p-1 max-w-full">
              {(['all', 'pending', 'fulfilled'] as const).map((status) => (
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
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9D29A]/38 bg-gradient-to-r from-[#0E3F24]/55 to-[#0D213D] px-4 py-2 text-xs font-semibold text-[#FFF4D6] hover:border-[#E9D29A] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Claims CSV ({filtered.length})
          </button>
        </div>

        {actionError && (
          <div
            role="alert"
            className="border-b border-rose-500/30 bg-[#7F1D1D]/25 px-4 py-2.5 text-xs text-rose-200 sm:px-6"
          >
            {actionError}
          </div>
        )}

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E9D29A]/15 text-xs font-medium text-[#E9D29A]/90">
                <th className="px-4 py-3.5 sm:pl-6 whitespace-nowrap">Claim Code</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Reward Awarded</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Campaign</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Fulfilment</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Claimed At</th>
                <th className="px-4 py-3.5 sm:pr-6 whitespace-nowrap">Link Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9D29A]/10 text-sm">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-[#C9D8E8]">
                    Loading claim records...
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-[#C9D8E8]">
                    No claimed gifts matching your filter.
                  </td>
                </tr>
              )}
              {!loading &&
                filtered.map((claim) => {
                  const claimCode = getClaimCode(claim);
                  const isFulfilled = Boolean(claim.fulfilled);
                  const isUpdating = togglingId === claim.id;

                  return (
                    <tr key={claim.id} className="hover:bg-[#102B4C]/35 transition-colors">
                      <td className="px-4 py-3.5 sm:pl-6 font-mono-tabular text-xs font-bold tracking-[0.08em] text-[#FFF4D6] whitespace-nowrap">
                        {claimCode}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#F8FCFF] max-w-[140px] truncate">
                        {claim.customerName}
                      </td>
                      <td className="px-4 py-3.5 text-[#E9D29A] font-medium max-w-[180px] truncate">
                        {claim.rewardTitle}
                      </td>
                      <td className="px-4 py-3.5 text-[#C9D8E8] max-w-[180px] truncate">
                        {claim.campaignName}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleToggleFulfilled(claim)}
                          disabled={isUpdating}
                          aria-pressed={isFulfilled}
                          title={
                            isFulfilled
                              ? 'Click to mark as Pending'
                              : 'Click to mark as Fulfilled'
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-55 ${
                            isFulfilled
                              ? 'border-emerald-400/45 bg-[#14532D]/65 text-emerald-200 hover:bg-[#14532D]/85'
                              : 'border-[#E9D29A]/45 bg-[#E9D29A]/15 text-[#FFF4D6] hover:bg-[#E9D29A]/25'
                          }`}
                        >
                          {isFulfilled ? (
                            <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                          ) : (
                            <Clock className="h-3 w-3 text-[#E9D29A]" aria-hidden="true" />
                          )}
                          <span>{isFulfilled ? 'Fulfilled' : 'Pending'}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#C9D8E8]/85 whitespace-nowrap">
                        {formatAdminTimestamp(claim.claimedAt, timeZone)}
                      </td>
                      <td className="px-4 py-3.5 sm:pr-6 font-mono-tabular text-xs text-[#A8DDF5]/80 max-w-[140px] truncate">
                        {claim.linkId}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#E9D29A]/12 px-4 py-2.5 text-[11px] text-[#C9D8E8]/65 sm:px-6">
          Showing latest 300 ({filtered.length} shown)
        </div>
      </div>
    </AdminLayout>
  );
};
