import React from 'react';
import { ArrowRight, Play, ShieldCheck, Layers, GitCompare, Database } from 'lucide-react';
import Hero from './ui/animated-shader-hero';
import type { DemoScenario, HealthStatus } from '../../lib/types.ts';

interface LandingPageProps {
  health: HealthStatus | null;
  scenarios: DemoScenario[];
  onLaunchDashboard: () => void;
  onTryDemo: (scenarioId?: string) => void;
  onOpenMemoryImpact: () => void;
}

const WORKFLOW_STEPS = [
  {
    index: '01',
    name: 'Report',
    operation: 'Structured Intake & Redaction',
    description:
      'Capture service, environment, P1–P4 severity, symptoms, error logs, and recent deployments. Credentials, tokens, and database URLs are redacted automatically before external calls.',
  },
  {
    index: '02',
    name: 'Recall',
    operation: 'Hindsight RECALL',
    description:
      'Query persistent operational memory for relevant past incidents, verified procedures, and human-approved runbooks while filtering out unrelated services.',
  },
  {
    index: '03',
    name: 'Analyse',
    operation: 'Hindsight REFLECT',
    description:
      'Generate evidence-backed hypotheses and observable diagnostic checks. Explicitly flag trigger differences and prior failed fixes so engineers never blindly repeat mistakes.',
  },
  {
    index: '04',
    name: 'Resolve',
    operation: 'Human-in-the-Loop Verification',
    description:
      'Engineers investigate, verify the real root cause, and submit confirmed outcomes, corrective actions, failed attempts, and lessons learned.',
  },
  {
    index: '05',
    name: 'Remember',
    operation: 'Hindsight RETAIN',
    description:
      'Persist confirmed operational knowledge under a unique incident ID so every resolved outage makes the next investigation faster and safer.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  health,
  scenarios,
  onLaunchDashboard,
  onTryDemo,
  onOpenMemoryImpact,
}) => {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="fixed top-0 inset-x-0 z-30 border-b border-slate-800/80 bg-[#050814]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="inline-flex items-center gap-2.5 font-display font-bold text-lg tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 36 36"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              className="text-cyan-400 shrink-0"
              aria-hidden="true"
            >
              <path d="M18 3 33 11 18 19 3 11Z M3 18l15 8 15-8M3 25l15 8 15-8" />
            </svg>
            OpsMemory AI
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <a
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('how-it-works');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#memory-impact-preview"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('memory-impact-preview');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Memory Impact
            </a>
            <a
              href="#demo-scenarios"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('demo-scenarios');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Scenarios
            </a>
            <a
              href="#architecture"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('architecture');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onLaunchDashboard}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <Hero
        kickerText={`OpsMemory AI · Every Incident Makes Your Team Smarter · ${
          health?.hindsightConfigured ? 'Hindsight Cloud Connected' : 'Offline Rehearsal Ready'
        }`}
        headline="Resolve Incidents Faster with AI That Remembers."
        subtitle="Transform historical incidents into actionable engineering knowledge with persistent AI memory."
        onLaunchDashboard={onLaunchDashboard}
        onTryDemo={() => onTryDemo()}
        onExploreHowItWorks={() => scrollTo('how-it-works')}
      />

      {/* Workflow Section: Report -> Recall -> Analyse -> Resolve -> Remember */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-24 border-t border-slate-800/80">
        <div className="max-w-2xl">
          <p className="font-mono text-xs text-cyan-400 tracking-wide mb-3">
            Closed-Loop Operational Learning
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
            style={{ textWrap: 'balance' }}
          >
            Report → Recall → Analyse → Resolve → Remember
          </h2>
          <p className="mt-4 text-slate-400 text-base leading-relaxed">
            Stateless chatbots forget every post-mortem the moment a session closes. OpsMemory AI
            pairs Hindsight persistent memory with human-in-the-loop verification so every outage
            strengthens future incident response.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-5 gap-4">
          {WORKFLOW_STEPS.map((step, idx) => (
            <div
              key={step.name}
              className="relative rounded-xl border border-slate-800 bg-[#0B1120] p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-3">
                  <span className="text-cyan-400">{step.index}.</span>
                  <span>{idx < WORKFLOW_STEPS.length - 1 ? 'Next →' : 'Loop ↻'}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{step.name}</h3>
                <p className="font-mono text-xs text-blue-400 mt-1">{step.operation}</p>
                <p className="mt-3 text-sm text-slate-400 leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Memory Impact Preview Section */}
      <section
        id="memory-impact-preview"
        className="max-w-7xl mx-auto px-6 py-20 border-t border-slate-800/80"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs text-violet-400 tracking-wide mb-3">
              Measurable Learning Curve
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Compare Stateless AI vs. Hindsight Memory Side by Side
            </h2>
            <p className="mt-4 text-slate-400 leading-relaxed">
              Run the exact same incident through both pipelines in real time. See how Hindsight
              surfaces verified prior fixes, warns against unsuccessful attempts, and catches subtle
              trigger differences like post-deployment startup failures versus sustained-traffic
              pool leaks.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenMemoryImpact}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                <GitCompare className="w-4 h-4" aria-hidden="true" />
                Open Memory Impact Comparison
              </button>
              <button
                type="button"
                onClick={() => onTryDemo()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                Run 60-Second Guided Demo
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-6">
              <p className="font-mono text-xs text-slate-400">Baseline · No Historical Context</p>
              <h3 className="font-display text-lg font-semibold text-white mt-2">
                Without Historical Memory
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li>Generic first-principles checklist for every outage</li>
                <li>No awareness of past verified fixes on the affected service</li>
                <li>Cannot warn engineers about previously failed troubleshooting steps</li>
                <li>Zero visibility into approved team runbooks</li>
              </ul>
            </div>

            <div className="rounded-xl border border-cyan-500/35 bg-[#0D162B] p-6">
              <p className="font-mono text-xs text-cyan-300">Hindsight Persistent Memory</p>
              <h3 className="font-display text-lg font-semibold text-white mt-2">
                With Hindsight Memory
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                <li>Cites exact historical incident IDs and verified resolution steps</li>
                <li>Highlights trigger differences before assuming the same root cause</li>
                <li>Explicitly flags failed past fixes so engineers avoid dead ends</li>
                <li>Recommends only human-approved runbooks matching symptoms</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Interactive Scenarios Section */}
      <section
        id="demo-scenarios"
        className="max-w-7xl mx-auto px-6 py-20 border-t border-slate-800/80"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-cyan-400 tracking-wide mb-3">
              Synthetic Evaluation Suite
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Five Scenarios Built to Prove Real Operational Learning
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onTryDemo()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Interactive Demo
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onTryDemo(scenario.id)}
              className="text-left rounded-xl border border-slate-800 bg-[#0B1120] hover:border-blue-500/50 hover:bg-[#0F172A] p-5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-slate-400">
                  <span>
                    Scenario 0{scenario.stepNumber} · {scenario.incident.severity}
                  </span>
                  <span className="text-cyan-400">{scenario.badge}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-white mt-2.5">
                  {scenario.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{scenario.goal}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono text-slate-400">
                <span>
                  {scenario.incident.service} / {scenario.incident.environment}
                </span>
                <span className="text-blue-400">Launch →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Architecture & Safety Section */}
      <section
        id="architecture"
        className="max-w-7xl mx-auto px-6 py-20 border-t border-slate-800/80"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-6">
            <Database className="w-5 h-5 text-cyan-400 mb-3" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Clean Layer Separation
            </h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Application records, Hindsight operational memory banks, server-side reasoning, and
              the React dashboard remain strictly separated with isolated Workspace and Demo banks.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-6">
            <ShieldCheck className="w-5 h-5 text-blue-400 mb-3" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Secret Redaction & Human Approval
            </h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Logs and descriptions are automatically scrubbed of tokens, passwords, and DB URLs
              before outbound API calls. No commands are ever auto-executed, and runbooks stay
              drafts until approved.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-6">
            <Layers className="w-5 h-5 text-violet-400 mb-3" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Zero Fabricated Metrics
            </h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              No synthetic confidence percentages or mocked cloud writes. Every statistic comes from
              real stored incidents, and Offline Rehearsal Mode is clearly labelled whenever
              Hindsight Cloud credentials are absent.
            </p>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-500">
          <span>OpsMemory AI · Self-Learning Incident Response Agent · Powered by Hindsight</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onLaunchDashboard}
              className="hover:text-slate-300 cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onTryDemo()}
              className="hover:text-slate-300 cursor-pointer"
            >
              Interactive Demo
            </button>
            <a href="#home" className="hover:text-slate-300">
              Back to top ↑
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
