import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './lib/api';
import {
  auth,
  listUserFirestoreIncidentCount,
  logOut,
  onAuthStateChanged,
  signInWithGoogle,
  syncIncidentToFirestore,
  syncRunbookToFirestore,
  type User,
} from './lib/firebase';
import { LandingPage } from './components/LandingPage';
import { DashboardShell, ErrorBoundary, type DashboardTab } from './components/DashboardShell';
import { DashboardOverview } from './components/DashboardOverview';
import { NewIncidentView } from './components/NewIncidentView';
import { IncidentHistoryView } from './components/IncidentHistoryView';
import { MemoryImpactView } from './components/MemoryImpactView';
import { MemoryExplorerView } from './components/MemoryExplorerView';
import { RunbookLibraryView } from './components/RunbookLibraryView';
import { AnalyticsView } from './components/AnalyticsView';
import { InteractiveDemoView } from './components/InteractiveDemoView';
import { SettingsView } from './components/SettingsView';
import type {
  AnalyticsSummary,
  BankScope,
  DemoScenario,
  HealthStatus,
  Incident,
  Runbook,
} from '../lib/types.ts';

function getInitialRoute(): { view: 'landing' | 'app'; tab: DashboardTab; bank: BankScope } {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.replace('#', '');
  if (params.get('autostart') === '1' || hash === 'dashboard') {
    return { view: 'app', tab: 'dashboard', bank: 'workspace' };
  }
  if (hash === 'demo') {
    return { view: 'app', tab: 'demo', bank: 'demo' };
  }
  if (hash === 'memory-impact') {
    return { view: 'app', tab: 'memory-impact', bank: 'workspace' };
  }
  return { view: 'landing', tab: 'dashboard', bank: 'workspace' };
}

function App() {
  const initialRoute = getInitialRoute();
  const [view, setView] = useState<'landing' | 'app'>(initialRoute.view);
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialRoute.tab);
  const [bank, setBank] = useState<BankScope>(initialRoute.bank);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [scenarios, setScenarios] = useState<DemoScenario[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [demoIncidents, setDemoIncidents] = useState<Incident[]>([]);
  const [runbooks, setRunbooks] = useState<Runbook[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [compareIncidentId, setCompareIncidentId] = useState<string | null>(null);
  const [focusedScenarioId, setFocusedScenarioId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Optional Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [firestoreSyncedCount, setFirestoreSyncedCount] = useState(0);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u && u.emailVerified) {
        void listUserFirestoreIncidentCount()
          .then(setFirestoreSyncedCount)
          .catch(() => {});
      } else {
        setFirestoreSyncedCount(0);
      }
    });
    return () => unsub();
  }, []);

  // Load health & synthetic scenarios once
  useEffect(() => {
    void Promise.all([api.getHealth(), api.getDemoScenarios()])
      .then(([h, sc]) => {
        setHealth(h);
        setScenarios(sc.scenarios);
      })
      .catch(() => {});
  }, []);

  const refreshBankData = useCallback(async (targetBank: BankScope) => {
    setLoading(true);
    try {
      const [incRes, rbRes, anRes, demoRes] = await Promise.all([
        api.listIncidents(targetBank),
        api.listRunbooks(targetBank),
        api.getAnalytics(targetBank),
        targetBank === 'demo' ? Promise.resolve(null) : api.listIncidents('demo'),
      ]);
      setIncidents(incRes.records);
      setRunbooks(rbRes.runbooks);
      setAnalytics(anRes);
      if (targetBank === 'demo') {
        setDemoIncidents(incRes.records);
      } else if (demoRes) {
        setDemoIncidents(demoRes.records);
      }
      setSelectedIncidentId((prev) =>
        prev && incRes.records.some((r) => r.id === prev)
          ? prev
          : incRes.records[incRes.records.length - 1]?.id ?? null
      );
    } catch {
      // Keep existing state on transient errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBankData(bank);
  }, [bank, refreshBankData]);

  const tryFirestoreSyncIncident = (inc: Incident) => {
    if (user && user.emailVerified) {
      void syncIncidentToFirestore(inc)
        .then(() => listUserFirestoreIncidentCount())
        .then(setFirestoreSyncedCount)
        .catch(() => {});
    }
  };

  const tryFirestoreSyncRunbook = (rb: Runbook) => {
    if (user && user.emailVerified) {
      void syncRunbookToFirestore(rb).catch(() => {});
    }
  };

  const handleIncidentCreated = (records: Incident[], created: Incident) => {
    setIncidents(records);
    if (created.bank === 'demo') setDemoIncidents(records);
    setSelectedIncidentId(created.id);
    tryFirestoreSyncIncident(created);
    void api.getAnalytics(created.bank).then(setAnalytics).catch(() => {});
    if (activeTab === 'new-incident') {
      setActiveTab('history');
    }
  };

  const handleIncidentUpdated = (records: Incident[], updated: Incident) => {
    setIncidents(records);
    if (updated.bank === 'demo') setDemoIncidents(records);
    setSelectedIncidentId(updated.id);
    tryFirestoreSyncIncident(updated);
    void api.getAnalytics(updated.bank).then(setAnalytics).catch(() => {});
  };

  const handleRunbooksUpdated = (updatedList: Runbook[], changed?: Runbook) => {
    setRunbooks(updatedList);
    if (changed) tryFirestoreSyncRunbook(changed);
    void api.getAnalytics(bank).then(setAnalytics).catch(() => {});
  };

  const openDashboard = (tab: DashboardTab = 'dashboard', targetBank: BankScope = bank) => {
    setBank(targetBank);
    setActiveTab(tab);
    setView('app');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openDemo = (scenarioId?: string) => {
    setFocusedScenarioId(scenarioId ?? null);
    setBank('demo');
    setActiveTab('demo');
    setView('app');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openCompareForIncident = (incidentId: string) => {
    setCompareIncidentId(incidentId);
    setActiveTab('memory-impact');
    setView('app');
  };

  const inspectIncident = (incidentId: string) => {
    setSelectedIncidentId(incidentId);
    setActiveTab('history');
    setView('app');
  };

  if (view === 'landing') {
    return (
      <LandingPage
        health={health}
        scenarios={scenarios}
        onLaunchDashboard={() => openDashboard('dashboard', 'workspace')}
        onTryDemo={openDemo}
        onOpenMemoryImpact={() => openDashboard('memory-impact', bank)}
      />
    );
  }

  return (
    <DashboardShell
      activeTab={activeTab}
      bank={bank}
      health={health}
      incidentCount={incidents.length}
      runbookCount={runbooks.length}
      onSelectTab={(tab) => setActiveTab(tab)}
      onChangeBank={(nextBank) => setBank(nextBank)}
      onBackToLanding={() => setView('landing')}
    >
      {activeTab === 'dashboard' && (
        <DashboardOverview
          analytics={analytics}
          health={health}
          bank={bank}
          loading={loading}
          onNavigate={(tab) => setActiveTab(tab as DashboardTab)}
          onSelectIncident={inspectIncident}
          onRefresh={() => void refreshBankData(bank)}
        />
      )}

      {activeTab === 'new-incident' && (
        <NewIncidentView
          bank={bank}
          scenarios={scenarios}
          hindsightConfigured={Boolean(health?.hindsightConfigured)}
          onCreated={handleIncidentCreated}
        />
      )}

      {activeTab === 'history' && (
        <IncidentHistoryView
          bank={bank}
          incidents={incidents}
          runbooks={runbooks}
          selectedId={selectedIncidentId}
          hindsightConfigured={Boolean(health?.hindsightConfigured)}
          onSelectId={setSelectedIncidentId}
          onUpdated={handleIncidentUpdated}
          onRunbookDrafted={(list, drafted) => handleRunbooksUpdated(list, drafted)}
          onOpenCompare={openCompareForIncident}
          onOpenNewIncident={() => setActiveTab('new-incident')}
        />
      )}

      {activeTab === 'memory-impact' && (
        <MemoryImpactView
          bank={bank}
          incidents={incidents}
          scenarios={scenarios}
          initialIncidentId={compareIncidentId}
          hindsightConfigured={Boolean(health?.hindsightConfigured)}
          onNavigateToDemo={() => openDemo()}
        />
      )}

      {activeTab === 'memory-explorer' && (
        <MemoryExplorerView
          bank={bank}
          onSelectIncident={inspectIncident}
          onNavigateToDemo={() => openDemo()}
        />
      )}

      {activeTab === 'runbooks' && (
        <RunbookLibraryView
          bank={bank}
          runbooks={runbooks}
          onUpdated={handleRunbooksUpdated}
          onSelectIncident={inspectIncident}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView
          analytics={analytics}
          loading={loading}
          onRefresh={() => void refreshBankData(bank)}
        />
      )}

      {activeTab === 'demo' && (
        <InteractiveDemoView
          bank={bank}
          demoIncidents={demoIncidents}
          scenarios={scenarios}
          focusedScenarioId={focusedScenarioId}
          hindsightConfigured={Boolean(health?.hindsightConfigured)}
          onSwitchToDemoBank={() => setBank('demo')}
          onIncidentCreated={handleIncidentCreated}
          onIncidentUpdated={handleIncidentUpdated}
          onDemoReset={async () => {
            await refreshBankData('demo');
            if (bank !== 'demo') await refreshBankData(bank);
          }}
          onInspectIncident={(id) => {
            setBank('demo');
            inspectIncident(id);
          }}
          onCompareIncident={(id) => {
            setBank('demo');
            openCompareForIncident(id);
          }}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          health={health}
          bank={bank}
          user={user}
          firestoreSyncedCount={firestoreSyncedCount}
          onChangeBank={setBank}
          onSignIn={async () => {
            await signInWithGoogle();
          }}
          onSignOut={async () => {
            await logOut();
          }}
        />
      )}
    </DashboardShell>
  );
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
