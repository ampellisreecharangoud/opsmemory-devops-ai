import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GitCompare,
  History,
  Home,
  LayoutDashboard,
  Menu,
  Network,
  Play,
  PlusCircle,
  Settings,
  X,
} from 'lucide-react';
import type { BankScope, HealthStatus } from '../../lib/types.ts';

export type DashboardTab =
  | 'dashboard'
  | 'new-incident'
  | 'history'
  | 'memory-impact'
  | 'memory-explorer'
  | 'runbooks'
  | 'analytics'
  | 'demo'
  | 'settings';

interface DashboardShellProps {
  activeTab: DashboardTab;
  bank: BankScope;
  health: HealthStatus | null;
  incidentCount: number;
  runbookCount: number;
  onSelectTab: (tab: DashboardTab) => void;
  onChangeBank: (bank: BankScope) => void;
  onBackToLanding: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'new-incident', label: 'New Incident', icon: PlusCircle },
  { id: 'history', label: 'Incident History', icon: History },
  { id: 'memory-impact', label: 'Memory Impact', icon: GitCompare },
  { id: 'memory-explorer', label: 'Memory Explorer', icon: Network },
  { id: 'runbooks', label: 'Runbook Library', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'demo', label: 'Interactive Demo', icon: Play },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#050814] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg rounded-xl border border-red-500/40 bg-[#0B1120] p-6 space-y-3">
            <h1 className="font-display text-lg font-bold text-white">
              Something went wrong rendering this view
            </h1>
            <p className="text-sm text-slate-300">{this.state.error.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  activeTab,
  bank,
  health,
  incidentCount,
  runbookCount,
  onSelectTab,
  onChangeBank,
  onBackToLanding,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const selectAndClose = (tab: DashboardTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen border-r border-slate-800/90 bg-[#070C1A] shrink-0 transition-[width] duration-200 no-print ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-800/90 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2.5 font-display font-bold text-base text-white truncate cursor-pointer"
            title="OpsMemory AI — Back to Landing"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 36 36"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              className="text-cyan-400 shrink-0"
              aria-hidden="true"
            >
              <path d="M18 3 33 11 18 19 3 11Z M3 18l15 8 15-8M3 25l15 8 15-8" />
            </svg>
            {!collapsed && <span className="truncate">OpsMemory AI</span>}
          </button>
          <button
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/70 cursor-pointer shrink-0"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav aria-label="Dashboard sections" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const count =
              id === 'history' ? incidentCount : id === 'runbooks' ? runbookCount : null;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                title={collapsed ? label : undefined}
                onClick={() => selectAndClose(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-600/20 text-white border border-blue-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-400'}`}
                  aria-hidden={true}
                />
                {!collapsed && <span className="flex-1 text-left truncate">{label}</span>}
                {!collapsed && count !== null && (
                  <span className="font-mono text-xs text-slate-400 tabular-nums">{count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/90">
          <button
            type="button"
            onClick={onBackToLanding}
            title="Back to Landing Page"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 cursor-pointer"
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Landing Page</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-[#070C1A] border-r border-slate-800 flex flex-col">
            <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-display font-bold text-white">OpsMemory AI</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectAndClose(id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-blue-600/20 text-white border border-blue-500/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-slate-800/90 bg-[#050814]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-slate-400 truncate">
              <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {health?.hindsightConfigured ? 'Hindsight Cloud' : 'Offline Rehearsal Mode'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Workspace / Demo Bank Switcher */}
            <div
              role="group"
              aria-label="Active memory bank"
              className="inline-flex items-center p-0.5 rounded-lg bg-[#0B1120] border border-slate-800 text-xs font-medium"
            >
              <button
                type="button"
                aria-pressed={bank === 'workspace'}
                onClick={() => onChangeBank('workspace')}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer ${
                  bank === 'workspace'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Workspace
              </button>
              <button
                type="button"
                aria-pressed={bank === 'demo'}
                onClick={() => onChangeBank('demo')}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer ${
                  bank === 'demo'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Demo Bank
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
