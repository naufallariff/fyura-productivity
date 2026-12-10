"use client";

import { useMemo, useState } from "react";
import type { NotesGraph } from "@/shared/notes/markdown";

/**
 * Interactive Obsidian-inspired SVG knowledge graph.
 * Uses deterministic radial-cluster layout so it renders at 60fps with zero simulation jitter.
 */
export function NotesGraphView({
  graph,
  activeNoteId,
  onSelectNote,
}: {
  graph: NotesGraph;
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const width = 760;
  const height = 440;
  const cx = width / 2;
  const cy = height / 2;

  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const sorted = [...graph.nodes].sort((a, b) => b.degree - a.degree);
    const total = sorted.length;
    if (total === 0) return map;

    if (total === 1) {
      map.set(sorted[0]!.id, { x: cx, y: cy });
      return map;
    }

    // Place highest-degree hub near center if connected; distribute remaining on concentric rings
    const hasEdges = graph.edges.length > 0;
    sorted.forEach((node, idx) => {
      if (idx === 0 && hasEdges && node.degree > 0) {
        map.set(node.id, { x: cx, y: cy });
        return;
      }
      const ringIdx = hasEdges && sorted[0]!.degree > 0 ? idx - 1 : idx;
      const ringCount = hasEdges && sorted[0]!.degree > 0 ? total - 1 : total;
      const angle = (ringIdx / Math.max(1, ringCount)) * Math.PI * 2 - Math.PI / 2;
      const rx = node.degree > 0 ? 155 : 245;
      const ry = node.degree > 0 ? 125 : 168;
      map.set(node.id, {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      });
    });
    return map;
  }, [graph.nodes, graph.edges.length, cx, cy]);

  const focusId = hoveredId ?? activeNoteId;
  const connectedIds = useMemo(() => {
    const set = new Set<string>();
    if (!focusId) return set;
    set.add(focusId);
    for (const edge of graph.edges) {
      if (edge.source === focusId) set.add(edge.target);
      if (edge.target === focusId) set.add(edge.source);
    }
    return set;
  }, [focusId, graph.edges]);

  if (graph.nodes.length === 0) {
    return (
      <div className="notes-graph-empty">
        <p className="field-hint">
          Create notes and connect them using <code>[[Note Title]]</code> to visualize your knowledge
          graph.
        </p>
      </div>
    );
  }

  return (
    <div className="notes-graph-shell">
      <div className="notes-graph-meta">
        <span>
          {graph.nodes.length} {graph.nodes.length === 1 ? "note" : "notes"} · {graph.edges.length}{" "}
          {graph.edges.length === 1 ? "link" : "links"}
        </span>
        <span className="field-hint">
          Link notes with <code>[[Title]]</code> · Click any node to open
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="notes-graph-svg"
        role="img"
        aria-label="Obsidian-style note connection graph"
      >
        {graph.edges.map((edge) => {
          const from = positions.get(edge.source);
          const to = positions.get(edge.target);
          if (!from || !to) return null;
          const highlighted =
            !focusId || edge.source === focusId || edge.target === focusId;
          return (
            <line
              key={`${edge.source}-${edge.target}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={highlighted ? "var(--violet)" : "var(--border)"}
              strokeOpacity={highlighted ? 0.85 : 0.25}
              strokeWidth={highlighted ? 2 : 1}
            />
          );
        })}

        {graph.nodes.map((node) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          const isActive = node.id === activeNoteId;
          const isDimmed = Boolean(focusId && !connectedIds.has(node.id));
          const r = Math.min(18, 7 + node.degree * 2.5);
          return (
            <g
              key={node.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              className="notes-graph-node"
              style={{ opacity: isDimmed ? 0.3 : 1 }}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectNote(node.id)}
            >
              <circle
                r={r}
                fill={isActive ? "var(--lime)" : node.degree > 0 ? "var(--violet)" : node.color}
                stroke={isActive ? "var(--ink)" : "rgba(255,255,255,0.22)"}
                strokeWidth={isActive ? 2.5 : 1.5}
              />
              <text y={r + 14} textAnchor="middle" className="notes-graph-label">
                {node.title.length > 22 ? `${node.title.slice(0, 21)}…` : node.title}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
