'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Compass,
  Database,
  Flame,
  GitBranch,
  Layers,
  Lock,
  Network,
  Route,
  Sparkles,
  Target,
  Unlock,
} from 'lucide-react';
import type { Dataset, Direction, Relation } from '@/lib/types';
import type { EnrichedPaper, PaperRole } from '@/lib/open-atlas';
import { getDomainEntry, type AtlasDomainSlug } from '@/lib/domains';
import { useOpenAtlas } from '@/components/layout/open-context';
import { useLocale } from '@/components/shared/Language';
import { pretty, short, type Hierarchy } from '@/lib/visualization/model';
import {
  buildGapMatrix,
  buildHeteroGraph,
  buildReadingPath,
  buildStorylineGraph,
  STORYLINE_EDGE_COLORS,
  traceHeteroSelection,
  traceMultiHopChain,
  type FlowDirection,
  type GapCell,
  type HeteroNode,
  type StorylineEdge,
} from '@/lib/visualization/knowledge-graph';

type GraphLens = 'constellation' | 'lineage' | 'hetero' | 'gaps';
type RingMetric = 'quality' | 'momentum';
type BridgeMode = 'shared' | 'citations';
type EdgeLayerFilter = 'all' | 'technical' | 'derived';

export interface OrbPlace {
  dir: Direction;
  angle: number;
  x: number;
  y: number;
  color: string;
  papers: EnrichedPaper[];
  children: Array<{ id: string; name: string }>;
}

export interface CrossLink {
  a: string;
  b: string;
  count: number;
}

export interface TipPayload {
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
  crossCitationLinks: CrossLink[];
  dirMatches: Map<string, EnrichedPaper[]>;
  baseFiltered: EnrichedPaper[];
  timelinePapers: EnrichedPaper[];
  relations: Relation[];
  datasets: Dataset[];
  directions: Direction[];
  tree: Hierarchy;
  selectedDir: string;
  hoveredDir: string;
  selectedPaperId: string;
  bridgeFilter: [string, string] | null;
  methodFamilyFilter: string;
  onSelectDir: (id: string) => void;
  onHoverDir: (id: string) => void;
  onSelectBridge: (pair: [string, string] | null) => void;
  onSelectMethodFamily: (familyName: string) => void;
  onSelectInstitution: (instName: string) => void;
  onSelectPaper: (paperId: string) => void;
  onOpenPaper: (paperId: string) => void;
  onSwitchDomain: (slug: AtlasDomainSlug) => void;
  onTip: (tip: TipPayload | null) => void;
  wrapText: (text: string, limit: number) => string[];
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

function diamondPoints(cx: number, cy: number, r: number): string {
  return `${cx.toFixed(1)},${(cy - r).toFixed(1)} ${(cx + r).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + r).toFixed(1)} ${(cx - r).toFixed(1)},${cy.toFixed(1)}`;
}

function roleLabel(role: PaperRole, isZh: boolean): string {
  if (role === 'foundation') return isZh ? '奠基底座' : 'Foundation';
  if (role === 'dataset') return isZh ? '数据集/基准' : 'Dataset / Bench';
  if (role === 'survey') return isZh ? '领域综述' : 'Survey';
  return isZh ? '方法论文' : 'Method';
}

function stageLabel(stage: string, isZh: boolean): { text: string; color: string } {
  switch (stage) {
    case 'foundation':
      return { text: isZh ? '奠基起点' : 'Foundation', color: '#38bdf8' };
    case 'turning-point':
      return { text: isZh ? '关键转折' : 'Turning Point', color: '#a78bfa' };
    case 'paradigm-leap':
      return { text: isZh ? '范式跃迁' : 'Paradigm Leap', color: '#2dd4bf' };
    case 'benchmark':
      return { text: isZh ? '核心基准' : 'Benchmark', color: '#fbbf24' };
    case 'survey':
      return { text: isZh ? '权威综述' : 'Survey', color: '#94a3b8' };
    default:
      return { text: isZh ? '最新前沿' : 'Frontier', color: '#f472b6' };
  }
}

function renderRoleGlyph(
  role: PaperRole,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string,
  strokeWidth: number,
) {
  if (role === 'foundation') {
    return (
      <polygon
        points={hexPoints(x, y, r + 1.2)}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (role === 'dataset') {
    return (
      <polygon
        points={diamondPoints(x, y, r + 1.4)}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (role === 'survey') {
    const s = r * 1.65;
    return (
      <rect
        x={x - s / 2}
        y={y - s / 2}
        width={s}
        height={s}
        rx={3.5}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

export function KnowledgeObservatory({
  orbPlaces,
  crossLinks,
  crossCitationLinks,
  dirMatches,
  baseFiltered,
  timelinePapers,
  relations,
  datasets,
  directions,
  tree,
  selectedDir,
  hoveredDir,
  selectedPaperId,
  bridgeFilter,
  methodFamilyFilter,
  onSelectDir,
  onHoverDir,
  onSelectBridge,
  onSelectMethodFamily,
  onSelectInstitution,
  onSelectPaper,
  onOpenPaper,
  onSwitchDomain,
  onTip,
  wrapText,
}: KnowledgeObservatoryProps) {
  const { locale, t, term, number: formatNumber } = useLocale();
  const isZh = locale === 'zh-CN';
  const { domainSlug } = useOpenAtlas();
  const domainEntry = getDomainEntry(domainSlug);

  const [lens, setLens] = useState<GraphLens>('constellation');

  // Lens 1 (Constellation) sub-controls
  const [ringMetric, setRingMetric] = useState<RingMetric>('quality');
  const [bridgeMode, setBridgeMode] = useState<BridgeMode>('shared');

  // Lens 2 (Lineage Storyline + Guided Reading Path) sub-controls
  const [flowDir, setFlowDir] = useState<FlowDirection>('evolution');
  const [edgeFilter, setEdgeFilter] = useState<EdgeLayerFilter>('all');
  const [readingMode, setReadingMode] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState('');
  const [lockedNodeId, setLockedNodeId] = useState('');
  const [hoveredEdgeId, setHoveredEdgeId] = useState('');

  // Lens 3 (Heterogeneous Graph) sub-controls
  const [heteroRightMode, setHeteroRightMode] = useState<'datasets' | 'institutions'>('datasets');
  const [hoveredHeteroId, setHoveredHeteroId] = useState('');
  const [lockedHeteroId, setLockedHeteroId] = useState('');

  // Lens 4 (Gap Finder) sub-controls
  const [selectedGapKey, setSelectedGapKey] = useState('');

  // Reset ephemeral selection when domain changes
  useEffect(() => {
    setHoveredNodeId('');
    setLockedNodeId('');
    setHoveredEdgeId('');
    setHoveredHeteroId('');
    setLockedHeteroId('');
    setSelectedGapKey('');
  }, [domainSlug]);

  const cw = 760;
  const ch = 468;
  const cx = cw / 2;
  const cy = ch / 2;

  const activeScope = timelinePapers.length ? timelinePapers : baseFiltered;
  const selectedDirObj = selectedDir ? tree.byId.get(selectedDir) : null;

  // Build Guided Reading Path (first pass without storyline ids so we can pin stops into storyline!)
  const readingTrackSeed = useMemo(
    () =>
      buildReadingPath({
        domainSlug,
        papers: activeScope,
        relations,
        eras: domainEntry.eras,
        storylineNodeIds: new Set(),
        selectedDirName: selectedDirObj?.name,
      }),
    [domainSlug, activeScope, relations, domainEntry.eras, selectedDirObj?.name],
  );

  const pinnedReadingIds = useMemo(
    () => (readingMode ? new Set(readingTrackSeed.map((s) => s.paper.id)) : undefined),
    [readingMode, readingTrackSeed],
  );

  // Lens 2: Upgraded Storyline Graph
  const storylineGraph = useMemo(
    () =>
      buildStorylineGraph({
        papers: activeScope,
        relations,
        eras: domainEntry.eras,
        flowDirection: flowDir,
        includeDerived: edgeFilter !== 'technical',
        maxPerColumn: 6,
        canvasHeight: ch,
        pinnedReadingIds,
      }),
    [activeScope, relations, domainEntry.eras, flowDir, edgeFilter, ch, pinnedReadingIds],
  );

  const storylineNodeMap = useMemo(
    () => new Map(storylineGraph.nodes.map((n) => [n.paper.id, n])),
    [storylineGraph.nodes],
  );

  const readingTrack = useMemo(
    () =>
      readingTrackSeed.map((s) => ({
        ...s,
        inStoryline: storylineNodeMap.has(s.paper.id),
      })),
    [readingTrackSeed, storylineNodeMap],
  );

  const readingStepByPaper = useMemo(
    () => new Map(readingTrack.map((s) => [s.paper.id, s])),
    [readingTrack],
  );

  const visibleStoryEdges = useMemo(() => {
    if (edgeFilter === 'technical') {
      return storylineGraph.edges.filter((e) => e.kind === 'technical');
    }
    if (edgeFilter === 'derived') {
      return storylineGraph.edges.filter(
        (e) => e.kind === 'technical' || e.kind === 'co-cited' || e.kind === 'competes',
      );
    }
    return storylineGraph.edges;
  }, [storylineGraph.edges, edgeFilter]);

  const activeFocusStoryId = hoveredNodeId || lockedNodeId;
  const multiHop = useMemo(
    () => traceMultiHopChain(activeFocusStoryId, visibleStoryEdges),
    [activeFocusStoryId, visibleStoryEdges],
  );

  const lockedStoryNode = lockedNodeId ? storylineNodeMap.get(lockedNodeId) || null : null;

  // Lens 3: 4-Column Multi-Entity Heterogeneous Knowledge Graph
  const heteroGraph = useMemo(
    () =>
      buildHeteroGraph({
        domainSlug,
        directions,
        papers: baseFiltered,
        datasets,
        tree,
        rightMode: heteroRightMode,
        canvasHeight: ch,
      }),
    [domainSlug, directions, baseFiltered, datasets, tree, heteroRightMode, ch],
  );

  const activeHeteroFocusId = hoveredHeteroId || lockedHeteroId;
  const heteroTrace = useMemo(
    () => traceHeteroSelection(activeHeteroFocusId, heteroGraph),
    [activeHeteroFocusId, heteroGraph],
  );
  const lockedHeteroNode: HeteroNode | null = useMemo(
    () => heteroGraph.nodes.find((n) => n.id === lockedHeteroId) || null,
    [heteroGraph.nodes, lockedHeteroId],
  );

  // Lens 4: Research Gap & Opportunity Matrix
  const gapMatrix = useMemo(
    () =>
      buildGapMatrix({
        domainSlug,
        directions,
        papers: baseFiltered,
        tree,
      }),
    [domainSlug, directions, baseFiltered, tree],
  );

  const activeGapCell: GapCell | null = useMemo(() => {
    if (selectedGapKey && gapMatrix.cellMap.has(selectedGapKey)) {
      return gapMatrix.cellMap.get(selectedGapKey)!;
    }
    return gapMatrix.opportunities[0]?.cell || null;
  }, [selectedGapKey, gapMatrix]);

  const activeGapOpp = useMemo(() => {
    if (!activeGapCell) return null;
    const matched = gapMatrix.opportunities.find(
      (o) =>
        o.cell.rowId === activeGapCell.rowId &&
        o.cell.colId === activeGapCell.colId,
    );
    if (matched) return matched;
    const dirList = (dirMatches.get(activeGapCell.rowId) || [])
      .slice()
      .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0))
      .slice(0, 3);
    const metList = baseFiltered
      .filter((p) => p.methodFamily === activeGapCell.colLabel)
      .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0))
      .slice(0, 3);
    return {
      cell: activeGapCell,
      rationaleEn:
        activeGapCell.status === 'gap'
          ? `Untapped cross-paradigm frontier: only ${activeGapCell.count} papers combine these two fast-growing dimensions.`
          : `${activeGapCell.count} papers (${Math.round(activeGapCell.recentShare * 100)}% since 2024) · avg ${formatNumber(activeGapCell.avgCitations)} citations.`,
      rationaleZh:
        activeGapCell.status === 'gap'
          ? `高潜范式迁移空白：仅 ${activeGapCell.count} 篇论文交叉覆盖这两个高增速维度。`
          : `共 ${activeGapCell.count} 篇论文（2024+ 占 ${Math.round(activeGapCell.recentShare * 100)}%），篇均被引 ${formatNumber(activeGapCell.avgCitations)} 次。`,
      directionSeeds: dirList,
      methodSeeds: metList,
    };
  }, [activeGapCell, gapMatrix.opportunities, dirMatches, baseFiltered, formatNumber]);

  // Constellation active primary orb (drives floating sub-direction callout chips!)
  const focusedPrimaryId = useMemo(() => {
    if (hoveredDir) return hoveredDir;
    if (!selectedDir) return '';
    const match = orbPlaces.find(
      (o) => o.dir.id === selectedDir || o.children.some((c) => c.id === selectedDir),
    );
    return match?.dir.id || '';
  }, [hoveredDir, selectedDir, orbPlaces]);

  const activeBridges = bridgeMode === 'shared' ? crossLinks : crossCitationLinks;
  const maxBridgeCount = useMemo(
    () => Math.max(1, ...activeBridges.map((l) => l.count)),
    [activeBridges],
  );

  // Reading path narrative spine path connecting stops present in storyline
  const readingSpinePoints = useMemo(() => {
    if (!readingMode) return [];
    return readingTrack
      .map((stop) => {
        const node = storylineNodeMap.get(stop.paper.id);
        return node ? { stop, node } : null;
      })
      .filter((x): x is { stop: (typeof readingTrack)[number]; node: NonNullable<ReturnType<typeof storylineNodeMap.get>> } => Boolean(x));
  }, [readingMode, readingTrack, storylineNodeMap]);

  const renderEdgeTooltip = (e: StorylineEdge, clientX: number, clientY: number) => {
    const src = storylineNodeMap.get(e.rawSourceId)?.paper;
    const dst = storylineNodeMap.get(e.rawTargetId)?.paper;
    const fromP = storylineNodeMap.get(e.fromId)?.paper;
    const toP = storylineNodeMap.get(e.toId)?.paper;
    const delta = isZh ? e.deltaTagZh || e.deltaTag : e.deltaTag;
    const titleStr =
      flowDir === 'evolution' && e.directed
        ? `${fromP?.shortTitle || '?'}  →  ${toP?.shortTitle || '?'}`
        : `${src?.shortTitle || '?'}  →  ${dst?.shortTitle || '?'}`;
    onTip({
      title: titleStr,
      badge: delta || t(pretty(e.type)),
      meta: `${t(pretty(e.type))} · ${src?.shortTitle || '?'} (${src?.publicationYear || ''}) → ${dst?.shortTitle || '?'} (${dst?.publicationYear || ''})`,
      desc: e.evidence || undefined,
      x: clientX,
      y: clientY,
    });
  };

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
              : lens === 'lineage'
                ? readingMode
                  ? t('Guided Reading Path & Technical Evolution Storyline')
                  : t('Seminal Paradigm Evolution & Citation Backbone')
                : lens === 'hetero'
                  ? t('Multi-Entity Knowledge Graph: Directions · Methods · Papers · Benchmarks')
                  : t('Research Gap & Frontier Opportunity Discovery')}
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
              setHoveredEdgeId('');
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
          <button
            type="button"
            className={lens === 'hetero' ? 'active' : ''}
            aria-pressed={lens === 'hetero'}
            onClick={() => {
              setLens('hetero');
              onTip(null);
            }}
          >
            <Network size={13} />
            <span>{t('Entity graph')}</span>
          </button>
          <button
            type="button"
            className={lens === 'gaps' ? 'active' : ''}
            aria-pressed={lens === 'gaps'}
            onClick={() => {
              setLens('gaps');
              onTip(null);
            }}
          >
            <Target size={13} />
            <span>{t('Gap finder')}</span>
          </button>
        </div>
      </div>

      {/* Lens-Specific Compact Semantic Sub-Bar */}
      <div className="kg-subbar">
        {lens === 'constellation' && (
          <>
            <div className="kg-chip-group" role="group" aria-label={t('Outer ring metric')}>
              <span className="kg-subbar-label">{t('Ring')}:</span>
              <button
                type="button"
                className={ringMetric === 'quality' ? 'active' : ''}
                onClick={() => setRingMetric('quality')}
              >
                {t('CCF-A / Q1 share')}
              </button>
              <button
                type="button"
                className={ringMetric === 'momentum' ? 'active' : ''}
                onClick={() => setRingMetric('momentum')}
              >
                <Flame size={11} /> {t('2024+ momentum')}
              </button>
            </div>
            <div className="kg-chip-group" role="group" aria-label={t('Bridge metric')}>
              <span className="kg-subbar-label">{t('Bridges')}:</span>
              <button
                type="button"
                className={bridgeMode === 'shared' ? 'active' : ''}
                onClick={() => setBridgeMode('shared')}
              >
                {t('Shared papers')}
              </button>
              <button
                type="button"
                className={bridgeMode === 'citations' ? 'active' : ''}
                onClick={() => setBridgeMode('citations')}
              >
                {t('Citation flow')}
              </button>
            </div>
          </>
        )}

        {lens === 'lineage' && (
          <>
            <button
              type="button"
              className={'kg-action-pill ' + (readingMode ? 'is-reading' : '')}
              aria-pressed={readingMode}
              data-testid="reading-path-toggle"
              onClick={() => setReadingMode((v) => !v)}
            >
              <Route size={12} />
              <span>{t('Guided reading path')}</span>
              <b>{readingTrack.length}</b>
            </button>

            <div className="kg-chip-group" role="group" aria-label={t('Edge direction')}>
              <button
                type="button"
                className={flowDir === 'evolution' ? 'active' : ''}
                onClick={() => setFlowDir('evolution')}
                title={t('Arrows flow chronologically from predecessor to successor')}
              >
                <ArrowLeftRight size={11} /> {t('Evolution →')}
              </button>
              <button
                type="button"
                className={flowDir === 'citation' ? 'active' : ''}
                onClick={() => setFlowDir('citation')}
                title={t('Arrows point from citing paper back to cited reference')}
              >
                {t('Citation ←')}
              </button>
            </div>

            <div className="kg-chip-group" role="group" aria-label={t('Edge layers')}>
              <button
                type="button"
                className={edgeFilter === 'all' ? 'active' : ''}
                onClick={() => setEdgeFilter('all')}
              >
                {t('Full backbone')}
              </button>
              <button
                type="button"
                className={edgeFilter === 'technical' ? 'active' : ''}
                onClick={() => setEdgeFilter('technical')}
              >
                {t('Technical only')} ({storylineGraph.stats.technicalEdges})
              </button>
              <button
                type="button"
                className={edgeFilter === 'derived' ? 'active' : ''}
                onClick={() => setEdgeFilter('derived')}
              >
                {t('Co-cited & rivals')} ({storylineGraph.stats.derivedEdges})
              </button>
            </div>
          </>
        )}

        {lens === 'hetero' && (
          <>
            <div className="kg-chip-group" role="group" aria-label={t('Anchor entity layer')}>
              <span className="kg-subbar-label">{t('Anchor layer')}:</span>
              <button
                type="button"
                className={heteroRightMode === 'datasets' ? 'active' : ''}
                onClick={() => {
                  setHeteroRightMode('datasets');
                  setLockedHeteroId('');
                }}
              >
                <Database size={11} /> {t('Datasets & benchmarks')}
              </button>
              <button
                type="button"
                className={heteroRightMode === 'institutions' ? 'active' : ''}
                onClick={() => {
                  setHeteroRightMode('institutions');
                  setLockedHeteroId('');
                }}
              >
                <Building2 size={11} /> {t('Leading institutions')}
              </button>
            </div>
            <span className="kg-subbar-hint">
              {t('Click any direction, method family, paper, or dataset to trace cross-entity links')}
            </span>
          </>
        )}

        {lens === 'gaps' && (
          <>
            <span className="kg-gap-legend-item">
              <i className="kg-swatch is-gap" /> {t('Frontier gap (high growth, ≤5 papers)')}
            </span>
            <span className="kg-gap-legend-item">
              <i className="kg-swatch is-emerging" /> {t('Emerging surge (≥72% since 2024)')}
            </span>
            <span className="kg-gap-legend-item">
              <i className="kg-swatch is-hot" /> {t('Hot core')}
            </span>
          </>
        )}
      </div>

      {/* MAIN VISUAL STAGE */}
      <div className={'constellation-stage kg-stage ' + (lens === 'gaps' ? 'is-matrix' : '')}>
        {lens === 'constellation' && (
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
                <radialGradient
                  key={`grad-${dir.id}`}
                  id={`orb-${dir.id}`}
                  cx="36%"
                  cy="30%"
                  r="68%"
                >
                  <stop offset="0%" stopColor={color} stopOpacity="0.48" />
                  <stop offset="60%" stopColor="#0d1e36" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#081120" stopOpacity="1" />
                </radialGradient>
              ))}
            </defs>

            <rect width={cw} height={ch} fill="url(#obs-dots)" />
            <circle cx={cx} cy={cy} r="218" fill="url(#hub-aura)" />

            {/* Multi-layer holographic orbital rings */}
            <g pointerEvents="none">
              <ellipse
                cx={cx}
                cy={cy}
                rx={124}
                ry={70}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.16"
                strokeDasharray="2 7"
              />
              <ellipse
                cx={cx}
                cy={cy}
                rx={242}
                ry={136}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.24"
                strokeDasharray="6 10"
              />
              <ellipse
                cx={cx}
                cy={cy}
                rx={318}
                ry={178}
                fill="none"
                stroke="#2dd4bf"
                strokeOpacity="0.1"
                strokeDasharray="2 12"
              />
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

            {/* Layer 1: Interactive Interdisciplinary Energy Bridges */}
            {activeBridges.map((link) => {
              const a = orbPlaces.find((o) => o.dir.id === link.a);
              const b = orbPlaces.find((o) => o.dir.id === link.b);
              if (!a || !b) return null;
              const qx = (a.x + b.x) * 0.34 + cx * 0.32;
              const qy = (a.y + b.y) * 0.34 + cy * 0.32;
              const mx = 0.25 * a.x + 0.5 * qx + 0.25 * b.x;
              const my = 0.25 * a.y + 0.5 * qy + 0.25 * b.y;
              const isBridgeSelected =
                Boolean(bridgeFilter) &&
                ((bridgeFilter![0] === link.a && bridgeFilter![1] === link.b) ||
                  (bridgeFilter![0] === link.b && bridgeFilter![1] === link.a));
              const active =
                isBridgeSelected ||
                (!bridgeFilter &&
                  (!focusedPrimaryId ||
                    focusedPrimaryId === a.dir.id ||
                    focusedPrimaryId === b.dir.id));
              const dPath = `M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`;
              const ratio = link.count / maxBridgeCount;
              const showBadge =
                (isBridgeSelected || ratio >= 0.14 || link.count >= 6) &&
                Math.hypot(mx - cx, my - cy) > 46;

              return (
                <g
                  key={link.a + link.b}
                  opacity={active ? 0.92 : 0.12}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${term(a.dir.name)} ↔ ${term(b.dir.name)} (${link.count})`}
                  onClick={() =>
                    onSelectBridge(isBridgeSelected ? null : [link.a, link.b])
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectBridge(isBridgeSelected ? null : [link.a, link.b]);
                    }
                  }}
                  onPointerEnter={(e) =>
                    onTip({
                      title: `${term(a.dir.name)}  ↔  ${term(b.dir.name)}`,
                      badge:
                        bridgeMode === 'shared'
                          ? `${formatNumber(link.count)} ${t('Shared papers')}`
                          : `${formatNumber(link.count)} ${t('Cross-citations')}`,
                      meta: t('Interdisciplinary bridge'),
                      desc: t('Click this bridge to filter the timeline to papers connecting both directions'),
                      x: e.clientX,
                      y: e.clientY,
                    })
                  }
                  onPointerLeave={() => onTip(null)}
                >
                  {/* Transparent wide hit-area so bridges are effortless to hover/click */}
                  <path d={dPath} fill="none" stroke="transparent" strokeWidth={12} />
                  <path
                    d={dPath}
                    fill="none"
                    stroke={isBridgeSelected ? '#2dd4bf' : '#38bdf8'}
                    strokeWidth={
                      isBridgeSelected
                        ? 4.2
                        : Math.min(3.6, 1.1 + Math.log2(link.count + 1) * 0.42)
                    }
                    strokeOpacity={isBridgeSelected ? '0.35' : '0.16'}
                  />
                  <path
                    className="viz-cross-flow"
                    d={dPath}
                    fill="none"
                    stroke={isBridgeSelected ? '#5eead4' : '#7dd3fc'}
                    strokeWidth={
                      isBridgeSelected
                        ? 2.4
                        : Math.min(2.1, 0.85 + Math.log2(link.count + 1) * 0.25)
                    }
                    strokeDasharray="4 8"
                    strokeOpacity={isBridgeSelected ? '0.95' : '0.66'}
                  />
                  {showBadge && (
                    <g pointerEvents="none">
                      <rect
                        x={mx - 15}
                        y={my - 8.5}
                        width={30}
                        height={17}
                        rx={8.5}
                        fill={isBridgeSelected ? '#0f2e3a' : '#081326'}
                        stroke={isBridgeSelected ? '#2dd4bf' : '#38bdf8'}
                        strokeOpacity={isBridgeSelected ? '0.9' : '0.52'}
                      />
                      <text
                        x={mx}
                        y={my + 3.1}
                        textAnchor="middle"
                        fontSize="8.4"
                        fontWeight="650"
                        fill={isBridgeSelected ? '#99f6e4' : '#bae6fd'}
                      >
                        {link.count >= 1000
                          ? `${(link.count / 1000).toFixed(1)}k`
                          : link.count}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Layer 2: Primary Direction Orbs + Metric Ring Gauges + Overflow-Safe Satellites */}
            {orbPlaces.map(({ dir, angle, x, y, color, papers, children }) => {
              const count = papers.length;
              const topCount = papers.filter((p) => p.isCcfA || p.isCasQ1).length;
              const topShare = count > 0 ? Math.min(0.99, topCount / count) : 0;
              const recentCount = papers.filter((p) => (p.publicationYear || 0) >= 2024).length;
              const recentShare = count > 0 ? Math.min(0.99, recentCount / count) : 0;
              const ringShare = ringMetric === 'quality' ? topShare : recentShare;
              const ringColor = ringMetric === 'momentum' && recentShare >= 0.7 ? '#fb923c' : color;

              const isSelected =
                selectedDir === dir.id ||
                children.some((c) => c.id === selectedDir) ||
                Boolean(bridgeFilter?.includes(dir.id));
              const isFocused = focusedPrimaryId === dir.id;
              const isDimmed = (Boolean(selectedDir) || Boolean(bridgeFilter)) && !isSelected;
              const radius = 21 + Math.min(16, Math.sqrt(count) * 1.0);
              const lines = wrapText(term(dir.name), 20);
              const isTopOrb = Math.sin(angle) < -0.85;
              const isBottomOrb = Math.sin(angle) > 0.85;
              const isLowerFlank = Math.sin(angle) > 0.2 && !isBottomOrb;

              return (
                <g key={dir.id} opacity={isDimmed ? 0.3 : 1}>
                  {/* Radial Spine from Nucleus */}
                  <path
                    d={`M${cx},${cy} Q${(cx + x) / 2 - Math.sin(angle) * 20},${(cy + y) / 2 + Math.cos(angle) * 20} ${x},${y}`}
                    fill="none"
                    stroke={color}
                    strokeOpacity={isSelected || isFocused ? '0.92' : '0.42'}
                    strokeWidth={isSelected || isFocused ? '2.4' : '1.4'}
                  />

                  {/* Sub-direction orbital satellites (top & bottom orbs fan laterally -> zero SVG clipping!) */}
                  {children.slice(0, 8).map((child, j) => {
                    const totalSat = Math.min(8, children.length);
                    const spread = totalSat > 1 ? j / (totalSat - 1) - 0.5 : 0;
                    let satAngle: number;
                    if (isBottomOrb || isTopOrb) {
                      const half = Math.ceil(totalSat / 2);
                      const isLeft = j < half;
                      const idx = isLeft ? j : j - half;
                      const sideTotal = isLeft ? half : totalSat - half;
                      const sideSpread =
                        sideTotal > 1 ? idx / (sideTotal - 1) - 0.5 : 0;
                      satAngle =
                        (isLeft ? Math.PI : 0) +
                        sideSpread * 0.66 +
                        (isTopOrb ? (isLeft ? 0.14 : -0.14) : 0);
                    } else {
                      const baseAngle = isLowerFlank
                        ? angle + (Math.cos(angle) > 0 ? -0.32 : 0.32)
                        : angle;
                      satAngle = baseAngle + spread * 1.38;
                    }
                    const dist = radius + 25 + (j % 2) * 11;
                    const sx = Math.max(14, Math.min(cw - 14, x + Math.cos(satAngle) * dist));
                    const sy = Math.max(16, Math.min(ch - 18, y + Math.sin(satAngle) * dist));
                    const satCount = dirMatches.get(child.id)?.length || 0;
                    const satSelected = selectedDir === child.id;
                    const satR = satSelected
                      ? 7.2
                      : satCount > 0
                        ? 4.4 + Math.min(3.0, Math.log10(satCount + 1) * 1.45)
                        : 2.8;
                    const labelOnLeft = sx < x - 4;
                    const showCallout = isFocused || satSelected;

                    return (
                      <g
                        key={child.id}
                        className="viz-sat-node"
                        role="button"
                        tabIndex={0}
                        aria-label={term(child.name)}
                        onClick={() => {
                          onSelectBridge(null);
                          onSelectDir(satSelected ? '' : child.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onSelectBridge(null);
                            onSelectDir(satSelected ? '' : child.id);
                          }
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
                          strokeOpacity={satSelected || isFocused ? '0.8' : '0.3'}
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
                        {showCallout && (
                          <text
                            x={labelOnLeft ? sx - satR - 5 : sx + satR + 5}
                            y={sy + 3}
                            textAnchor={labelOnLeft ? 'end' : 'start'}
                            fontSize="8.8"
                            fontWeight="600"
                            fill="#e2edf7"
                            stroke="#070e1b"
                            strokeWidth="3.2"
                            paintOrder="stroke"
                            pointerEvents="none"
                          >
                            {short(term(child.name), 16)} ({satCount})
                          </text>
                        )}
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
                    onClick={() => {
                      onSelectBridge(null);
                      onSelectDir(selectedDir === dir.id ? '' : dir.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        onSelectBridge(null);
                        onSelectDir(selectedDir === dir.id ? '' : dir.id);
                      }
                    }}
                    onPointerEnter={(e) => {
                      onHoverDir(dir.id);
                      onTip({
                        title: term(dir.name),
                        badge:
                          ringMetric === 'quality'
                            ? `${Math.round(topShare * 100)}% CCF-A / Q1`
                            : `${Math.round(recentShare * 100)}% 2024+`,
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
                    {(isSelected || isFocused) && (
                      <circle
                        className="viz-pulse-ring"
                        cx={x}
                        cy={y}
                        r={radius + 11}
                        fill="none"
                        stroke={ringColor}
                        strokeWidth="1.8"
                        filter="url(#kg-glow)"
                      />
                    )}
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
                    {ringShare > 0.02 && (
                      <path
                        d={describeArc(x, y, radius + 3.2, 0, Math.min(358, ringShare * 360))}
                        fill="none"
                        stroke={ringColor}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeOpacity="0.94"
                        filter={isSelected || isFocused ? 'url(#kg-glow)' : undefined}
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={radius}
                      fill={`url(#orb-${dir.id})`}
                      stroke={isSelected ? '#ffffff' : color}
                      strokeWidth={isSelected ? '2' : '1.4'}
                      strokeOpacity={isSelected ? '0.96' : '0.78'}
                    />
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
                      fill={ringColor}
                      fontSize="8.2"
                      fontWeight="650"
                      opacity="0.95"
                    >
                      {ringMetric === 'momentum'
                        ? `${Math.round(recentShare * 100)}% '24+`
                        : recentCount > 0
                          ? `+${recentCount} '24+`
                          : `${Math.round(topShare * 100)}% Q1`}
                    </text>

                    <text
                      x={x}
                      y={y + radius + 16}
                      textAnchor="middle"
                      fill="#e2edf7"
                      fontSize="11.4"
                      fontWeight="630"
                      stroke="#070e1b"
                      strokeWidth="4.4"
                      paintOrder="stroke"
                    >
                      {lines.slice(0, 2).map((line, k) => (
                        <tspan key={k} x={x} dy={k ? 13.5 : 0}>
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
              onClick={() => {
                onSelectBridge(null);
                onSelectDir('');
              }}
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
        )}

        {/* LENS 2: Academic Evolution Storyline + Guided Reading Path */}
        {lens === 'lineage' && (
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
              {Object.entries(STORYLINE_EDGE_COLORS).map(([type, color]) => (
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
              <marker
                id="lg-arr-reading"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 1 2 L 8 5 L 1 8 z" fill="#f59e0b" />
              </marker>
            </defs>

            <rect width={cw} height={ch} fill="url(#lg-grid)" />

            {/* 4 Paradigm Era Strata Columns */}
            {storylineGraph.strata.map((st, idx) => {
              const colX = 22 + idx * 180;
              return (
                <g key={st.key}>
                  <rect
                    x={colX}
                    y={12}
                    width={172}
                    height={ch - 24}
                    rx={12}
                    fill={st.color}
                    fillOpacity={0.045}
                    stroke={st.color}
                    strokeOpacity={0.18}
                  />
                  <rect
                    x={colX + 10}
                    y={20}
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
                    y={34.5}
                    textAnchor="middle"
                    fontSize="9.8"
                    fontWeight="680"
                    fill={st.color}
                  >
                    {short(t(st.label), 24)}
                  </text>
                </g>
              );
            })}

            {/* Interactive Knowledge Edges (with wide transparent hit-area & evidence tooltips) */}
            {visibleStoryEdges.map((e) => {
              const isEdgeHover = hoveredEdgeId === e.id;
              const inLockedChain = activeFocusStoryId
                ? multiHop.edgeIds.has(e.id)
                : false;
              const inReadingPair =
                readingMode &&
                readingStepByPaper.has(e.fromId) &&
                readingStepByPaper.has(e.toId);
              const highlighted =
                isEdgeHover ||
                inLockedChain ||
                inReadingPair ||
                (!activeFocusStoryId && !readingMode);
              const isDerived = e.kind === 'co-cited' || e.kind === 'competes';
              const delta = isZh ? e.deltaTagZh || e.deltaTag : e.deltaTag;
              const showDeltaPill =
                Boolean(delta) &&
                (isEdgeHover ||
                  (Boolean(lockedNodeId) && inLockedChain && (e.isTechnical || isDerived)));

              return (
                <g
                  key={e.id}
                  style={{ cursor: 'pointer' }}
                  onPointerEnter={(ev) => {
                    setHoveredEdgeId(e.id);
                    renderEdgeTooltip(e, ev.clientX, ev.clientY);
                  }}
                  onPointerLeave={() => {
                    setHoveredEdgeId('');
                    onTip(null);
                  }}
                >
                  <path d={e.d} fill="none" stroke="transparent" strokeWidth={12} />
                  <path
                    d={e.d}
                    fill="none"
                    stroke={e.color}
                    strokeWidth={
                      isEdgeHover
                        ? 3
                        : e.isTechnical
                          ? 2.15
                          : isDerived
                            ? 1.5
                            : 1.15
                    }
                    strokeDasharray={
                      isDerived
                        ? '3 4'
                        : e.type === 'CHALLENGES'
                          ? '6 3'
                          : undefined
                    }
                    strokeOpacity={
                      isEdgeHover
                        ? 1
                        : !activeFocusStoryId && !readingMode
                          ? e.isTechnical
                            ? 0.8
                            : isDerived
                              ? 0.45
                              : 0.25
                          : highlighted
                            ? 0.94
                            : 0.06
                    }
                    className={
                      e.isTechnical && highlighted && !isDerived
                        ? 'viz-arc-flow'
                        : undefined
                    }
                    markerEnd={e.directed ? `url(#lg-arr-${e.type})` : undefined}
                  />
                  {showDeltaPill && delta && (
                    <g pointerEvents="none">
                      <rect
                        x={e.mx - Math.min(54, delta.length * 4.2 + 8)}
                        y={e.my - 8}
                        width={Math.min(108, delta.length * 8.4 + 16)}
                        height={16}
                        rx={8}
                        fill="#081326"
                        fillOpacity="0.94"
                        stroke={e.color}
                        strokeOpacity="0.78"
                        strokeWidth="1"
                      />
                      <text
                        x={e.mx}
                        y={e.my + 3}
                        textAnchor="middle"
                        fontSize="7.8"
                        fontWeight="650"
                        fill="#f8fafc"
                      >
                        {short(delta, 14)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Guided Reading Path Narrative Spine Overlay */}
            {readingMode && readingSpinePoints.length > 1 && (
              <g pointerEvents="none">
                {readingSpinePoints.slice(0, -1).map((curr, idx) => {
                  const next = readingSpinePoints[idx + 1];
                  const mx = (curr.node.x + next.node.x) / 2;
                  const my = (curr.node.y + next.node.y) / 2 - 22;
                  const delta = isZh
                    ? next.stop.deltaFromPrevZh || next.stop.deltaFromPrev
                    : next.stop.deltaFromPrev;
                  return (
                    <g key={`rp-${curr.stop.step}`}>
                      <path
                        d={`M ${curr.node.x} ${curr.node.y} Q ${mx} ${my} ${next.node.x} ${next.node.y}`}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="2.6"
                        strokeOpacity="0.88"
                        className="viz-arc-flow"
                        markerEnd="url(#lg-arr-reading)"
                      />
                      {delta && (
                        <g>
                          <rect
                            x={mx - 44}
                            y={my - 7}
                            width={88}
                            height={15}
                            rx={7.5}
                            fill="#1b1408"
                            stroke="#f59e0b"
                            strokeOpacity="0.72"
                          />
                          <text
                            x={mx}
                            y={my + 3}
                            textAnchor="middle"
                            fontSize="7.6"
                            fontWeight="660"
                            fill="#fde68a"
                          >
                            {short(delta, 13)}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Seminal Paper Nodes (Role Shapes + Rising Star + Cross-Domain Hub Badges) */}
            {storylineGraph.nodes.map((node) => {
              const pid = node.paper.id;
              const isHover = hoveredNodeId === pid;
              const isLocked = lockedNodeId === pid || selectedPaperId === pid;
              const isAncestor = multiHop.ancestors.has(pid);
              const isDescendant = multiHop.descendants.has(pid);
              const readingStop = readingStepByPaper.get(pid);
              const inReading = readingMode && Boolean(readingStop);
              const isHighlighted =
                isHover ||
                isLocked ||
                isAncestor ||
                isDescendant ||
                inReading ||
                (!activeFocusStoryId && !readingMode);
              const dimmed = !isHighlighted;
              const cites = node.paper.citationCount || 0;
              const strokeColor = isLocked
                ? '#ffffff'
                : inReading
                  ? '#fbbf24'
                  : isAncestor
                    ? '#38bdf8'
                    : isDescendant
                      ? '#34d399'
                      : isHover
                        ? '#ffffff'
                        : node.color;

              return (
                <g
                  key={pid}
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  opacity={dimmed ? 0.2 : 1}
                  onClick={() => {
                    const next = lockedNodeId === pid ? '' : pid;
                    setLockedNodeId(next);
                    onSelectPaper(next);
                  }}
                  onDoubleClick={() => onOpenPaper(pid)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const next = lockedNodeId === pid ? '' : pid;
                      setLockedNodeId(next);
                      onSelectPaper(next);
                    }
                  }}
                  onPointerEnter={(e) => {
                    setHoveredNodeId(pid);
                    onTip({
                      title: node.paper.title,
                      badge: `${roleLabel(node.role, isZh)}${node.isRisingStar ? (isZh ? ' · 新星' : ' · Rising') : ''}`,
                      meta: [
                        node.paper.publicationYear,
                        node.paper.venueAcronym,
                        `${formatNumber(cites)} ${t('Citations')}`,
                        `${node.velocity}/yr`,
                        node.crossDomainCount > 0
                          ? isZh
                            ? `跨 ${node.crossDomainCount + 1} 领域`
                            : `${node.crossDomainCount + 1} domains`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · '),
                      desc:
                        readingStop
                          ? isZh
                            ? readingStop.whyReadZh
                            : readingStop.whyRead
                          : node.paper.abstract
                            ? short(node.paper.abstract, 145)
                            : t('Click to lock multi-hop chain · Double-click for paper drawer'),
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  onPointerLeave={() => {
                    setHoveredNodeId('');
                    onTip(null);
                  }}
                >
                  {(isHover || isLocked || inReading) && (
                    <circle
                      className="viz-pulse-ring"
                      cx={node.x}
                      cy={node.y}
                      r={node.r + 6}
                      fill={strokeColor}
                      fillOpacity={0.18}
                      filter="url(#lg-glow)"
                    />
                  )}
                  {renderRoleGlyph(
                    node.role,
                    node.x,
                    node.y,
                    node.r,
                    isLocked ? '#132a4a' : '#091529',
                    strokeColor,
                    isLocked || isHover || inReading ? 2.2 : 1.5,
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={Math.max(2.8, node.r * 0.4)}
                    fill={inReading ? '#fbbf24' : node.color}
                    fillOpacity="0.9"
                  />

                  {/* Reading Path Step Number Badge */}
                  {inReading && readingStop && (
                    <g pointerEvents="none">
                      <circle
                        cx={node.x - node.r - 2}
                        cy={node.y - node.r + 1}
                        r={8}
                        fill="#f59e0b"
                        stroke="#091529"
                        strokeWidth="1.5"
                      />
                      <text
                        x={node.x - node.r - 2}
                        y={node.y - node.r + 4}
                        textAnchor="middle"
                        fontSize="8.8"
                        fontWeight="800"
                        fill="#091529"
                      >
                        {readingStop.step}
                      </text>
                    </g>
                  )}

                  {/* Cross-Domain Hub Badge (when not covered by reading step badge) */}
                  {!inReading && node.crossDomainCount > 0 && (
                    <g pointerEvents="none">
                      <rect
                        x={node.x - node.r - 12}
                        y={node.y - node.r - 4}
                        width={20}
                        height={12}
                        rx={6}
                        fill="#0c2640"
                        stroke="#38bdf8"
                        strokeWidth="0.9"
                      />
                      <text
                        x={node.x - node.r - 2}
                        y={node.y - node.r + 4.8}
                        textAnchor="middle"
                        fontSize="7.2"
                        fontWeight="700"
                        fill="#7dd3fc"
                      >
                        ×{node.crossDomainCount + 1}
                      </text>
                    </g>
                  )}

                  {/* Rising Star Sparkle Indicator */}
                  {node.isRisingStar && (
                    <circle
                      cx={node.x + node.r + 1}
                      cy={node.y - node.r + 2}
                      r={3.2}
                      fill="#fbbf24"
                      stroke="#091529"
                      strokeWidth="1.1"
                    />
                  )}

                  <text
                    x={node.x}
                    y={node.y + node.r + 11.5}
                    textAnchor="middle"
                    fontSize="9.4"
                    fontWeight="640"
                    fill={isLocked ? '#ffffff' : '#e2edf7'}
                    stroke="#070e1b"
                    strokeWidth="3.4"
                    paintOrder="stroke"
                  >
                    {short(node.paper.shortTitle || node.paper.title, 17)}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + node.r + 21.5}
                    textAnchor="middle"
                    fontSize="7.9"
                    fill="#94a3b8"
                    stroke="#070e1b"
                    strokeWidth="2.6"
                    paintOrder="stroke"
                  >
                    {node.paper.publicationYear} · {node.paper.venueAcronym}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* LENS 3: Multi-Entity Heterogeneous Knowledge Graph */}
        {lens === 'hetero' && (
          <svg
            viewBox={`0 0 ${cw} ${ch}`}
            className="constellation-svg"
            data-testid="hetero-graph-svg"
            aria-label={t('Multi-Entity Knowledge Graph: Directions · Methods · Papers · Benchmarks')}
          >
            <defs>
              <pattern id="hg-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1.2" cy="1.2" r="0.85" fill="#1e3a5f" opacity="0.55" />
              </pattern>
            </defs>
            <rect width={cw} height={ch} fill="url(#hg-grid)" />

            {/* 4 Semantic Entity Layer Headers */}
            {heteroGraph.columns.map((col, idx) => (
              <g key={col.key}>
                <rect
                  x={col.x - 74}
                  y={14}
                  width={148}
                  height={24}
                  rx={7}
                  fill="rgba(15, 29, 52, 0.9)"
                  stroke="rgba(56, 189, 248, 0.28)"
                />
                <text
                  x={col.x}
                  y={29.5}
                  textAnchor="middle"
                  fontSize="9.8"
                  fontWeight="700"
                  fill={idx === 0 ? '#38bdf8' : idx === 1 ? '#a78bfa' : idx === 2 ? '#2dd4bf' : '#fbbf24'}
                >
                  {t(col.label)}
                </text>
              </g>
            ))}

            {/* Cross-Layer Semantic Flow Ribbons */}
            {heteroGraph.edges.map((e) => {
              const active =
                !activeHeteroFocusId || heteroTrace.activeEdges.has(e.id);
              const width =
                e.kind === 'dir-method'
                  ? Math.min(4.2, 1.1 + Math.log2(e.weight + 1) * 0.45)
                  : e.kind === 'method-paper'
                    ? 1.8
                    : 1.5;
              return (
                <path
                  key={e.id}
                  d={e.d}
                  fill="none"
                  stroke={e.color}
                  strokeWidth={active && activeHeteroFocusId ? width + 0.7 : width}
                  strokeOpacity={
                    !activeHeteroFocusId ? 0.34 : active ? 0.88 : 0.05
                  }
                  className={
                    active && activeHeteroFocusId ? 'viz-arc-flow' : undefined
                  }
                />
              );
            })}

            {/* Multi-Entity Pill Nodes across 4 Columns */}
            {heteroGraph.nodes.map((node) => {
              const isLocked = lockedHeteroId === node.id;
              const isHover = hoveredHeteroId === node.id;
              const active =
                !activeHeteroFocusId || heteroTrace.activeNodes.has(node.id);
              const displayLabel =
                node.kind === 'method'
                  ? isZh && node.labelZh
                    ? node.labelZh
                    : node.label
                  : node.kind === 'direction' || node.kind === 'institution'
                    ? term(node.label)
                    : node.label;
              const pillW = 138;
              const pillH = node.kind === 'paper' ? 32 : 36;

              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  opacity={active ? 1 : 0.22}
                  onClick={() =>
                    setLockedHeteroId(lockedHeteroId === node.id ? '' : node.id)
                  }
                  onDoubleClick={() => {
                    if (node.kind === 'paper') onOpenPaper(node.rawId);
                    else if (node.kind === 'direction') onSelectDir(node.rawId);
                    else if (node.kind === 'method') onSelectMethodFamily(node.label);
                    else if (node.kind === 'institution') onSelectInstitution(node.rawId);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setLockedHeteroId(lockedHeteroId === node.id ? '' : node.id);
                    }
                  }}
                  onPointerEnter={(e) => {
                    setHoveredHeteroId(node.id);
                    onTip({
                      title: displayLabel,
                      badge: t(
                        node.kind === 'direction'
                          ? 'Direction'
                          : node.kind === 'method'
                            ? 'Method family'
                            : node.kind === 'paper'
                              ? roleLabel(node.role || 'method', isZh)
                              : node.kind === 'dataset'
                                ? 'Dataset'
                                : 'Institution',
                      ),
                      meta:
                        node.kind === 'paper'
                          ? `${node.sublabel} · ${formatNumber(node.count)} ${t('Citations')}`
                          : `${formatNumber(node.count)} ${t('Papers')}`,
                      desc:
                        node.dataset?.description ||
                        node.paper?.title ||
                        t('Click to lock cross-entity flow · Double-click to filter'),
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  onPointerLeave={() => {
                    setHoveredHeteroId('');
                    onTip(null);
                  }}
                >
                  <rect
                    x={node.x - pillW / 2}
                    y={node.y - pillH / 2}
                    width={pillW}
                    height={pillH}
                    rx={8}
                    fill={isLocked ? '#142c4c' : isHover ? '#10243f' : '#0b1629'}
                    stroke={isLocked || isHover ? '#ffffff' : node.color}
                    strokeWidth={isLocked ? 1.8 : 1.1}
                    strokeOpacity={isLocked || isHover ? 0.96 : 0.55}
                  />
                  <rect
                    x={node.x - pillW / 2}
                    y={node.y - pillH / 2}
                    width={3.5}
                    height={pillH}
                    rx={2}
                    fill={node.color}
                  />
                  {node.kind === 'paper' && (
                    <g>
                      {renderRoleGlyph(
                        node.role || 'method',
                        node.x - pillW / 2 + 13,
                        node.y,
                        4.2,
                        node.color,
                        '#0b1629',
                        0.8,
                      )}
                    </g>
                  )}
                  <text
                    x={node.x - pillW / 2 + (node.kind === 'paper' ? 22 : 10)}
                    y={node.y - 2}
                    fontSize="9.4"
                    fontWeight="630"
                    fill="#f1f5f9"
                  >
                    {short(displayLabel, node.kind === 'paper' ? 15 : 16)}
                  </text>
                  <text
                    x={node.x - pillW / 2 + (node.kind === 'paper' ? 22 : 10)}
                    y={node.y + 10.5}
                    fontSize="8"
                    fill="#94a3b8"
                  >
                    {node.kind === 'paper'
                      ? short(node.sublabel, 18)
                      : `${formatNumber(node.count)} ${t('Papers')}`}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* LENS 4: Research Gap & Frontier Opportunity Discovery Matrix */}
        {lens === 'gaps' && (
          <div className="kg-gap-stage" data-testid="gap-finder-view">
            {gapMatrix.opportunities.length > 0 && (
              <div className="kg-gap-cards">
                {gapMatrix.opportunities.slice(0, 3).map((opp) => {
                  const key = `${opp.cell.rowId}|${opp.cell.colId}`;
                  const isActive =
                    activeGapCell?.rowId === opp.cell.rowId &&
                    activeGapCell?.colId === opp.cell.colId;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={'kg-gap-card ' + (isActive ? 'active' : '')}
                      onClick={() => setSelectedGapKey(key)}
                    >
                      <div className="kg-gap-card-head">
                        <span className="kg-gap-pill">
                          <Target size={11} /> {t('Frontier gap')}
                        </span>
                        <b>{opp.cell.count} {t('Papers')}</b>
                      </div>
                      <strong>
                        {short(term(opp.cell.rowLabel), 22)} ×{' '}
                        {isZh ? opp.cell.colLabelZh : opp.cell.colLabel}
                      </strong>
                      <p>{isZh ? opp.rationaleZh : opp.rationaleEn}</p>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="kg-matrix-scroll">
              <table className="kg-gap-table" aria-label={t('Direction by method family matrix')}>
                <thead>
                  <tr>
                    <th className="kg-matrix-corner">{t('Direction × Method')}</th>
                    {gapMatrix.cols.map((col) => (
                      <th key={col.id} title={`${isZh ? col.labelZh : col.label} · ${Math.round(col.recentShare * 100)}% 2024+`}>
                        <span className="kg-col-dot" style={{ background: col.color }} />
                        <span className="kg-col-name">
                          {short(isZh ? col.labelZh : col.label, 12)}
                        </span>
                        <em className="kg-growth-tag">
                          {Math.round(col.recentShare * 100)}% &apos;24+
                        </em>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {gapMatrix.rows.map((row) => (
                    <tr key={row.id}>
                      <th className="kg-row-head">
                        <span className="kg-row-bar" style={{ background: row.color }} />
                        <div>
                          <strong>{short(term(row.label), 24)}</strong>
                          <small>
                            {formatNumber(row.total)} · {Math.round(row.recentShare * 100)}% &apos;24+
                          </small>
                        </div>
                      </th>
                      {gapMatrix.cols.map((col) => {
                        const key = `${row.id}|${col.id}`;
                        const cell = gapMatrix.cellMap.get(key)!;
                        const isActive =
                          activeGapCell?.rowId === row.id &&
                          activeGapCell?.colId === col.id;
                        const intensity = Math.min(
                          0.88,
                          0.12 + Math.sqrt(cell.count / Math.max(1, gapMatrix.maxCount)) * 0.72,
                        );
                        return (
                          <td key={key}>
                            <button
                              type="button"
                              className={
                                `kg-cell is-${cell.status} ` + (isActive ? 'is-selected' : '')
                              }
                              style={
                                cell.status === 'hot' || cell.status === 'saturated'
                                  ? {
                                      background: `rgba(56, 189, 248, ${(intensity * 0.42).toFixed(2)})`,
                                    }
                                  : undefined
                              }
                              onClick={() => setSelectedGapKey(key)}
                              title={`${term(row.label)} × ${isZh ? col.labelZh : col.label}: ${cell.count} papers`}
                            >
                              <span>{cell.count}</span>
                              {cell.status === 'gap' && <em className="kg-cell-mark">◎</em>}
                              {cell.status === 'emerging' && <em className="kg-cell-mark">⚡</em>}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* CONTEXTUAL INTERACTIVE DRAWER / RAIL UNDER STAGE */}

      {/* 1. Guided Beginner Reading Path Rail (when Reading Path mode is active in Lineage lens) */}
      {lens === 'lineage' && readingMode && readingTrack.length > 0 && (
        <div className="kg-reading-rail" data-testid="guided-reading-rail">
          <div className="kg-rail-head">
            <span className="kg-rail-title">
              <Route size={13} color="#fbbf24" />
              {t('Beginner reading roadmap')} ·{' '}
              {selectedDirObj ? term(selectedDirObj.name) : isZh ? domainEntry.nameZh : domainEntry.name}
            </span>
            <span className="kg-rail-hint">
              {t('Follow stops 1 → {count} to build a complete mental model', {
                count: readingTrack.length,
              })}
            </span>
          </div>
          <div className="kg-reading-steps">
            {readingTrack.map((stop) => {
              const st = stageLabel(stop.stage, isZh);
              const isCur = lockedNodeId === stop.paper.id;
              return (
                <div
                  key={stop.paper.id}
                  className={'kg-reading-card ' + (isCur ? 'active' : '')}
                  onClick={() => {
                    setLockedNodeId(stop.paper.id);
                    onSelectPaper(stop.paper.id);
                  }}
                >
                  <div className="kg-reading-card-top">
                    <span className="kg-step-num">{stop.step}</span>
                    <span className="kg-stage-pill" style={{ color: st.color, borderColor: st.color }}>
                      {st.text}
                    </span>
                    <span className="kg-step-yr">{stop.paper.publicationYear}</span>
                  </div>
                  <strong>{stop.paper.shortTitle || stop.paper.title}</strong>
                  <p>{isZh ? stop.whyReadZh : stop.whyRead}</p>
                  <div className="kg-reading-card-foot">
                    <span>{stop.paper.venueAcronym}</span>
                    <button
                      type="button"
                      className="kg-inline-open"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPaper(stop.paper.id);
                      }}
                    >
                      {t('Read')} <ArrowUpRight size={11} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Locked Storyline Multi-Hop Inspector Strip */}
      {lens === 'lineage' && lockedStoryNode && (
        <div className="kg-context-strip">
          <div className="kg-context-main">
            <Lock size={13} color="#38bdf8" />
            <strong>{lockedStoryNode.paper.shortTitle || lockedStoryNode.paper.title}</strong>
            <span className="kg-context-tag">{roleLabel(lockedStoryNode.role, isZh)}</span>
            <span className="kg-context-meta">
              {t('{up} upstream · {down} downstream · {vel}/yr', {
                up: multiHop.ancestors.size,
                down: multiHop.descendants.size,
                vel: lockedStoryNode.velocity,
              })}
            </span>
            {lockedStoryNode.paper.crossDomains && lockedStoryNode.paper.crossDomains.length > 0 && (
              <div className="kg-cross-pills">
                {lockedStoryNode.paper.crossDomains.slice(0, 2).map((slug) => {
                  const dom = getDomainEntry(slug);
                  return (
                    <button
                      key={slug}
                      type="button"
                      className="kg-cross-btn"
                      onClick={() => onSwitchDomain(slug)}
                      title={t('Jump to this paper’s connected domain')}
                    >
                      ↗ {isZh ? dom.nameZh : dom.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="kg-context-actions">
            <button
              type="button"
              className="kg-mini-btn primary"
              onClick={() => onOpenPaper(lockedStoryNode.paper.id)}
            >
              <BookOpen size={12} /> {t('Open paper')}
            </button>
            <button
              type="button"
              className="kg-mini-btn"
              onClick={() => {
                setLockedNodeId('');
                onSelectPaper('');
              }}
            >
              <Unlock size={12} /> {t('Unlock')}
            </button>
          </div>
        </div>
      )}

      {/* 3. Locked Heterogeneous Entity Inspector Strip */}
      {lens === 'hetero' && lockedHeteroNode && (
        <div className="kg-context-strip">
          <div className="kg-context-main">
            <Network size={13} color={lockedHeteroNode.color} />
            <strong>
              {lockedHeteroNode.kind === 'method' && isZh && lockedHeteroNode.labelZh
                ? lockedHeteroNode.labelZh
                : lockedHeteroNode.kind === 'direction' || lockedHeteroNode.kind === 'institution'
                  ? term(lockedHeteroNode.label)
                  : lockedHeteroNode.label}
            </strong>
            <span className="kg-context-meta">
              {t('{count} linked entities illuminated across layers', {
                count: Math.max(0, heteroTrace.activeNodes.size - 1),
              })}
            </span>
          </div>
          <div className="kg-context-actions">
            {lockedHeteroNode.kind === 'direction' && (
              <button
                type="button"
                className="kg-mini-btn primary"
                onClick={() => onSelectDir(lockedHeteroNode.rawId)}
              >
                {t('Filter timeline')}
              </button>
            )}
            {lockedHeteroNode.kind === 'method' && (
              <button
                type="button"
                className="kg-mini-btn primary"
                onClick={() =>
                  onSelectMethodFamily(
                    methodFamilyFilter === lockedHeteroNode.label ? '' : lockedHeteroNode.label,
                  )
                }
              >
                {methodFamilyFilter === lockedHeteroNode.label
                  ? t('Clear method filter')
                  : t('Filter timeline')}
              </button>
            )}
            {lockedHeteroNode.kind === 'institution' && (
              <button
                type="button"
                className="kg-mini-btn primary"
                onClick={() => onSelectInstitution(lockedHeteroNode.rawId)}
              >
                {t('Filter timeline')}
              </button>
            )}
            {lockedHeteroNode.kind === 'paper' && (
              <button
                type="button"
                className="kg-mini-btn primary"
                onClick={() => onOpenPaper(lockedHeteroNode.rawId)}
              >
                <BookOpen size={12} /> {t('Open paper')}
              </button>
            )}
            <button
              type="button"
              className="kg-mini-btn"
              onClick={() => setLockedHeteroId('')}
            >
              {t('Clear')}
            </button>
          </div>
        </div>
      )}

      {/* 4. Selected Gap Cell Inspector + Seed Reading Suggestions */}
      {lens === 'gaps' && activeGapOpp && (
        <div className="kg-gap-inspector">
          <div className="kg-gap-inspector-head">
            <div>
              <strong>
                {term(activeGapOpp.cell.rowLabel)} ×{' '}
                {isZh ? activeGapOpp.cell.colLabelZh : activeGapOpp.cell.colLabel}
              </strong>
              <p>{isZh ? activeGapOpp.rationaleZh : activeGapOpp.rationaleEn}</p>
            </div>
            <button
              type="button"
              className="kg-mini-btn primary"
              onClick={() => {
                onSelectDir(activeGapOpp.cell.rowId);
                onSelectMethodFamily(activeGapOpp.cell.colLabel);
              }}
            >
              {t('Apply to timeline')} <ArrowUpRight size={12} />
            </button>
          </div>

          <div className="kg-gap-seeds-grid">
            {activeGapOpp.cell.papers.length > 0 && (
              <div className="kg-seed-col">
                <small>{t('Existing intersection papers')} ({activeGapOpp.cell.papers.length})</small>
                {activeGapOpp.cell.papers.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="kg-seed-btn"
                    onClick={() => onOpenPaper(p.id)}
                  >
                    <span>{p.shortTitle || short(p.title, 30)}</span>
                    <em>{p.publicationYear} · {p.venueAcronym}</em>
                  </button>
                ))}
              </div>
            )}
            <div className="kg-seed-col">
              <small>{t('Direction seed papers')}</small>
              {activeGapOpp.directionSeeds.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="kg-seed-btn"
                  onClick={() => onOpenPaper(p.id)}
                >
                  <span>{p.shortTitle || short(p.title, 30)}</span>
                  <em>{p.publicationYear} · {p.venueAcronym}</em>
                </button>
              ))}
            </div>
            <div className="kg-seed-col">
              <small>{t('Method paradigm seed papers')}</small>
              {activeGapOpp.methodSeeds.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="kg-seed-btn"
                  onClick={() => onOpenPaper(p.id)}
                >
                  <span>{p.shortTitle || short(p.title, 30)}</span>
                  <em>{p.publicationYear} · {p.venueAcronym}</em>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FOOTER TELEMETRY (Context-Aware per Lens!) */}
      <div className="kg-foot">
        <span className="kg-foot-item">
          <Layers size={12} color="#38bdf8" />
          {lens === 'constellation'
            ? t('Hover orbs for sub-directions · Click any orb, satellite, or bridge to reshape the timeline')
            : lens === 'lineage'
              ? t('Shapes: ⬡ Foundation · ● Method · ◆ Dataset · ▣ Survey · Hover edges for evidence, click node to lock chain')
              : lens === 'hetero'
                ? t('4-layer semantic flow linking taxonomy, normalized method families, landmark papers & anchors')
                : t('Click any cell to inspect intersection papers or cross-paradigm seed reading for research ideation')}
        </span>
        <span className="kg-foot-pill">
          <Sparkles size={11} />
          {lens === 'constellation'
            ? t('{count} interdisciplinary bridges', { count: formatNumber(activeBridges.length) })
            : lens === 'lineage'
              ? t('{nodes} works · {tech} semantic + {edges} total links', {
                  nodes: formatNumber(storylineGraph.nodes.length),
                  tech: formatNumber(storylineGraph.stats.technicalEdges),
                  edges: formatNumber(visibleStoryEdges.length),
                })
              : lens === 'hetero'
                ? t('{nodes} entities · {edges} cross-layer links', {
                    nodes: formatNumber(heteroGraph.nodes.length),
                    edges: formatNumber(heteroGraph.edges.length),
                  })
                : t('{count} frontier gaps detected', {
                    count: formatNumber(gapMatrix.opportunities.length),
                  })}
        </span>
      </div>
    </div>
  );
}
