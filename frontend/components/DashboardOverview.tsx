import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import type { AnalyticsSummary, BankScope, HealthStatus } from '../../lib/types.ts';

interface DashboardOverviewProps {
  analytics: AnalyticsSummary | null;
  health: HealthStatus | null;
  bank: BankScope;
  loading: boolean;
  onNavigate: (tab: string) => void;
  onSelectIncident: (incidentId: string) => void;
  onRefresh: () => void;
}

const SEVERITY_COLOR: Record<string, string> = {
  P1: 'text-red-400',
  P2: 'text-amber-400',
  P3: 'text-cyan-400',
  P4: 'text-slate-400',
};

const STATUS_COLOR: Record<string, string> = {
  resolved: 'text-emerald-400',
  open: 'text-amber-300',
  investigating: 'text-cyan-300',
  partial: 'text-violet-300',
  failed: 'text-red-400',
};

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  analytics,
  health,
  bank,
  loading,
  onNavigate,
  onSelectIncident,
  onRefresh,
}) => {
  const activeBankId =
    bank === 'demo' ? health?.demoBankId ?? 'opsmemory-hackathon-demo' : health?.workspaceBankId ?? 'opsmemory-staging-demo';

  const stats = [
    {
      label: 'Total incidents',
      value: analytics ? String(analytics.totalIncidents) : '0',
      sub: bank === 'demo' ? 'Isolated demo bank' : 'Active workspace',
    },
    {
      label: 'Active incidents',
      value: analytics ? String(analytics.activeIncidents) : '0',
      sub: `${analytics?.investigatingIncidents ?? 0} investigating`,
    },
    {
      label: 'Resolved incidents',
      value: analytics ? String(analytics.resolvedIncidents) : '0',
      sub: `${analytics?.retainedMemoriesCount ?? 0} retained in memory`,
    },
    {
      label: 'Recurring incidents',
      value: analytics ? String(analytics.recurringIncidents) : '0',
      sub: 'Matched earlier incident IDs',
    },
    {
      label: 'Avg. resolution time',
      value:
        analytics?.averageResolutionMinutes !== null && analytics?.averageResolutionMinutes !== undefined
          ? analytics.averageResolutionMinutes === 0
            ? '< 1 min'
            : `${analytics.averageResolutionMinutes} min`
          : '—',
      sub: 'From real stored timestamps',
    },
    {
      label: 'Verified memory-assisted',
      value: analytics ? String(analytics.verifiedMemoryAssistedResolutions) : '0',
      sub: `${analytics?.approvedRunbooksCount ?? 0} approved runbooks`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-400">
            Operations Overview · Bank {activeBankId}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Incident Intelligence Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => onNavigate('demo')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10 text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Interactive Demo
          </button>
          <button
            type="button"
            onClick={() => onNavigate('new-incident')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Report Incident
          </button>
        </div>
      </div>

      {/* Hindsight Connection Status Banner */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
            <span>Hindsight Memory Status:</span>
            <span
              className={
                health?.hindsightConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'
              }
            >
              {health?.hindsightConfigured
                ? 'Live Hindsight Cloud Connected'
                : 'Offline Rehearsal Mode (Local Simulation)'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono">
            Bank: {activeBankId} · Endpoint: {health?.hindsightBaseUrl ?? 'https://api.hindsight.ai'} ·{' '}
            {health?.hindsightConfigured
              ? 'RECALL / REFLECT / RETAIN active against Hindsight Cloud.'
              : 'Set HINDSIGHT_API_KEY in server environment to enable live Hindsight Cloud.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Configure / Test Connection →
        </button>
      </div>

      {/* 6 KPI Stat Grid (Strict Tabular Numerals, 100% Real Stored Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-800 bg-[#0B1120] p-5 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-slate-400">{stat.label}</span>
            <span className="font-display text-3xl font-bold text-white tabular-nums mt-2">
              {stat.value}
            </span>
            <span className="font-mono text-xs text-slate-500 mt-2">{stat.sub}</span>
          </div>
        ))}
      </div>

      {/* Empty State Prompt if No Stored Incidents */}
      {analytics && analytics.totalIncidents === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-8 text-center">
          <ShieldAlert className="w-8 h-8 text-cyan-400 mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-white">
            No incidents recorded in this bank yet
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-xl mx-auto">
            All dashboard charts and operational metrics are computed exclusively from stored
            incidents. Report a real or synthetic incident, or walk through the 5-scenario
            Hackathon Interactive Demo to watch Hindsight learn in real time.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('new-incident')}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              Report First Incident
            </button>
            <button
              type="button"
              onClick={() => onNavigate('demo')}
              className="px-5 py-2.5 rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10 text-sm font-semibold cursor-pointer"
            >
              Launch 5-Scenario Interactive Demo
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Severity Distribution Chart */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Incident Severity Distribution
                </h2>
                <p className="text-xs text-slate-400">Actual counts by P1–P4 severity</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Full analytics →
              </button>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.severityDistribution ?? []}>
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
                  <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Frequently Affected Services */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Frequently Affected Services
                </h2>
                <p className="text-xs text-slate-400">
                  Breakdown of total, resolved, and recurring incidents per service
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('memory-explorer')}
                className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Explore memory graph →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-mono text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Service</th>
                    <th className="py-2.5 px-3 font-medium text-right">Total</th>
                    <th className="py-2.5 px-3 font-medium text-right">Resolved</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Recurring</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {(analytics?.affectedServices ?? []).map((svc) => (
                    <tr key={svc.service} className="hover:bg-slate-900/60">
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

          {/* Recent Incident Activity */}
          <div className="lg:col-span-12 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Recent Incident Activity
                </h2>
                <p className="text-xs text-slate-400">Click any incident to open its investigation</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                View all history
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="divide-y divide-slate-800/80">
              {(analytics?.recentActivity ?? []).map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onSelectIncident(row.id)}
                  className="w-full py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-slate-900/50 px-2 rounded-lg cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
                      <span className="text-slate-200">{row.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className={SEVERITY_COLOR[row.severity] || 'text-slate-300'}>
                        {row.severity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{row.service}</span>
                      <span aria-hidden="true">·</span>
                      <span>{row.time}</span>
                    </div>
                    <p className="text-sm font-medium text-white truncate mt-1">{row.title}</p>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs shrink-0">
                    <span className="text-slate-400 tabular-nums">
                      {row.evidenceCount} recalled
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      /
                    </span>
                    <span className={`capitalize font-medium ${STATUS_COLOR[row.status] || 'text-slate-300'}`}>
                      {row.status}
                    </span>
                    {row.memoryRetained && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">
                          /
                        </span>
                        <span className="text-cyan-400">Retained</span>
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
