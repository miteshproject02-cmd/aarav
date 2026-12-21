import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  Eye,
  Mail,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getFreshIdToken } from '../../lib/firebase';
import {
  ADMIN_PROPERTY_STATUSES,
  citiesMatchStrictly,
  formatINR,
  formatTimestamp,
  isVerifiedBadgeEligible,
  normalizeVerificationStatus,
} from '../../lib/format';

interface TrafficStats {
  totalVisitors: number;
  currentMonthVisitors: number;
  todayVisitors: number;
  monthlySeries: Array<{ month: string; visitors: number }>;
  dailySeries: Array<{ date: string; visitors: number }>;
}

type DateRangePreset = 'all' | '7d' | '30d' | '90d' | '1y' | 'custom';

function parseDateMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'string') {
    const t = Date.parse(val);
    return Number.isFinite(t) ? t : 0;
  }
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    return Number((val as { seconds?: number }).seconds || 0) * 1000;
  }
  return 0;
}

export const AdminOverviewCharts: React.FC<{
  onSelectCityProperties: (cityName: string) => void;
}> = ({ onSelectCityProperties }) => {
  const {
    properties,
    cities,
    allUsers,
    allEnquiries,
    allSiteVisits,
    allRequirements,
    allOfficeVisitors,
    financialTransactions,
    auditLogs,
    canAccessTab,
    isSuperAdmin,
    seedSampleCatalogToFirestore,
    removeExpiredListings,
  } = useApp();

  const [preset, setPreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [traffic, setTraffic] = useState<TrafficStats | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  useEffect(() => {
    let active = true;
    const loadTraffic = async () => {
      try {
        const token = await getFreshIdToken();
        if (!token) return;
        const res = await fetch('/api/analytics/traffic', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as TrafficStats;
        if (active) setTraffic(data);
      } catch {
        // leave null on error
      }
    };
    void loadTraffic();
    return () => {
      active = false;
    };
  }, []);

  const rangeBounds = useMemo(() => {
    const now = Date.now();
    if (preset === '7d') return { start: now - 7 * 86400000, end: now };
    if (preset === '30d') return { start: now - 30 * 86400000, end: now };
    if (preset === '90d') return { start: now - 90 * 86400000, end: now };
    if (preset === '1y') return { start: now - 365 * 86400000, end: now };
    if (preset === 'custom') {
      return {
        start: customStart ? Date.parse(customStart) : 0,
        end: customEnd ? Date.parse(customEnd) + 86400000 : now,
      };
    }
    return { start: 0, end: Number.MAX_SAFE_INTEGER };
  }, [preset, customStart, customEnd]);

  const inRange = (val: unknown) => {
    if (preset === 'all') return true;
    const ms = parseDateMs(val);
    if (!ms) return true;
    return ms >= rangeBounds.start && ms <= rangeBounds.end;
  };

  const metrics = useMemo(() => {
    const activeProps = properties.filter(
      (p) => normalizeVerificationStatus(p.verificationStatus) !== 'Archived'
    );
    const availableCount = activeProps.filter(
      (p) => p.availability === 'Available' || isVerifiedBadgeEligible(p.verificationStatus)
    ).length;
    const soldCount = properties.filter(
      (p) =>
        p.availability === 'Sold' ||
        normalizeVerificationStatus(p.verificationStatus) === 'Sold'
    ).length;
    const rentedCount = properties.filter(
      (p) =>
        p.availability === 'Rented' ||
        p.availability === 'Leased' ||
        normalizeVerificationStatus(p.verificationStatus) === 'Rented'
    ).length;

    const totalPortfolioValue = activeProps.reduce((sum, p) => {
      const price = p.listingType === 'buy' ? p.priceInr || 0 : 0;
      return sum + price;
    }, 0);

    const filteredEnquiries = allEnquiries.filter((e) => inRange(e.createdAt));
    const pendingEnquiries = filteredEnquiries.filter(
      (e) => e.status === 'New' || e.status === 'In Review'
    ).length;
    const scheduledVisits = allSiteVisits.filter(
      (v) => (v.status === 'Requested' || v.status === 'Confirmed') && inRange(v.createdAt)
    ).length;

    const cityCounts = cities.map((c) => ({
      city: c.name,
      count: activeProps.filter((p) => citiesMatchStrictly(p.city, c.name)).length,
    }));
    const maxCityCount = Math.max(1, ...cityCounts.map((c) => c.count));

    const statusCounts = ADMIN_PROPERTY_STATUSES.map((st) => ({
      status: st,
      count: properties.filter(
        (p) =>
          normalizeVerificationStatus(p.verificationStatus) === st ||
          p.availability === st
      ).length,
    })).filter((item) => item.count > 0);

    const monthlyFinMap = new Map<string, { revenue: number; expenses: number }>();
    for (const tx of financialTransactions) {
      if (!inRange(tx.transactionDate || tx.createdAt)) continue;
      const month = (tx.transactionDate || new Date().toISOString()).slice(0, 7);
      const entry = monthlyFinMap.get(month) || { revenue: 0, expenses: 0 };
      if (tx.transactionType === 'Business Expense') {
        entry.expenses += tx.expenseAmountInr || tx.paidAmountInr || 0;
      } else {
        entry.revenue += tx.paidAmountInr || tx.commissionAmountInr || tx.dealValueInr || 0;
      }
      monthlyFinMap.set(month, entry);
    }
    const monthlyFinSeries = Array.from(monthlyFinMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, data]) => ({ month, ...data }));

    return {
      totalProps: properties.length,
      availableCount,
      soldCount,
      rentedCount,
      totalPortfolioValue,
      totalEnquiries: filteredEnquiries.length,
      pendingEnquiries,
      scheduledVisits,
      registeredUsers: allUsers.length,
      cityCounts,
      maxCityCount,
      statusCounts,
      monthlyFinSeries,
    };
  }, [properties, cities, allEnquiries, allSiteVisits, allUsers, financialTransactions, preset, rangeBounds]);

  const maxFinVal = Math.max(
    1,
    ...metrics.monthlyFinSeries.flatMap((m) => [m.revenue, m.expenses])
  );

  return (
    <div className="space-y-8">
      {/* Date Filter Bar */}
      <div className="bg-white border border-[#E9E7E2] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#737373] mr-2">
            Analytics Window:
          </span>
          {(
            [
              { id: 'all', label: 'All Time' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
              { id: '1y', label: '1 Year' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreset(item.id)}
              className={`px-3 py-1.5 text-xs font-medium border whitespace-nowrap ${
                preset === item.id
                  ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                  : 'bg-[#F8F6F1] text-[#525252] border-[#E9E7E2] hover:border-[#171717]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2]"
            />
            <span className="text-[#737373]">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2]"
            />
          </div>
        )}
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Properties', value: metrics.totalProps, icon: Building2 },
          { label: 'Available Properties', value: metrics.availableCount, icon: Building2 },
          { label: 'Sold Properties', value: metrics.soldCount, icon: TrendingUp },
          { label: 'Rented / Leased', value: metrics.rentedCount, icon: TrendingUp },
          {
            label: 'Total Portfolio Value',
            value: metrics.totalPortfolioValue > 0 ? formatINR(metrics.totalPortfolioValue) : '₹0',
            icon: BarChart3,
          },
          { label: 'Customer Enquiries', value: metrics.totalEnquiries, icon: Mail },
          { label: 'Pending Enquiries', value: metrics.pendingEnquiries, icon: Mail },
          { label: 'Scheduled Site Visits', value: metrics.scheduledVisits, icon: Calendar },
          { label: 'Registered Customers', value: metrics.registeredUsers, icon: Users },
          {
            label: 'Monthly Visitors (Tracked)',
            value: traffic ? traffic.currentMonthVisitors : '0',
            sub: traffic ? `Total: ${traffic.totalVisitors} · Today: ${traffic.todayVisitors}` : 'Live server counter',
            icon: Eye,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white border border-[#E9E7E2] p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#737373]">
                  {kpi.label}
                </p>
                <Icon className="w-3.5 h-3.5 text-[#A6864C] shrink-0" />
              </div>
              <p className="mt-2 font-serif text-2xl sm:text-3xl tabular-nums text-[#171717]">
                {kpi.value}
              </p>
              {'sub' in kpi && kpi.sub && (
                <p className="text-[11px] text-[#737373] mt-1 font-mono">{kpi.sub}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive SVG Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* City-wise Distribution Chart */}
        <div className="lg:col-span-7 bg-white border border-[#E9E7E2] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl">City-Wise Property Distribution</h2>
              <p className="text-xs text-[#5C5C5C]">
                Click any city bar to filter inventory directly ({cities.length} active markets)
              </p>
            </div>
            <span className="text-xs font-mono text-[#A6864C]">Indore Priority #1</span>
          </div>

          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {metrics.cityCounts.map((item) => {
              const pct = Math.max(4, Math.round((item.count / metrics.maxCityCount) * 100));
              return (
                <button
                  key={item.city}
                  type="button"
                  onClick={() => onSelectCityProperties(item.city)}
                  className="w-full text-left group flex items-center gap-3 hover:bg-[#F8F6F1] p-1.5 transition-colors"
                >
                  <span className="w-28 text-xs font-medium text-[#171717] truncate shrink-0">
                    {item.city}
                  </span>
                  <div className="flex-1 h-5 bg-[#F8F6F1] border border-[#E9E7E2] overflow-hidden">
                    <div
                      className="h-full bg-[#171717] group-hover:bg-[#A6864C] transition-colors"
                      style={{ width: `${item.count === 0 ? 0 : pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-mono text-xs tabular-nums font-semibold">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sales & Rental Performance SVG Chart + Status Breakdown */}
        <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6 space-y-5">
          <div>
            <h2 className="font-serif text-2xl">Sales &amp; Rental Performance</h2>
            <p className="text-xs text-[#5C5C5C]">
              Monthly recorded revenue vs expenses from the Financial Ledger
            </p>
          </div>

          {metrics.monthlyFinSeries.length === 0 ? (
            <div className="p-6 bg-[#F8F6F1] border border-[#E9E7E2] text-xs text-[#5C5C5C] text-center">
              No financial transactions recorded in this window yet. Recorded sales, rentals, commissions, and expenses will chart automatically here.
            </div>
          ) : (
            <div className="space-y-2">
              <svg viewBox="0 0 360 150" className="w-full h-40 overflow-visible">
                {metrics.monthlyFinSeries.map((row, idx) => {
                  const slotWidth = 340 / Math.max(1, metrics.monthlyFinSeries.length);
                  const xBase = 10 + idx * slotWidth;
                  const revH = Math.round((row.revenue / maxFinVal) * 100);
                  const expH = Math.round((row.expenses / maxFinVal) * 100);
                  return (
                    <g key={row.month}>
                      <rect
                        x={xBase + 6}
                        y={115 - revH}
                        width={Math.min(18, slotWidth * 0.35)}
                        height={Math.max(2, revH)}
                        fill="#171717"
                      />
                      <rect
                        x={xBase + 26}
                        y={115 - expH}
                        width={Math.min(18, slotWidth * 0.35)}
                        height={Math.max(2, expH)}
                        fill="#C6A66B"
                      />
                      <text
                        x={xBase + 22}
                        y={135}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#666666"
                      >
                        {row.month.slice(2)}
                      </text>
                    </g>
                  );
                })}
                <line x1="0" y1="115" x2="360" y2="115" stroke="#E9E7E2" strokeWidth="1" />
              </svg>
              <div className="flex items-center gap-4 text-[11px] text-[#525252]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#171717] inline-block" /> Recorded Revenue
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#C6A66B] inline-block" /> Business Expenses
                </span>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#E9E7E2] space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#737373]">
              Workflow Status Breakdown · {allRequirements.length} Live Requirements · {allOfficeVisitors.length} Office Visitors
            </p>
            <div className="flex flex-wrap gap-2">
              {metrics.statusCounts.map((s) => (
                <span
                  key={s.status}
                  className="px-2.5 py-1 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono"
                >
                  {s.status}: <strong>{s.count}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Maintenance & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {canAccessTab('properties') && (
          <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6 space-y-4">
            <h2 className="font-serif text-2xl">Database Sync &amp; Cleanup</h2>
            <p className="text-xs text-[#5C5C5C]">
              Sync grounded {cities.length}-city reference listings into Firestore or purge closed/unavailable inventory.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={syncing}
                onClick={async () => {
                  setSyncing(true);
                  try {
                    await seedSampleCatalogToFirestore();
                  } finally {
                    setSyncing(false);
                  }
                }}
                className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium disabled:opacity-50"
              >
                {syncing ? 'Syncing...' : 'Sync Pan-India Catalog'}
              </button>
              <button
                type="button"
                disabled={cleaning}
                onClick={async () => {
                  setCleaning(true);
                  try {
                    await removeExpiredListings();
                  } finally {
                    setCleaning(false);
                  }
                }}
                className="px-4 py-2.5 border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-50"
              >
                {cleaning ? 'Cleaning...' : 'Remove Unavailable Listings'}
              </button>
            </div>
          </div>
        )}

        <div className={`${canAccessTab('properties') ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-[#E9E7E2] p-6 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl inline-flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#A6864C]" />
              Recent Administrative Activity
            </h2>
            <span className="text-xs font-mono text-[#737373]">
              {isSuperAdmin ? `${auditLogs.length} logged events` : 'Super Admin Audit Stream'}
            </span>
          </div>

          {!isSuperAdmin ? (
            <p className="text-xs text-[#5C5C5C]">
              Full immutable audit history is restricted to Super Admin (Arun Khandelwal). Your actions are automatically audited.
            </p>
          ) : auditLogs.length === 0 ? (
            <p className="text-xs text-[#5C5C5C]">
              No administrative actions logged yet. Property edits, CRM updates, and financial entries will appear here.
            </p>
          ) : (
            <div className="divide-y divide-[#E9E7E2] max-h-60 overflow-y-auto text-xs">
              {auditLogs.slice(0, 10).map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-[#A6864C] mr-2">
                      {log.action}
                    </span>
                    <span className="text-[#171717]">{log.summary}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#737373]">
                    {log.actorName} ({log.actorRole}) · {formatTimestamp(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
