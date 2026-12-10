import React, { useEffect, useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminTimezone } from '../contexts/AdminTimezoneContext';
import { giftDataService, isPermissionError } from '../services/giftDataService';
import type { ClaimRecord } from '../types/christmas';
import { formatAdminTimestamp } from '../utils/dateTime';

export const AdminClaimsPage: React.FC = () => {
  const { timeZone } = useAdminTimezone();
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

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
    if (!q) return claims;
    return claims.filter(
      (c) =>
        c.customerName.toLowerCase().includes(q) ||
        c.rewardTitle.toLowerCase().includes(q) ||
        c.campaignName.toLowerCase().includes(q)
    );
  }, [claims, query]);

  const handleExportCsv = () => {
    const headers = ['Customer', 'Reward', 'Campaign', 'Claimed At', 'Link ID'];
    const rows = filtered.map((c) => [
      `"${c.customerName.replace(/"/g, '""')}"`,
      `"${c.rewardTitle.replace(/"/g, '""')}"`,
      `"${c.campaignName.replace(/"/g, '""')}"`,
      c.claimedAt,
      c.linkId,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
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
      <div className="w-full max-w-full rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0D1F3A]/96 via-[#081427]/98 to-[#050D1A]/99 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_18px_46px_rgba(2,6,14,0.62)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9D29A]/15 px-4 py-4 sm:px-6">
          <div className="relative w-full sm:flex-1 sm:max-w-sm min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C9D8E8]/60"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search claims by customer, reward, or campaign..."
              className="w-full rounded-xl border border-[#E9D29A]/25 bg-[#040B16]/95 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#F8FCFF] placeholder:text-[#C9D8E8]/45 focus:border-[#E9D29A] focus:ring-1 focus:ring-[#E9D29A]/35 focus:outline-none transition-all duration-200"
            />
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

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E9D29A]/15 text-xs font-medium text-[#E9D29A]/90">
                <th className="px-4 py-3.5 sm:pl-6 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Reward Awarded</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Campaign</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Claimed At</th>
                <th className="px-4 py-3.5 sm:pr-6 whitespace-nowrap">Link Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9D29A]/10 text-sm">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-[#C9D8E8]">
                    Loading claim records...
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-[#C9D8E8]">
                    No claimed gifts recorded yet.
                  </td>
                </tr>
              )}
              {!loading &&
                filtered.map((claim) => (
                  <tr key={claim.id} className="hover:bg-[#102B4C]/35 transition-colors">
                    <td className="px-4 py-3.5 sm:pl-6 font-medium text-[#F8FCFF] max-w-[140px] truncate">
                      {claim.customerName}
                    </td>
                    <td className="px-4 py-3.5 text-[#E9D29A] font-medium max-w-[180px] truncate">
                      {claim.rewardTitle}
                    </td>
                    <td className="px-4 py-3.5 text-[#C9D8E8] max-w-[180px] truncate">
                      {claim.campaignName}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#C9D8E8]/85 whitespace-nowrap">
                      {formatAdminTimestamp(claim.claimedAt, timeZone)}
                    </td>
                    <td className="px-4 py-3.5 sm:pr-6 font-mono-tabular text-xs text-[#A8DDF5]/80 max-w-[140px] truncate">
                      {claim.linkId}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};
