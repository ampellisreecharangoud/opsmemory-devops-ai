import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import type { BankScope, HealthStatus } from '../../lib/types.ts';
import type { User } from '../lib/firebase';

interface SettingsViewProps {
  health: HealthStatus | null;
  bank: BankScope;
  user: User | null;
  firestoreSyncedCount: number;
  onChangeBank: (bank: BankScope) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  health,
  bank,
  user,
  firestoreSyncedCount,
  onChangeBank,
  onSignIn,
  onSignOut,
}) => {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    mode: string;
    bankId: string;
    message: string;
    resultCount?: number;
  } | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleTestHindsight = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.testHindsight(bank);
      setTestResult(res);
    } catch (err) {
      setTestResult({
        ok: false,
        mode: health?.mode || 'offline-rehearsal',
        bankId: bank === 'demo' ? health?.demoBankId || 'demo' : health?.workspaceBankId || 'workspace',
        message: err instanceof Error ? err.message : 'Connection test failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await onSignOut();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="font-mono text-xs text-cyan-400">
          System Configuration · Server-Side Credentials · Cloud Sync
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
          Settings & Connectivity
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Verify Hindsight Cloud connectivity, switch between isolated Workspace and Demo banks,
          and manage optional Firebase cloud sync. API secrets stay strictly in server-side
          environment variables.
        </p>
      </div>

      {/* Hindsight Connection Card */}
      <section className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-5 h-5 text-cyan-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Hindsight Persistent Memory
              </h2>
              <p className="font-mono text-xs text-slate-400">
                Mode:{' '}
                <span
                  className={
                    health?.hindsightConfigured ? 'text-emerald-400' : 'text-amber-300'
                  }
                >
                  {health?.modeLabel || 'Checking...'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTestHindsight()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {testing && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            Test Hindsight Connection
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono border-t border-slate-800 pt-4">
          <div className="rounded-lg bg-[#050814] border border-slate-800 p-3">
            <dt className="text-slate-500">Hindsight Endpoint</dt>
            <dd className="text-slate-200 mt-1">{health?.hindsightBaseUrl ?? '—'}</dd>
          </div>
          <div className="rounded-lg bg-[#050814] border border-slate-800 p-3">
            <dt className="text-slate-500">Workspace Bank ID</dt>
            <dd className="text-slate-200 mt-1">{health?.workspaceBankId ?? '—'}</dd>
          </div>
          <div className="rounded-lg bg-[#050814] border border-slate-800 p-3">
            <dt className="text-slate-500">Isolated Demo Bank ID</dt>
            <dd className="text-slate-200 mt-1">{health?.demoBankId ?? '—'}</dd>
          </div>
          <div className="rounded-lg bg-[#050814] border border-slate-800 p-3">
            <dt className="text-slate-500">Optional Groq LLM</dt>
            <dd className="text-slate-200 mt-1">
              {health?.groqConfigured ? 'Configured (server-side)' : 'Not configured (Hindsight + deterministic synthesis)'}
            </dd>
          </div>
        </dl>

        {testResult && (
          <div
            role="status"
            className={`rounded-lg border p-3.5 text-sm flex items-start gap-2.5 ${
              testResult.ok
                ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
                : 'border-amber-500/40 bg-amber-950/20 text-amber-200'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-0.5">
              <p className="font-medium">{testResult.message}</p>
              <p className="font-mono text-xs opacity-80">
                Bank: {testResult.bankId} · Mode: {testResult.mode}
                {typeof testResult.resultCount === 'number'
                  ? ` · Recalled items: ${testResult.resultCount}`
                  : ''}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Active Memory Bank Isolation */}
      <section className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-blue-400" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Active Memory Bank Isolation
            </h2>
            <p className="text-xs text-slate-400">
              Keep hackathon demo runs completely separate from workspace incident records.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['workspace', 'demo'] as const).map((scope) => (
            <button
              key={scope}
              type="button"
              aria-pressed={bank === scope}
              onClick={() => onChangeBank(scope)}
              className={`text-left rounded-xl border p-4 cursor-pointer ${
                bank === scope
                  ? 'border-cyan-400/70 bg-[#0E1B36]'
                  : 'border-slate-800 bg-[#050814] hover:border-slate-700'
              }`}
            >
              <p className="font-display text-sm font-semibold text-white capitalize">
                {scope === 'workspace' ? 'Workspace Bank' : 'Isolated Demo Bank'}
              </p>
              <p className="font-mono text-xs text-slate-400 mt-1">
                {scope === 'workspace'
                  ? health?.workspaceBankId ?? 'opsmemory-staging-demo'
                  : health?.demoBankId ?? 'opsmemory-hackathon-demo'}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Firebase Cloud Persistence & Sign-In */}
      <section className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Cloud Account Sync (Firebase Firestore)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Sign in with Google to additionally replicate your verified incidents and runbooks to
              your private Firebase Firestore workspace. Demo mode works immediately without login.
            </p>
          </div>
          {user ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-white text-slate-900 text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              Sign In with Google
            </button>
          )}
        </div>

        {user && (
          <p className="font-mono text-xs text-emerald-400">
            Signed in as {user.email} · Private Firestore records synced: {firestoreSyncedCount}
          </p>
        )}
        {authError && (
          <p role="alert" className="text-xs text-red-300">
            {authError}
          </p>
        )}
      </section>

      {/* Privacy & Server Environment Reference */}
      <section className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 space-y-3">
        <div className="flex items-center gap-2 text-white font-display text-base font-semibold">
          <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <span>Security, Redaction & Server Env Reference</span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          All outbound Hindsight and LLM calls happen exclusively on the Express backend. Logs and
          incident narratives are automatically scrubbed of private keys, database credentials,
          Bearer tokens, API keys, and email addresses before storage or transmission. Set the
          following variables in your server environment (never in client code):
        </p>
        <pre className="p-3.5 rounded-lg bg-[#050814] border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto">
{`HINDSIGHT_API_KEY=<server-side secret>
HINDSIGHT_BASE_URL=https://api.hindsight.ai
HINDSIGHT_BANK_ID=opsmemory-staging-demo
HINDSIGHT_DEMO_BANK_ID=opsmemory-hackathon-demo
GROQ_API_KEY=<optional server-side secret>
GROQ_MODEL=qwen/qwen3-32b`}
        </pre>
      </section>
    </div>
  );
};
