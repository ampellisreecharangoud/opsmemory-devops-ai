import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Network } from 'lucide-react';
import { api } from '../lib/api';
import type { BankScope, MemoryExplorerData, MemoryGraphNode } from '../../lib/types.ts';

interface MemoryExplorerViewProps {
  bank: BankScope;
  onSelectIncident: (incidentId: string) => void;
  onNavigateToDemo: () => void;
}

const NODE_COLORS: Record<MemoryGraphNode['type'], { fill: string; stroke: string; text: string }> = {
  incident: { fill: '#0f2247', stroke: '#3b82f6', text: '#dbeafe' },
  service: { fill: '#0c2736', stroke: '#22d3ee', text: '#cffafe' },
  cause: { fill: '#22153d', stroke: '#a78bfa', text: '#ede9fe' },
  resolution: { fill: '#0c2b25', stroke: '#34d399', text: '#d1fae5' },
};

export const MemoryExplorerView: React.FC<MemoryExplorerViewProps> = ({
  bank,
  onSelectIncident,
  onNavigateToDemo,
}) => {
  const [data, setData] = useState<MemoryExplorerData | null>(null);
  const [query, setQuery] = useState('');
  const [service, setService] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const loadMemories = async (qVal = query, svcVal = service) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getMemories(bank, qVal, svcVal);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load memory bank.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMemories('', 'all');
    setQuery('');
    setService('all');
    setSelectedNodeId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank]);

  // Compute clean 4-column layered SVG layout for the relationship graph
  const graphLayout = useMemo(() => {
    if (!data || data.graph.nodes.length === 0) return null;
    const columns: MemoryGraphNode['type'][] = ['incident', 'service', 'cause', 'resolution'];
    const colX = [110, 355, 610, 875];
    const positions = new Map<string, { x: number; y: number; node: MemoryGraphNode }>();
    let maxRows = 1;

    columns.forEach((colType, cIdx) => {
      const nodesInCol = data.graph.nodes.filter((n) => n.type === colType).slice(0, 8);
      maxRows = Math.max(maxRows, nodesInCol.length);
      nodesInCol.forEach((node, rIdx) => {
        positions.set(node.id, {
          x: colX[cIdx],
          y: 78 + rIdx * 72,
          node,
        });
      });
    });

    const height = Math.max(240, 96 + maxRows * 72);
    const visibleEdges = data.graph.edges.filter(
      (e) => positions.has(e.source) && positions.has(e.target)
    );

    return { positions, visibleEdges, height };
  }, [data]);

  const selectedNode = useMemo(() => {
    if (!selectedNodeId || !data) return null;
    return data.graph.nodes.find((n) => n.id === selectedNodeId) ?? null;
  }, [selectedNodeId, data]);

  const selectedNodeEdges = useMemo(() => {
    if (!selectedNode || !data) return [];
    return data.graph.edges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    );
  }, [selectedNode, data]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadMemories(query, service);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cyan-400">
            Persistent Operational Knowledge · {data?.modeLabel || 'Loading...'} · Bank{' '}
            {data?.bankId || '—'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            Memory Explorer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Search retained incident memories, inspect historical evidence, and trace relationships
            between incidents, services, confirmed root causes, and resolutions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadMemories()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium whitespace-nowrap self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh Bank
        </button>
      </div>

      {/* Search & Service Filter */}
      <form
        onSubmit={handleSearchSubmit}
        className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 flex flex-col md:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recalled memories by symptom, root cause, fix, or incident ID..."
            className="w-full rounded-lg bg-[#050814] border border-slate-700 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500"
          />
        </div>
        <select
          aria-label="Filter memories by service"
          value={service}
          onChange={(e) => {
            setService(e.target.value);
            void loadMemories(query, e.target.value);
          }}
          className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-sm text-white"
        >
          <option value="all">All Services</option>
          {(data?.services ?? []).map((svc) => (
            <option key={svc} value={svc}>
              {svc}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          Query Memory
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}

      {/* Relationship Graph Visualization */}
      <section className="rounded-xl border border-slate-800 bg-[#0B1120] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Network className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-white">
              Operational Knowledge Graph
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-slate-400">
            <span className="text-blue-400">Incidents</span>
            <span aria-hidden="true">→</span>
            <span className="text-cyan-400">Services</span>
            <span aria-hidden="true">→</span>
            <span className="text-violet-300">Confirmed Root Causes</span>
            <span aria-hidden="true">→</span>
            <span className="text-emerald-400">Resolutions / Runbooks</span>
          </div>
        </div>

        {!graphLayout ? (
          <div className="rounded-lg border border-slate-800/80 bg-[#080E1E] p-8 text-center">
            <p className="text-sm text-slate-400">
              No memory relationships stored yet. Resolve an incident or run the Interactive Demo to
              populate the graph.
            </p>
            <button
              type="button"
              onClick={onNavigateToDemo}
              className="mt-4 px-4 py-2 rounded-lg border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10 text-xs font-semibold cursor-pointer"
            >
              Launch Interactive Demo →
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#050814]">
              <svg
                viewBox={`0 0 1000 ${graphLayout.height}`}
                className="w-full min-w-[760px] h-auto"
                role="img"
                aria-label="Relationship graph connecting incidents, services, root causes, and resolutions"
              >
                {/* Column Headings */}
                <text x="110" y="30" textAnchor="middle" fill="#60a5fa" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  INCIDENTS
                </text>
                <text x="355" y="30" textAnchor="middle" fill="#22d3ee" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  SERVICES
                </text>
                <text x="610" y="30" textAnchor="middle" fill="#a78bfa" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  ROOT CAUSES
                </text>
                <text x="875" y="30" textAnchor="middle" fill="#34d399" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  RESOLUTIONS / RUNBOOKS
                </text>

                {/* Edges */}
                {graphLayout.visibleEdges.map((edge, idx) => {
                  const from = graphLayout.positions.get(edge.source)!;
                  const to = graphLayout.positions.get(edge.target)!;
                  const isHighlighted =
                    selectedNodeId === edge.source || selectedNodeId === edge.target;
                  const midX = (from.x + to.x) / 2;
                  return (
                    <path
                      key={`${edge.source}-${edge.target}-${idx}`}
                      d={`M ${from.x + 88} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x - 88} ${to.y}`}
                      fill="none"
                      stroke={isHighlighted ? '#22d3ee' : '#334155'}
                      strokeWidth={isHighlighted ? 2.2 : 1.25}
                      strokeOpacity={isHighlighted ? 0.95 : 0.65}
                    />
                  );
                })}

                {/* Nodes */}
                {Array.from(graphLayout.positions.values()).map(({ x, y, node }) => {
                  const style = NODE_COLORS[node.type];
                  const active = selectedNodeId === node.id;
                  const shortLabel =
                    node.label.length > 24 ? `${node.label.slice(0, 22)}…` : node.label;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${x - 88}, ${y - 22})`}
                      onClick={() => setSelectedNodeId(active ? null : node.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        width="176"
                        height="44"
                        rx="8"
                        fill={style.fill}
                        stroke={active ? '#ffffff' : style.stroke}
                        strokeWidth={active ? 2 : 1.2}
                      />
                      <text
                        x="10"
                        y="19"
                        fill={style.text}
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {shortLabel}
                      </text>
                      <text
                        x="10"
                        y="34"
                        fill="#94a3b8"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.status || node.type}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {selectedNode && (
              <div className="rounded-lg border border-cyan-500/35 bg-[#081022] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-mono text-xs text-cyan-300 uppercase">
                    Selected {selectedNode.type}
                  </p>
                  <p className="text-sm font-semibold text-white">{selectedNode.label}</p>
                  {selectedNode.meta && (
                    <p className="text-xs text-slate-400">{selectedNode.meta}</p>
                  )}
                  <p className="font-mono text-xs text-slate-500">
                    Connected edges: {selectedNodeEdges.length} (
                    {selectedNodeEdges.map((e) => e.relation).join(', ')})
                  </p>
                </div>
                {selectedNode.type === 'incident' && (
                  <button
                    type="button"
                    onClick={() => onSelectIncident(selectedNode.id)}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Open {selectedNode.id} →
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Expandable Memory Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">
            Stored Memory Records ({data?.entries.length ?? 0})
          </h2>
          <span className="font-mono text-xs text-slate-500">
            Click any card to expand full operational memory
          </span>
        </div>

        {!data || data.entries.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-6 text-sm text-slate-400">
            No memory entries match this query in bank <span className="font-mono">{data?.bankId}</span>.
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.entries.map((entry, idx) => (
              <details
                key={entry.id}
                open={idx === 0}
                className="rounded-xl border border-slate-800 bg-[#0B1120] p-4"
              >
                <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-white">
                  <span>
                    {entry.relatedIncidentId ? `${entry.relatedIncidentId} · ` : ''}
                    {entry.relatedTitle || entry.text.slice(0, 95)}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {entry.service ? `${entry.service} · ` : ''}
                    <span
                      className={
                        entry.isFailedAttempt ? 'text-red-400' : 'text-emerald-400'
                      }
                    >
                      {entry.isFailedAttempt ? 'Failed Attempt' : entry.outcome || 'Retained'}
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">{entry.text}</p>
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-500">
                  <span>
                    Relevance: {entry.relevanceReason}
                    {entry.createdAt ? ` · ${entry.createdAt.slice(0, 19).replace('T', ' ')}Z` : ''}
                  </span>
                  {entry.relatedIncidentId && (
                    <button
                      type="button"
                      onClick={() => onSelectIncident(entry.relatedIncidentId!)}
                      className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      Inspect {entry.relatedIncidentId} ↗
                    </button>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
