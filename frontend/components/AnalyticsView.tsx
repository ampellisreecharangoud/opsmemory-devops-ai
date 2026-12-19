import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import type { AnalyticsSummary } from '../../lib/types.ts';

interface AnalyticsViewProps {
  analytics: AnalyticsSummary | null;
  loading: boolean;
  onRefresh: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  analytics,
  loading,
  onRefresh,
}) => {
  const outcomeData = analytics
    ? [
        { label: 'Resolved', count: analytics.resolvedIncidents },
        { label: 'Active / Open', count: analytics.activeIncidents },
        { label: 'Partial', count: analytics.partialIncidents },
        { label: 'Failed', count: analytics.failedIncidents },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cyan-400">
            100% Real Stored Records · Zero Fabricated Projections
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Operational Analytics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Every chart and rate below is calculated directly from persisted incident timestamps,
            verified outcomes, and recalled evidence counts.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium whitespace-nowrap self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh Metrics
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Incidents', value: analytics?.totalIncidents ?? 0 },
          {
            label: 'Retained in Memory',
            value: analytics?.retainedMemoriesCount ?? 0,
          },
          {
            label: 'Memory-Assisted Resolutions',
            value: analytics?.verifiedMemoryAssistedResolutions ?? 0,
          },
          {
            label: 'Avg Resolution Time',
            value:
              analytics?.averageResolutionMinutes !== null &&
              analytics?.averageResolutionMinutes !== undefined
                ? analytics.averageResolutionMinutes === 0
                  ? '< 1 min'
                  : `${analytics.averageResolutionMinutes} min`
                : '—',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-800 bg-[#0B1120] p-5"
          >
            <p className="text-xs text-slate-400">{card.label}</p>
            <p className="font-display text-3xl font-bold text-white tabular-nums mt-2">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {!analytics || analytics.totalIncidents === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-8 text-center text-sm text-slate-400">
          No stored incidents in this bank yet. Report incidents or run the Interactive Demo to
          populate real analytics.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Incident Trends */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Incident & Memory-Assisted Resolution Trends
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Grouped by stored incident date (UTC)
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total Reported"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#34d399"
                    fill="#34d399"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="memoryAssisted"
                    name="Memory-Assisted"
                    stroke="#22d3ee"
                    fill="#22d3ee"
                    fillOpacity={0.25}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Outcome Distribution */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Resolution Outcome Breakdown
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Verified outcomes recorded by engineers
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={outcomeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="count" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Severity Distribution */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Severity Distribution (P1–P4)
            </h2>
            <p className="text-xs text-slate-400 mb-4">Stored incidents by priority tier</p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.severityDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="severity" stroke="#94a3b8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="count" fill="#a78bfa" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Affected Services Table */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Service Reliability & Recurrence Breakdown
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Recurrence counts incidents where memory recalled an earlier incident ID
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 font-mono text-xs text-slate-400">
                    <th className="py-2 pr-4 font-medium">Service</th>
                    <th className="py-2 px-3 font-medium text-right">Total</th>
                    <th className="py-2 px-3 font-medium text-right">Resolved</th>
                    <th className="py-2 pl-3 font-medium text-right">Recurring</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {analytics.affectedServices.map((svc) => (
                    <tr key={svc.service}>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-200">{svc.service}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-white">{svc.total}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-emerald-400">
                        {svc.resolved}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-cyan-300">
                        {svc.recurring}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
