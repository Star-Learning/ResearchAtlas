'use client';

import { useMemo, useState } from 'react';
import {
  Compass,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { Direction, Relation } from '@/lib/types';
import type { EnrichedPaper } from '@/lib/open-atlas';
import { useLocale } from '@/components/shared/Language';
import { colorAt, short } from '@/lib/visualization/model';

type GraphLens = 'constellation' | 'lineage';

interface OrbPlace {
  dir: Direction;
  angle: number;
  x: number;
  y: number;
  color: string;
  papers: EnrichedPaper[];
  children: Array<{ id: string; name: string }>;
}

interface CrossLink {
  a: string;
  b: string;
  count: number;
}

interface TipPayload {
  title: string;
  meta: string;
  desc?: string;
  badge?: string;
  x: number;
  y: number;
}

interface KnowledgeObservatoryProps {
  orbPlaces: OrbPlace[];
  crossLinks: CrossLink[];
  dirMatches: Map<string, EnrichedPaper[]>;
  baseFiltered: EnrichedPaper[];
  timelinePapers: EnrichedPaper[];
  relations: Relation[];
  selectedDir: string;
  hoveredDir: string;
  onSelectDir: (id: string) => void;
  onHoverDir: (id: string) => void;
  onOpenPaper: (paperId: string) => void;
  onTip: (tip: TipPayload | null) => void;
  wrapText: (text: string, limit: number) => string[];
}

const STRATA = [
  { key: 'cnn', label: 'CNN Foundation Era', color: '#38bdf8', x: 112 },
  { key: 'attention', label: 'Multi-scale & Attention', color: '#a78bfa', x: 294 },
  { key: 'transformer', label: 'Transformer Wave', color: '#2dd4bf', x: 476 },
  { key: 'foundation', label: 'Foundation Models & VLMs', color: '#f472b6', x: 658 },
] as const;

const EDGE_COLORS: Record<string, string> = {
  EXTENDS: '#38bdf8',
  INSPIRED_BY: '#a78bfa',
  COMPARES_WITH: '#fbbf24',
  SAME_FAMILY: '#2dd4bf',
  RELATED_TO: '#f472b6',
  CITES: '#60a5fa',
};

function classifyStratum(p: EnrichedPaper): (typeof STRATA)[number]['key'] {
  const yr = p.publicationYear || 2020;
  const txt = [p.title, p.shortTitle, ...(p.keywords || [])].filter(Boolean).join(' ');
  if (
    yr >= 2021 &&
    /foundation|masked autoencoder|\bsam\b|promptable|open[- ]vocabulary|vision[- ]language|referring|zero[- ]shot|satmae|spectralgpt|ringmo|scale-mae|remoteclip|skysense|prithvi|crossearth/i.test(
      txt,
    )
  ) {
    return 'foundation';
  }
  if (
    yr >= 2020 &&
    /transformer|swin|mamba|state space|\bvit\b|setr|segformer|unetformer|\bbit\b/i.test(txt)
  ) {
    return 'transformer';
  }
  if (/attention|multi[- ]scale|pyramid|boundary|domain adaptation|contrastive|siamese|fusion|pspnet|deeplab/i.test(txt)) {
    return 'attention';
  }
  return 'cnn';
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function KnowledgeObservatory({
  orbPlaces,
  crossLinks,
  dirMatches,
  baseFiltered,
  timelinePapers,
  relations,
  selectedDir,
  hoveredDir,
  onSelectDir,
  onHoverDir,
  onOpenPaper,
  onTip,
  wrapText,
}: KnowledgeObservatoryProps) {
  const { t, term, number: formatNumber } = useLocale();
  const [lens, setLens] = useState<GraphLens>('constellation');
  const [hoveredNodeId, setHoveredNodeId] = useState('');

  const cw = 760;
  const ch = 440;
  const cx = cw / 2;
  const cy = ch / 2;

  // Build layered Seminal Technical & Citation Lineage Graph (Lens 2)
  const lineageGraph = useMemo(() => {
    const scope = timelinePapers.length ? timelinePapers : baseFiltered;
    const scopeIds = new Set(scope.map((p) => p.id));

    // Score papers by technical relation degree + citations so key backbone papers surface
    const techDegree = new Map<string, number>();
    for (const r of relations) {
      if (!scopeIds.has(r.sourcePaperId) || !scopeIds.has(r.targetPaperId)) continue;
      const w = r.relationType !== 'CITES' ? 5 : 1;
      techDegree.set(r.sourcePaperId, (techDegree.get(r.sourcePaperId) || 0) + w);
      techDegree.set(r.targetPaperId, (techDegree.get(r.targetPaperId) || 0) + w);
    }

    const buckets = new Map<string, EnrichedPaper[]>();
    for (const s of STRATA) buckets.set(s.key, []);

    const sorted = [...scope].sort((a, b) => {
      const scoreA = (techDegree.get(a.id) || 0) * 180 + Math.log10((a.citationCount || 1) + 1) * 260 + (a.isCcfA ? 90 : 0);
      const scoreB = (techDegree.get(b.id) || 0) * 180 + Math.log10((b.citationCount || 1) + 1) * 260 + (b.isCcfA ? 90 : 0);
      return scoreB - scoreA;
    });

    for (const p of sorted) {
      const key = classifyStratum(p);
      const list = buckets.get(key)!;
      if (list.length < 6) list.push(p);
    }

    const nodes: Array<{
      paper: EnrichedPaper;
      x: number;
      y: number;
      r: number;
      color: string;
      stratum: string;
    }> = [];
    const posMap = new Map<string, { x: number; y: number; color: string }>();

    STRATA.forEach((st) => {
      const list = (buckets.get(st.key) || []).sort(
        (a, b) => (a.publicationYear || 2020) - (b.publicationYear || 2020),
      );
      const n = list.length;
      list.forEach((paper, idx) => {
        const ySpan = 310;
        const yStart = 84;
        const y = n === 1 ? cy + 12 : yStart + (idx / Math.max(1, n - 1)) * ySpan;
        const jitterX = (idx % 2 === 0 ? -16 : 16);
        const x = st.x + jitterX;
        const cites = paper.citationCount || 0;
        const r = Math.min(18, Math.max(9.5, 8.5 + Math.log10(cites + 10) * 2.2));
        nodes.push({ paper, x, y, r, color: st.color, stratum: st.key });
        posMap.set(paper.id, { x, y, color: st.color });
      });
    });

    const nodeIds = new Set(nodes.map((n) => n.paper.id));
    const edges = relations
      .filter(
        (r) =>
          nodeIds.has(r.sourcePaperId) &&
          nodeIds.has(r.targetPaperId) &&
          r.sourcePaperId !== r.targetPaperId,
      )
      .sort((a, b) => (b.relationType !== 'CITES' ? 1 : 0) - (a.relationType !== 'CITES' ? 1 : 0))
      .slice(0, 48)
      .map((r) => {
        const a = posMap.get(r.sourcePaperId)!;
        const b = posMap.get(r.targetPaperId)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const mx = (a.x + b.x) / 2 - dy * 0.14;
        const my = (a.y + b.y) / 2 + dx * 0.12 - 14;
        return {
          id: r.id,
          source: r.sourcePaperId,
          target: r.targetPaperId,
          type: r.relationType,
          isTechnical: r.relationType !== 'CITES',
          color: EDGE_COLORS[r.relationType] || '#60a5fa',
          d: `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
        };
      });

    return { nodes, edges };
  }, [timelinePapers, baseFiltered, relations, cy]);

  const activeLineageNeighbors = useMemo(() => {
    if (!hoveredNodeId) return new Set<string>();
    const set = new Set<string>([hoveredNodeId]);
    for (const e of lineageGraph.edges) {
      if (e.source === hoveredNodeId) set.add(e.target);
      if (e.target === hoveredNodeId) set.add(e.source);
    }
    return set;
  }, [hoveredNodeId, lineageGraph.edges]);

  // Identify active/hovered primary orb for floating sub-direction callout chips
  const focusedPrimaryId = useMemo(() => {
    if (hoveredDir) return hoveredDir;
    if (!selectedDir) return '';
    const match = orbPlaces.find(
      (o) => o.dir.id === selectedDir || o.children.some((c) => c.id === selectedDir),
    );
    return match?.dir.id || '';
  }, [hoveredDir, selectedDir, orbPlaces]);

  return (
    <div className="panel constellation-panel kg-panel">
      <div className="viz-figure-head kg-head">
        <div>
          <div className="viz-eyebrow">
            <i /> {t('KNOWLEDGE GRAPH OBSERVATORY')}
          </div>
          <strong>
            {lens === 'constellation'
              ? t('3-Tier Taxonomy Constellation & Cross-Discipline Bridges')
              : t('Seminal Paradigm Evolution & Citation Backbone')}
          </strong>
        </div>

        <div className="kg-lens-switch" role="group" aria-label={t('Knowledge graph view')}>
          <button
            type="button"
            className={lens === 'constellation' ? 'active' : ''}
            aria-pressed={lens === 'constellation'}
            onClick={() => {
              setLens('constellation');
              setHoveredNodeId('');
              onTip(null);
            }}
          >
            <Compass size={13} />
            <span>{t('Constellation')}</span>
          </button>
          <button
            type="button"
            className={lens === 'lineage' ? 'active' : ''}
            aria-pressed={lens === 'lineage'}
            onClick={() => {
              setLens('lineage');
              onTip(null);
            }}
          >
            <GitBranch size={13} />
            <span>{t('Lineage graph')}</span>
          </button>
        </div>
      </div>

      <div className="constellation-stage kg-stage">
        {lens === 'constellation' ? (
          <svg
            viewBox={`0 0 ${cw} ${ch}`}
            className="constellation-svg"
            data-testid="landscape-svg"
            aria-label={t('Interactive research direction map')}
          >
            <defs>
              <pattern id="obs-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1.2" cy="1.2" r="0.85" fill="#1e3a5f" opacity="0.7" />
              </pattern>
              <radialGradient id="hub-aura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
                <stop offset="45%" stopColor="#2dd4bf" stopOpacity="0.11" />
                <stop offset="100%" stopColor="#080d18" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="core-sphere" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#1e4976" />
                <stop offset="55%" stopColor="#0e2440" />
                <stop offset="100%" stopColor="#071222" />
              </radialGradient>
              <filter id="kg-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              {orbPlaces.map(({ dir, color }) => (
                <radialGradient key={`grad-${dir.id}`} id={`orb-${dir.id}`} cx="36%" cy="30%" r="68%">
                  <stop offset="0%" stopColor={color} stopOpacity="0.48" />
                  <stop offset="60%" stopColor="#0d1e36" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#081120" stopOpacity="1" />
                </radialGradient>
              ))}
            </defs>

            <rect width={cw} height={ch} fill="url(#obs-dots)" />
            <circle cx={cx} cy={cy} r="215" fill="url(#hub-aura)" />

            {/* Multi-layer holographic orbital telemetry rings */}
            <g pointerEvents="none">
              <ellipse
                cx={cx}
                cy={cy}
                rx={124}
                ry={74}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.16"
                strokeDasharray="2 7"
              />
              <ellipse
                cx={cx}
                cy={cy}
                rx={242}
                ry={144}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.24"
                strokeDasharray="6 10"
              />
              <ellipse
                cx={cx}
                cy={cy}
                rx={318}
                ry={188}
                fill="none"
                stroke="#2dd4bf"
                strokeOpacity="0.1"
                strokeDasharray="2 12"
              />
              {/* Slowly rotating HUD compass reticle around core */}
              <g className="kg-orbit-ring" style={{ transformOrigin: `${cx}px ${cy}px` }}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="58"
                  fill="none"
                  stroke="#38bdf8"
                  strokeOpacity="0.34"
                  strokeWidth="1"
                  strokeDasharray="14 22 4 18"
                />
              </g>
              <g className="kg-orbit-ring-rev" style={{ transformOrigin: `${cx}px ${cy}px` }}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="72"
                  fill="none"
                  stroke="#2dd4bf"
                  strokeOpacity="0.2"
                  strokeWidth="0.9"
                  strokeDasharray="4 28"
                />
              </g>
            </g>

            {/* Layer 1: Glowing Interdisciplinary Energy Bridges */}
            {crossLinks.map((link) => {
              const a = orbPlaces.find((o) => o.dir.id === link.a);
              const b = orbPlaces.find((o) => o.dir.id === link.b);
              if (!a || !b) return null;
              const qx = (a.x + b.x) * 0.34 + cx * 0.32;
              const qy = (a.y + b.y) * 0.34 + cy * 0.32;
              const mx = 0.25 * a.x + 0.5 * qx + 0.25 * b.x;
              const my = 0.25 * a.y + 0.5 * qy + 0.25 * b.y;
              const active =
                !focusedPrimaryId ||
                focusedPrimaryId === a.dir.id ||
                focusedPrimaryId === b.dir.id;
              const dPath = `M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`;
              return (
                <g key={link.a + link.b} opacity={active ? 0.85 : 0.12}>
                  <path
                    d={dPath}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={Math.min(3.6, 1.1 + Math.log2(link.count + 1) * 0.45)}
                    strokeOpacity="0.16"
                  />
                  <path
                    className="viz-cross-flow"
                    d={dPath}
                    fill="none"
                    stroke="#7dd3fc"
                    strokeWidth={Math.min(2.1, 0.85 + Math.log2(link.count + 1) * 0.28)}
                    strokeDasharray="4 8"
                    strokeOpacity="0.68"
                  />
                  {link.count >= 8 && Math.hypot(mx - cx, my - cy) > 48 && (
                    <g pointerEvents="none">
                      <rect
                        x={mx - 12}
                        y={my - 8.5}
                        width={24}
                        height={17}
                        rx={8.5}
                        fill="#081326"
                        stroke="#38bdf8"
                        strokeOpacity="0.52"
                      />
                      <text
                        x={mx}
                        y={my + 3.1}
                        textAnchor="middle"
                        fontSize="8.6"
                        fontWeight="650"
                        fill="#bae6fd"
                      >
                        {link.count}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Layer 2: Primary Direction Pillars + CCF-A/Q1 Ring Gauges + Sub-Direction Satellites */}
            {orbPlaces.map(({ dir, angle, x, y, color, papers, children }) => {
              const count = papers.length;
              const topCount = papers.filter((p) => p.isCcfA || p.isCasQ1).length;
              const topShare = count > 0 ? Math.min(0.99, topCount / count) : 0;
              const recentCount = papers.filter((p) => (p.publicationYear || 0) >= 2024).length;

              const isSelected =
                selectedDir === dir.id || children.some((c) => c.id === selectedDir);
              const isFocused = focusedPrimaryId === dir.id;
              const isDimmed = Boolean(selectedDir) && !isSelected;
              const radius = 21 + Math.min(17, Math.sqrt(count) * 1.05);
              const lines = wrapText(term(dir.name), 20);

              return (
                <g key={dir.id} opacity={isDimmed ? 0.3 : 1}>
                  {/* Radial Spine from Nucleus */}
                  <path
                    d={`M${cx},${cy} Q${(cx + x) / 2 - Math.sin(angle) * 22},${(cy + y) / 2 + Math.cos(angle) * 22} ${x},${y}`}
                    fill="none"
                    stroke={color}
                    strokeOpacity={isSelected || isFocused ? '0.92' : '0.42'}
                    strokeWidth={isSelected || isFocused ? '2.4' : '1.4'}
                  />

                  {/* Sub-direction orbital satellites */}
                  {children.slice(0, 8).map((child, j) => {
                    const totalSat = Math.min(8, children.length);
                    const spread = totalSat > 1 ? j / (totalSat - 1) - 0.5 : 0;
                    const isBottomOrb = Math.sin(angle) > 0.85;
                    const isLowerFlank = Math.sin(angle) > 0.2 && !isBottomOrb;
                    let satAngle: number;
                    if (isBottomOrb) {
                      const half = Math.ceil(totalSat / 2);
                      const isLeft = j < half;
                      const idx = isLeft ? j : j - half;
                      const sideTotal = isLeft ? half : totalSat - half;
                      const sideSpread = sideTotal > 1 ? idx / (sideTotal - 1) - 0.5 : 0;
                      satAngle = (isLeft ? Math.PI : 0) + sideSpread * 0.62;
                    } else {
                      const baseAngle = isLowerFlank
                        ? angle + (Math.cos(angle) > 0 ? -0.34 : 0.34)
                        : angle;
                      satAngle = baseAngle + spread * 1.48;
                    }
                    const dist = radius + 27 + (j % 2) * 12;
                    const sx = x + Math.cos(satAngle) * dist;
                    const sy = y + Math.sin(satAngle) * dist;
                    const satCount = dirMatches.get(child.id)?.length || 0;
                    const satSelected = selectedDir === child.id;
                    const satR = satSelected
                      ? 7.5
                      : satCount > 0
                        ? 4.4 + Math.min(3.2, Math.log10(satCount + 1) * 1.55)
                        : 2.8;

                    return (
                      <g
                        key={child.id}
                        className="viz-sat-node"
                        role="button"
                        tabIndex={0}
                        aria-label={term(child.name)}
                        onClick={() => onSelectDir(satSelected ? '' : child.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onSelectDir(satSelected ? '' : child.id);
                        }}
                        onPointerEnter={(e) => {
                          onHoverDir(dir.id);
                          onTip({
                            title: term(child.name),
                            meta: `${formatNumber(satCount)} ${t('Papers')} · ${term(dir.name)}`,
                            desc: t('Click to filter timeline to this sub-direction'),
                            x: e.clientX,
                            y: e.clientY,
                          });
                        }}
                        onPointerLeave={() => {
                          onHoverDir('');
                          onTip(null);
                        }}
                      >
                        <line
                          x1={x}
                          y1={y}
                          x2={sx}
                          y2={sy}
                          stroke={color}
                          strokeOpacity={satSelected || isFocused ? '0.78' : '0.3'}
                          strokeDasharray={satSelected ? undefined : '2 3'}
                        />
                        <circle
                          cx={sx}
                          cy={sy}
                          r={satR + 3}
                          fill={color}
                          fillOpacity={satSelected ? 0.25 : 0.08}
                        />
                        <circle
                          cx={sx}
                          cy={sy}
                          r={satR}
                          fill={satSelected ? '#ffffff' : color}
                          fillOpacity={satCount > 0 ? 0.94 : 0.35}
                          stroke={satSelected ? color : '#081120'}
                          strokeWidth={1.4}
                        />
                      </g>
                    );
                  })}

                  {/* Primary Direction Orb */}
                  <g
                    className="viz-map-node"
                    data-testid="landscape-direction"
                    role="button"
                    tabIndex={0}
                    aria-label={term(dir.name)}
                    style={{ cursor: 'pointer' }}
                    onClick={() => onSelectDir(selectedDir === dir.id ? '' : dir.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSelectDir(selectedDir === dir.id ? '' : dir.id);
                    }}
                    onPointerEnter={(e) => {
                      onHoverDir(dir.id);
                      onTip({
                        title: term(dir.name),
                        badge: `${Math.round(topShare * 100)}% CCF-A / Q1`,
                        meta: `${formatNumber(count)} ${t('Papers')} · ${formatNumber(recentCount)} (2024+) · ${children.length} ${t('sub-directions')}`,
                        desc: dir.description ? term(dir.description) : undefined,
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }}
                    onPointerLeave={() => {
                      onHoverDir('');
                      onTip(null);
                    }}
                  >
                    {/* Active / Hover Luminous Halo */}
                    {(isSelected || isFocused) && (
                      <circle
                        className="viz-pulse-ring"
                        cx={x}
                        cy={y}
                        r={radius + 11}
                        fill="none"
                        stroke={color}
                        strokeWidth="1.8"
                        filter="url(#kg-glow)"
                      />
                    )}
                    {/* Outer Glass Halo */}
                    <circle
                      cx={x}
                      cy={y}
                      r={radius + 6}
                      fill={color}
                      fillOpacity={isSelected || isFocused ? '0.16' : '0.07'}
                      stroke={color}
                      strokeOpacity={isSelected || isFocused ? '0.75' : '0.24'}
                      strokeWidth="1"
                    />
                    {/* Real CCF-A + CAS Q1 Share Gauge Ring */}
                    {topShare > 0.02 && (
                      <path
                        d={describeArc(x, y, radius + 3.2, 0, Math.min(358, topShare * 360))}
                        fill="none"
                        stroke={color}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeOpacity="0.92"
                        filter={isSelected || isFocused ? 'url(#kg-glow)' : undefined}
                      />
                    )}
                    {/* Core Depth Sphere */}
                    <circle
                      cx={x}
                      cy={y}
                      r={radius}
                      fill={`url(#orb-${dir.id})`}
                      stroke={isSelected ? '#ffffff' : color}
                      strokeWidth={isSelected ? '2' : '1.4'}
                      strokeOpacity={isSelected ? '0.96' : '0.78'}
                    />
                    {/* Paper Count + Momentum Pill */}
                    <text
                      x={x}
                      y={y + 2}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="14.5"
                      fontWeight="750"
                    >
                      {count}
                    </text>
                    <text
                      x={x}
                      y={y + 13.5}
                      textAnchor="middle"
                      fill={color}
                      fontSize="8.2"
                      fontWeight="650"
                      opacity="0.95"
                    >
                      {recentCount > 0 ? `+${recentCount} '24+` : `${Math.round(topShare * 100)}% Q1`}
                    </text>

                    {/* High-Contrast Pill Label Under Orb */}
                    <text
                      x={x}
                      y={y + radius + 18}
                      textAnchor="middle"
                      fill="#e2edf7"
                      fontSize="11.6"
                      fontWeight="630"
                      stroke="#070e1b"
                      strokeWidth="4.6"
                      paintOrder="stroke"
                    >
                      {lines.slice(0, 2).map((line, k) => (
                        <tspan key={k} x={x} dy={k ? 14 : 0}>
                          {line}
                        </tspan>
                      ))}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Layer 0: Luminous Central Domain Nucleus */}
            <g
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectDir('')}
              aria-label={t('All directions')}
            >
              <circle
                className="viz-pulse-ring"
                cx={cx}
                cy={cy}
                r="46"
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.34"
              />
              <circle
                cx={cx}
                cy={cy}
                r="38"
                fill="#0b1c32"
                stroke="#38bdf8"
                strokeOpacity="0.62"
                strokeDasharray="3 5"
              />
              <circle
                cx={cx}
                cy={cy}
                r="30"
                fill="url(#core-sphere)"
                stroke="#2dd4bf"
                strokeWidth="1.8"
                filter="url(#kg-glow)"
              />
              <text
                x={cx}
                y={cy + 2}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="16"
                fontWeight="780"
              >
                {baseFiltered.length}
              </text>
              <text
                x={cx}
                y={cy + 14.5}
                textAnchor="middle"
                fill="#7dd3fc"
                fontSize="8.2"
                fontWeight="650"
                letterSpacing="0.06em"
              >
                {t('PAPERS')}
              </text>
            </g>
          </svg>
        ) : (
          /* LENS 2: Stratified Seminal Knowledge Lineage Graph */
          <svg
            viewBox={`0 0 ${cw} ${ch}`}
            className="constellation-svg"
            data-testid="lineage-graph-svg"
            aria-label={t('Seminal Paradigm Evolution & Citation Backbone')}
          >
            <defs>
              <pattern id="lg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1.2" cy="1.2" r="0.85" fill="#1e3a5f" opacity="0.65" />
              </pattern>
              <filter id="lg-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              {Object.entries(EDGE_COLORS).map(([type, color]) => (
                <marker
                  key={type}
                  id={`lg-arr-${type}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 1 2 L 8 5 L 1 8 z" fill={color} />
                </marker>
              ))}
            </defs>

            <rect width={cw} height={ch} fill="url(#lg-grid)" />

            {/* 4 Paradigm Strata Columns */}
            {STRATA.map((st, idx) => {
              const colX = 24 + idx * 182;
              return (
                <g key={st.key}>
                  <rect
                    x={colX}
                    y={14}
                    width={172}
                    height={ch - 26}
                    rx={12}
                    fill={st.color}
                    fillOpacity={0.045}
                    stroke={st.color}
                    strokeOpacity={0.18}
                  />
                  <rect
                    x={colX + 10}
                    y={24}
                    width={152}
                    height={22}
                    rx={6}
                    fill={st.color}
                    fillOpacity={0.14}
                    stroke={st.color}
                    strokeOpacity={0.32}
                  />
                  <text
                    x={colX + 86}
                    y={38.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="680"
                    fill={st.color}
                  >
                    {t(st.label)}
                  </text>
                </g>
              );
            })}

            {/* Luminous Directed Knowledge Edges */}
            {lineageGraph.edges.map((e) => {
              const highlighted =
                !hoveredNodeId ||
                e.source === hoveredNodeId ||
                e.target === hoveredNodeId;
              return (
                <path
                  key={e.id}
                  d={e.d}
                  fill="none"
                  stroke={e.color}
                  strokeWidth={e.isTechnical ? 2 : 1.15}
                  strokeOpacity={
                    !hoveredNodeId
                      ? e.isTechnical
                        ? 0.72
                        : 0.24
                      : highlighted
                        ? 0.94
                        : 0.06
                  }
                  className={e.isTechnical && highlighted ? 'viz-arc-flow' : undefined}
                  markerEnd={`url(#lg-arr-${e.type})`}
                />
              );
            })}

            {/* Seminal Paper Nodes */}
            {lineageGraph.nodes.map((node) => {
              const isHover = hoveredNodeId === node.paper.id;
              const isNeighbor = activeLineageNeighbors.has(node.paper.id);
              const dimmed = Boolean(hoveredNodeId) && !isNeighbor;
              const cites = node.paper.citationCount || 0;
              return (
                <g
                  key={node.paper.id}
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  opacity={dimmed ? 0.2 : 1}
                  onClick={() => onOpenPaper(node.paper.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onOpenPaper(node.paper.id);
                  }}
                  onPointerEnter={(e) => {
                    setHoveredNodeId(node.paper.id);
                    onTip({
                      title: node.paper.title,
                      badge: node.paper.venueTier ? t(node.paper.venueTier) : undefined,
                      meta: `${node.paper.publicationYear || ''} · ${node.paper.venueAcronym} · ${formatNumber(cites)} ${t('Citations')}`,
                      desc: node.paper.abstract ? short(node.paper.abstract, 150) : undefined,
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  onPointerLeave={() => {
                    setHoveredNodeId('');
                    onTip(null);
                  }}
                >
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.r + (isHover ? 6 : 3)}
                    fill={node.color}
                    fillOpacity={isHover ? 0.28 : 0.1}
                    filter={isHover ? 'url(#lg-glow)' : undefined}
                  />
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.r}
                    fill="#091529"
                    stroke={isHover ? '#ffffff' : node.color}
                    strokeWidth={isHover ? 2.2 : 1.5}
                  />
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={Math.max(3, node.r * 0.44)}
                    fill={node.color}
                    fillOpacity="0.88"
                  />
                  <text
                    x={node.x}
                    y={node.y + node.r + 12}
                    textAnchor="middle"
                    fontSize="9.8"
                    fontWeight="640"
                    fill="#e2edf7"
                    stroke="#070e1b"
                    strokeWidth="3.6"
                    paintOrder="stroke"
                  >
                    {short(node.paper.shortTitle || node.paper.title, 18)}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + node.r + 22.5}
                    textAnchor="middle"
                    fontSize="8.2"
                    fill="#94a3b8"
                    stroke="#070e1b"
                    strokeWidth="2.8"
                    paintOrder="stroke"
                  >
                    {node.paper.publicationYear} · {node.paper.venueAcronym}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      <div className="kg-foot">
        <span className="kg-foot-item">
          <Layers size={12} color="#38bdf8" />
          {lens === 'constellation'
            ? t('Outer ring gauge = CCF-A & CAS Q1 share · Click any orb or satellite to reshape the timeline')
            : t('Showing {nodes} seminal works & {edges} verified lineage links · Click any node for paper drawer', {
                nodes: formatNumber(lineageGraph.nodes.length),
                edges: formatNumber(lineageGraph.edges.length),
              })}
        </span>
        <span className="kg-foot-pill">
          <Sparkles size={11} />
          {t('{count} interdisciplinary bridges', { count: formatNumber(crossLinks.length) })}
        </span>
      </div>
    </div>
  );
}
