import type { AtlasDomainSlug, DomainEraBand } from '@/lib/domains';
import type { EnrichedPaper, PaperRole } from '@/lib/open-atlas';
import type { Dataset, Direction, Relation } from '@/lib/types';
import { colorAt, paperDirections, type Hierarchy } from './model';
import {
  classifyMethodFamily,
  classifyPaperRole,
  DOMAIN_READING_TRACKS,
  getDomainMethodFamilies,
  type ReadingStage,
} from './semantics';

export type StorylineEdgeKind =
  | 'technical'
  | 'citation'
  | 'co-cited'
  | 'competes';

export type FlowDirection = 'evolution' | 'citation';

export interface StorylineNode {
  paper: EnrichedPaper;
  role: PaperRole;
  col: number;
  x: number;
  y: number;
  r: number;
  color: string;
  stratum: string;
  inCites: number;
  outCites: number;
  techCount: number;
  velocity: number;
  isRisingStar: boolean;
  crossDomainCount: number;
}

export interface StorylineEdge {
  id: string;
  /** Semantic source from data (usually newer/citing paper) */
  rawSourceId: string;
  /** Semantic target from data (usually older/cited paper) */
  rawTargetId: string;
  /** Chronological predecessor (older / upstream foundation) */
  fromId: string;
  /** Chronological successor (newer / downstream evolution) */
  toId: string;
  type: string;
  kind: StorylineEdgeKind;
  isTechnical: boolean;
  color: string;
  evidence?: string | null;
  deltaTag?: string | null;
  deltaTagZh?: string | null;
  weight: number;
  /** SVG cubic/quadratic path oriented according to active FlowDirection */
  d: string;
  /** Midpoint for optional inline delta pill */
  mx: number;
  my: number;
  directed: boolean;
}

export interface StorylineGraph {
  nodes: StorylineNode[];
  edges: StorylineEdge[];
  strata: Array<{ key: string; label: string; color: string; x: number }>;
  stats: {
    technicalEdges: number;
    citationEdges: number;
    derivedEdges: number;
    isolatedCount: number;
  };
}

export interface ReadingStop {
  step: number;
  paper: EnrichedPaper;
  role: PaperRole;
  stage: ReadingStage;
  whyRead: string;
  whyReadZh: string;
  deltaFromPrev?: string;
  deltaFromPrevZh?: string;
  inStoryline: boolean;
}

export type HeteroEntityKind =
  | 'direction'
  | 'method'
  | 'paper'
  | 'dataset'
  | 'institution';

export interface HeteroNode {
  id: string;
  rawId: string;
  kind: HeteroEntityKind;
  label: string;
  labelZh?: string;
  sublabel: string;
  count: number;
  color: string;
  col: number;
  x: number;
  y: number;
  r: number;
  role?: PaperRole;
  paper?: EnrichedPaper;
  dataset?: Dataset;
}

export interface HeteroEdge {
  id: string;
  source: string;
  target: string;
  kind: 'dir-method' | 'method-paper' | 'paper-dataset' | 'paper-inst';
  weight: number;
  color: string;
  d: string;
}

export interface HeteroGraph {
  nodes: HeteroNode[];
  edges: HeteroEdge[];
  rightMode: 'datasets' | 'institutions';
  columns: Array<{ key: string; label: string; x: number }>;
}

export type GapCellStatus = 'gap' | 'emerging' | 'hot' | 'saturated' | 'quiet';

export interface GapCell {
  rowId: string;
  rowLabel: string;
  colId: string;
  colLabel: string;
  colLabelZh: string;
  colColor: string;
  count: number;
  recentCount: number;
  recentShare: number;
  avgCitations: number;
  avgVelocity: number;
  directionGrowth: number;
  methodGrowth: number;
  opportunityScore: number;
  status: GapCellStatus;
  papers: EnrichedPaper[];
}

export interface GapOpportunity {
  cell: GapCell;
  rationaleEn: string;
  rationaleZh: string;
  directionSeeds: EnrichedPaper[];
  methodSeeds: EnrichedPaper[];
}

export interface GapMatrix {
  rows: Array<{ id: string; label: string; color: string; total: number; recentShare: number }>;
  cols: Array<{ id: string; label: string; labelZh: string; color: string; total: number; recentShare: number }>;
  cells: GapCell[];
  cellMap: Map<string, GapCell>;
  maxCount: number;
  opportunities: GapOpportunity[];
}

export const STORYLINE_EDGE_COLORS: Record<string, string> = {
  EXTENDS: '#38bdf8',
  IMPROVES: '#34d399',
  CHALLENGES: '#f43f5e',
  ADAPTS_FROM: '#fb923c',
  INSPIRED_BY: '#a78bfa',
  OUTPERFORMS: '#fbbf24',
  COMPARES_WITH: '#eab308',
  BENCHMARKS: '#22d3ee',
  SAME_FAMILY: '#2dd4bf',
  RELATED_TO: '#f472b6',
  CO_CITED: '#818cf8',
  COMPETES_WITH: '#f59e0b',
  CITES: '#60a5fa',
};

const STRATA_X = [110, 290, 470, 650] as const;

export function resolvePaperRole(p: EnrichedPaper): PaperRole {
  if (p.paperRole) return p.paperRole;
  return classifyPaperRole({
    title: p.title,
    shortTitle: p.shortTitle,
    paperType: p.paperType,
    citationCount: p.citationCount,
  });
}

export function resolveMethodFamily(
  p: EnrichedPaper,
  domainSlug: AtlasDomainSlug,
): { id: string; name: string; nameZh: string; color: string } {
  const families = getDomainMethodFamilies(domainSlug);
  if (p.methodFamily) {
    const exact = families.find((f) => f.name === p.methodFamily);
    if (exact) return exact;
  }
  return classifyMethodFamily(domainSlug, {
    title: p.title,
    shortTitle: p.shortTitle,
    keywords: p.keywords,
  });
}

export function resolveVelocity(p: EnrichedPaper): number {
  if (typeof p.citationVelocity === 'number') return p.citationVelocity;
  const age = p.publicationYear ? Math.max(0.8, 2026.5 - p.publicationYear) : 4;
  return Math.round(((p.citationCount || 0) / age) * 10) / 10;
}

function classifyStratumIdx(p: EnrichedPaper, eras: DomainEraBand[]): number {
  const yr = p.publicationYear || 2020;
  const idx = eras.findIndex(
    (e, i) => yr >= e.start && (yr < e.end || i === eras.length - 1),
  );
  return idx >= 0 ? Math.min(3, idx) : 0;
}

/**
 * Build the upgraded Academic Evolution Storyline Graph:
 * - In-degree & impact-driven selection (surveys never hijack backbone milestones)
 * - Connectivity-preserving edge budget (zero fake isolated 2024 nodes!)
 * - Derived Co-citation & Bibliographic Coupling relations from raw citations
 * - Chronological forward evolution flow (or citation-溯源 flow)
 * - Barycenter crossing minimization & overflow-safe vertical spacing
 */
export function buildStorylineGraph(params: {
  papers: EnrichedPaper[];
  relations: Relation[];
  eras: DomainEraBand[];
  flowDirection?: FlowDirection;
  includeDerived?: boolean;
  maxPerColumn?: number;
  canvasHeight?: number;
  pinnedReadingIds?: Set<string>;
}): StorylineGraph {
  const {
    papers,
    relations,
    eras,
    flowDirection = 'evolution',
    includeDerived = true,
    maxPerColumn = 6,
    canvasHeight = 472,
    pinnedReadingIds,
  } = params;

  const strata = eras.slice(0, 4).map((e, i) => ({
    key: `era-${i}`,
    label: e.label,
    color: e.color,
    x: STRATA_X[i] ?? 110 + i * 180,
  }));

  if (!papers.length) {
    return {
      nodes: [],
      edges: [],
      strata,
      stats: { technicalEdges: 0, citationEdges: 0, derivedEdges: 0, isolatedCount: 0 },
    };
  }

  const scopeIds = new Set(papers.map((p) => p.id));
  const paperById = new Map(papers.map((p) => [p.id, p]));

  // Separate IN-degree (cited by corpus -> influence) from OUT-degree (citing corpus -> survey bias)
  const inCites = new Map<string, number>();
  const outCites = new Map<string, number>();
  const techCount = new Map<string, number>();
  const citedBy = new Map<string, Set<string>>();
  const referencesOf = new Map<string, Set<string>>();

  const scopeRelations: Relation[] = [];
  for (const r of relations) {
    if (
      !scopeIds.has(r.sourcePaperId) ||
      !scopeIds.has(r.targetPaperId) ||
      r.sourcePaperId === r.targetPaperId
    ) {
      continue;
    }
    scopeRelations.push(r);
    outCites.set(r.sourcePaperId, (outCites.get(r.sourcePaperId) || 0) + 1);
    inCites.set(r.targetPaperId, (inCites.get(r.targetPaperId) || 0) + 1);
    if (r.relationType !== 'CITES') {
      techCount.set(r.sourcePaperId, (techCount.get(r.sourcePaperId) || 0) + 1);
      techCount.set(r.targetPaperId, (techCount.get(r.targetPaperId) || 0) + 1);
    }
    if (!citedBy.has(r.targetPaperId)) citedBy.set(r.targetPaperId, new Set());
    citedBy.get(r.targetPaperId)!.add(r.sourcePaperId);
    if (!referencesOf.has(r.sourcePaperId)) referencesOf.set(r.sourcePaperId, new Set());
    referencesOf.get(r.sourcePaperId)!.add(r.targetPaperId);
  }

  // Score papers so genuine foundational/milestone works win over long-reference surveys
  const scoreOf = (p: EnrichedPaper): number => {
    const role = resolvePaperRole(p);
    const inD = inCites.get(p.id) || 0;
    const outD = outCites.get(p.id) || 0;
    const tech = techCount.get(p.id) || 0;
    const cites = p.citationCount || 0;
    const vel = resolveVelocity(p);
    const pinnedBonus = pinnedReadingIds?.has(p.id) ? 900 : 0;
    const surveyPenalty = role === 'survey' ? -680 : 0;
    return (
      pinnedBonus +
      surveyPenalty +
      Math.log10(inD + 1) * 340 +
      Math.log10(cites + 1) * 280 +
      Math.log10(vel + 1) * 140 +
      Math.min(4, tech) * 210 +
      Math.log10(outD + 1) * 38 +
      (p.isCcfA ? 55 : 0) +
      (p.isCasQ1 ? 30 : 0)
    );
  };

  const buckets: EnrichedPaper[][] = strata.map(() => []);
  const sorted = [...papers].sort((a, b) => scoreOf(b) - scoreOf(a));

  // First pass: non-survey backbone candidates (guarantees milestone methods/datasets surface)
  for (const p of sorted) {
    if (resolvePaperRole(p) === 'survey' && !pinnedReadingIds?.has(p.id)) continue;
    const col = classifyStratumIdx(p, eras);
    if (buckets[col].length < maxPerColumn) buckets[col].push(p);
  }
  // Second pass: if any column still has spare slots, allow surveys to backfill
  for (const p of sorted) {
    const col = classifyStratumIdx(p, eras);
    if (buckets[col].length >= maxPerColumn) continue;
    if (!buckets[col].some((x) => x.id === p.id)) buckets[col].push(p);
  }

  const colOf = new Map<string, number>();
  buckets.forEach((list, ci) => {
    list.sort((a, b) => (a.publicationYear || 2020) - (b.publicationYear || 2020));
    list.forEach((p) => colOf.set(p.id, ci));
  });

  const selectedIds = new Set(buckets.flat().map((p) => p.id));
  const subRelations = scopeRelations.filter(
    (r) => selectedIds.has(r.sourcePaperId) && selectedIds.has(r.targetPaperId),
  );

  // Deduplicate between same pair (keep highest-priority semantic relation)
  const pairBest = new Map<string, Relation>();
  const relPriority = (t: string) =>
    t === 'CHALLENGES'
      ? 10
      : t === 'ADAPTS_FROM'
        ? 9
        : t === 'EXTENDS'
          ? 8
          : t === 'IMPROVES'
            ? 7
            : t === 'OUTPERFORMS'
              ? 6
              : t === 'INSPIRED_BY'
                ? 5
                : t === 'BENCHMARKS'
                  ? 4
                  : t === 'SAME_FAMILY'
                    ? 3
                    : t === 'COMPARES_WITH'
                      ? 2
                      : t === 'RELATED_TO'
                        ? 1
                        : 0;

  for (const r of subRelations) {
    const pairKey = [r.sourcePaperId, r.targetPaperId].sort().join('|');
    const prev = pairBest.get(pairKey);
    if (!prev || relPriority(r.relationType) > relPriority(prev.relationType)) {
      pairBest.set(pairKey, r);
    }
  }
  const uniqueSubRels = [...pairBest.values()];

  // Chronologically orient an edge: predecessor (fromId, earlier) -> successor (toId, later)
  const orientPair = (r: Relation): { fromId: string; toId: string } => {
    const s = paperById.get(r.sourcePaperId)!;
    const t = paperById.get(r.targetPaperId)!;
    const cs = colOf.get(r.sourcePaperId) ?? 0;
    const ct = colOf.get(r.targetPaperId) ?? 0;
    // In bibliographic data, source cites/extends target (target is usually older)
    if (ct < cs) return { fromId: r.targetPaperId, toId: r.sourcePaperId };
    if (cs < ct) return { fromId: r.sourcePaperId, toId: r.targetPaperId };
    if ((t.publicationYear || 0) <= (s.publicationYear || 0)) {
      return { fromId: r.targetPaperId, toId: r.sourcePaperId };
    }
    return { fromId: r.sourcePaperId, toId: r.targetPaperId };
  };

  // Connectivity-preserving edge budget:
  // 1) Keep ALL curated technical relations
  // 2) For EVERY selected node, guarantee up to 1 strongest incoming + 1 strongest outgoing citation edge
  // 3) Fill remaining budget up to 46 edges with highest-impact cross-column citations
  const chosenIds = new Set<string>();
  const chosenRels: Relation[] = [];
  const addRel = (r: Relation) => {
    if (chosenIds.has(r.id)) return;
    chosenIds.add(r.id);
    chosenRels.push(r);
  };

  const techRels = uniqueSubRels.filter((r) => r.relationType !== 'CITES');
  const citeRels = uniqueSubRels.filter((r) => r.relationType === 'CITES');
  for (const r of techRels) addRel(r);

  const edgeScore = (r: Relation) => {
    const { fromId, toId } = orientPair(r);
    const cf = colOf.get(fromId) ?? 0;
    const ct = colOf.get(toId) ?? 0;
    const span = ct - cf;
    const spanBonus = span === 1 ? 450 : span === 2 ? 220 : span === 0 ? 90 : 120;
    const pf = paperById.get(fromId);
    const pt = paperById.get(toId);
    return (
      spanBonus +
      Math.log10((pf?.citationCount || 1) + 1) * 60 +
      Math.log10((pt?.citationCount || 1) + 1) * 60 +
      (inCites.get(fromId) || 0) * 1.5
    );
  };

  const rankedCites = [...citeRels].sort((a, b) => edgeScore(b) - edgeScore(a));
  const hasUp = new Set<string>();
  const hasDown = new Set<string>();
  for (const r of chosenRels) {
    const { fromId, toId } = orientPair(r);
    hasDown.add(fromId);
    hasUp.add(toId);
  }

  // Guarantee upstream parent & downstream child for every node when any edge exists
  for (const p of buckets.flat()) {
    if (!hasUp.has(p.id)) {
      const bestUp = rankedCites.find((r) => orientPair(r).toId === p.id);
      if (bestUp) {
        addRel(bestUp);
        hasUp.add(p.id);
        hasDown.add(orientPair(bestUp).fromId);
      }
    }
    if (!hasDown.has(p.id)) {
      const bestDown = rankedCites.find((r) => orientPair(r).fromId === p.id);
      if (bestDown) {
        addRel(bestDown);
        hasDown.add(p.id);
        hasUp.add(orientPair(bestDown).toId);
      }
    }
  }

  const MAX_EDGES = 46;
  for (const r of rankedCites) {
    if (chosenRels.length >= MAX_EDGES) break;
    addRel(r);
  }

  // Derived high-signal relations from raw citations (Co-citation & Bibliographic Coupling)
  interface RawDerived {
    id: string;
    a: string;
    b: string;
    type: 'CO_CITED' | 'COMPETES_WITH';
    kind: 'co-cited' | 'competes';
    sharedCount: number;
    evidence: string;
    deltaTag: string;
    deltaTagZh: string;
  }
  const derivedList: RawDerived[] = [];
  if (includeDerived) {
    const existingPairs = new Set(
      chosenRels.map((r) => [r.sourcePaperId, r.targetPaperId].sort().join('|')),
    );
    const flatNodes = buckets.flat();
    const coCiteCandidates: RawDerived[] = [];
    const competeCandidates: RawDerived[] = [];

    for (let i = 0; i < flatNodes.length; i++) {
      for (let j = i + 1; j < flatNodes.length; j++) {
        const a = flatNodes[i];
        const b = flatNodes[j];
        const pk = [a.id, b.id].sort().join('|');
        if (existingPairs.has(pk)) continue;
        const ca = colOf.get(a.id) ?? 0;
        const cb = colOf.get(b.id) ?? 0;

        // Co-citation: frequently cited together by downstream corpus papers
        const setA = citedBy.get(a.id);
        const setB = citedBy.get(b.id);
        if (setA && setB && setA.size >= 8 && setB.size >= 8) {
          let inter = 0;
          const [small, big] = setA.size < setB.size ? [setA, setB] : [setB, setA];
          for (const x of small) if (big.has(x)) inter++;
          if (inter >= 12) {
            coCiteCandidates.push({
              id: `der-cocite-${a.id}-${b.id}`,
              a: a.id,
              b: b.id,
              type: 'CO_CITED',
              kind: 'co-cited',
              sharedCount: inter,
              evidence: `Co-cited together by ${inter} downstream papers in this corpus — forming a shared foundational basis.`,
              deltaTag: `Co-cited ×${inter}`,
              deltaTagZh: `共被引底座 ×${inter}`,
            });
          }
        }

        // Bibliographic coupling: same era / adjacent era rivals sharing references
        if (Math.abs(ca - cb) <= 0) {
          const refA = referencesOf.get(a.id);
          const refB = referencesOf.get(b.id);
          if (refA && refB && refA.size >= 4 && refB.size >= 4) {
            let inter = 0;
            for (const x of refA) if (refB.has(x)) inter++;
            if (inter >= 4) {
              competeCandidates.push({
                id: `der-comp-${a.id}-${b.id}`,
                a: a.id,
                b: b.id,
                type: 'COMPETES_WITH',
                kind: 'competes',
                sharedCount: inter,
                evidence: `Same-era peers sharing ${inter} common references (bibliographic coupling) — competing approaches to the same problem.`,
                deltaTag: `${inter} shared refs`,
                deltaTagZh: `同期竞品 (${inter}共引)`,
              });
            }
          }
        }
      }
    }

    coCiteCandidates.sort((x, y) => y.sharedCount - x.sharedCount);
    competeCandidates.sort((x, y) => y.sharedCount - x.sharedCount);
    derivedList.push(...coCiteCandidates.slice(0, 4), ...competeCandidates.slice(0, 4));
  }

  // Barycenter crossing minimization across the 4 era columns (3 forward-backward sweeps)
  const neighbors = new Map<string, string[]>();
  const linkNeighbor = (u: string, v: string) => {
    if (!neighbors.has(u)) neighbors.set(u, []);
    if (!neighbors.has(v)) neighbors.set(v, []);
    neighbors.get(u)!.push(v);
    neighbors.get(v)!.push(u);
  };
  for (const r of chosenRels) linkNeighbor(r.sourcePaperId, r.targetPaperId);

  const indexInCol = () => {
    const idx = new Map<string, number>();
    buckets.forEach((list) => list.forEach((p, i) => idx.set(p.id, i)));
    return idx;
  };
  for (let sweep = 0; sweep < 3; sweep++) {
    const order =
      sweep % 2 === 0 ? [1, 2, 3] : [2, 1, 0];
    for (const c of order) {
      const refCol = sweep % 2 === 0 ? c - 1 : c + 1;
      const posIdx = indexInCol();
      buckets[c].sort((a, b) => {
        const bary = (pid: string) => {
          const ns = (neighbors.get(pid) || []).filter((n) => colOf.get(n) === refCol);
          if (!ns.length) return (posIdx.get(pid) ?? 2.5) + 0.01;
          return ns.reduce((s, n) => s + (posIdx.get(n) ?? 2.5), 0) / ns.length;
        };
        return bary(a.id) - bary(b.id);
      });
    }
  }

  // Compute overflow-safe node positions (column header ends y=48; box bottom = canvasHeight - 12)
  const yStart = 76;
  const yBottomSafe = canvasHeight - 54;
  const ySpan = Math.max(260, yBottomSafe - yStart);

  const nodes: StorylineNode[] = [];
  const posMap = new Map<string, { x: number; y: number; r: number }>();

  strata.forEach((st, ci) => {
    const list = buckets[ci] || [];
    const n = list.length;
    list.forEach((paper, idx) => {
      const y = n === 1 ? yStart + ySpan * 0.45 : yStart + (idx / Math.max(1, n - 1)) * ySpan;
      const jitterX = idx % 2 === 0 ? -18 : 18;
      const x = st.x + jitterX;
      const cites = paper.citationCount || 0;
      const vel = resolveVelocity(paper);
      const r = Math.min(15.5, Math.max(9.5, 8.2 + Math.log10(cites + 10) * 1.9));
      nodes.push({
        paper,
        role: resolvePaperRole(paper),
        col: ci,
        x,
        y,
        r,
        color: st.color,
        stratum: st.key,
        inCites: inCites.get(paper.id) || 0,
        outCites: outCites.get(paper.id) || 0,
        techCount: techCount.get(paper.id) || 0,
        velocity: vel,
        isRisingStar: Boolean(paper.isRisingStar),
        crossDomainCount: paper.crossDomains?.length || 0,
      });
      posMap.set(paper.id, { x, y, r });
    });
  });

  // Helper to build smooth curved path trimmed to node perimeter so arrowheads never vanish inside circles
  const makeCurve = (
    startId: string,
    endId: string,
    sameCol: boolean,
    longSkip: boolean,
  ): { d: string; mx: number; my: number } => {
    const a = posMap.get(startId)!;
    const b = posMap.get(endId)!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.max(1, Math.hypot(dx, dy));

    let qx: number;
    let qy: number;
    if (sameCol) {
      // Gentle local bow to the right inside the column instead of cutting across neighbors
      qx = Math.max(a.x, b.x) + 34;
      qy = (a.y + b.y) / 2;
    } else if (longSkip) {
      // Arc gently above or below intermediate columns to avoid cutting through middle nodes
      const bow = a.y + b.y > canvasHeight ? 42 : -42;
      qx = (a.x + b.x) / 2;
      qy = (a.y + b.y) / 2 + bow;
    } else {
      qx = (a.x + b.x) / 2 - dy * 0.08;
      qy = (a.y + b.y) / 2 + (dx >= 0 ? -12 : 12);
    }

    // Trim endpoints to circle edges along tangent directions
    const sDx = qx - a.x;
    const sDy = qy - a.y;
    const sLen = Math.max(1, Math.hypot(sDx, sDy));
    const sx = a.x + (sDx / sLen) * (a.r + 3);
    const sy = a.y + (sDy / sLen) * (a.r + 3);

    const eDx = b.x - qx;
    const eDy = b.y - qy;
    const eLen = Math.max(1, Math.hypot(eDx, eDy));
    const ex = b.x - (eDx / eLen) * (b.r + 5);
    const ey = b.y - (eDy / eLen) * (b.r + 5);

    const mx = 0.25 * sx + 0.5 * qx + 0.25 * ex;
    const my = 0.25 * sy + 0.5 * qy + 0.25 * ey;
    return {
      d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
      mx,
      my,
    };
  };

  const edges: StorylineEdge[] = chosenRels.map((r) => {
    const { fromId, toId } = orientPair(r);
    const isTechnical = r.relationType !== 'CITES';
    const startId = flowDirection === 'evolution' ? fromId : r.sourcePaperId;
    const endId = flowDirection === 'evolution' ? toId : r.targetPaperId;
    const cStart = colOf.get(startId) ?? 0;
    const cEnd = colOf.get(endId) ?? 0;
    const sameCol = cStart === cEnd;
    const longSkip = Math.abs(cEnd - cStart) >= 2;
    const { d, mx, my } = makeCurve(startId, endId, sameCol, longSkip);

    return {
      id: r.id,
      rawSourceId: r.sourcePaperId,
      rawTargetId: r.targetPaperId,
      fromId,
      toId,
      type: r.relationType,
      kind: isTechnical ? 'technical' : 'citation',
      isTechnical,
      color: STORYLINE_EDGE_COLORS[r.relationType] || '#60a5fa',
      evidence: r.evidence,
      deltaTag: r.deltaTag,
      deltaTagZh: r.deltaTagZh,
      weight: isTechnical ? 3 : 1,
      d,
      mx,
      my,
      directed: !['SAME_FAMILY', 'RELATED_TO', 'COMPARES_WITH'].includes(r.relationType),
    };
  });

  for (const der of derivedList) {
    const ca = colOf.get(der.a) ?? 0;
    const cb = colOf.get(der.b) ?? 0;
    const { d, mx, my } = makeCurve(der.a, der.b, ca === cb, Math.abs(ca - cb) >= 2);
    edges.push({
      id: der.id,
      rawSourceId: der.a,
      rawTargetId: der.b,
      fromId: der.a,
      toId: der.b,
      type: der.type,
      kind: der.kind,
      isTechnical: false,
      color: STORYLINE_EDGE_COLORS[der.type],
      evidence: der.evidence,
      deltaTag: der.deltaTag,
      deltaTagZh: der.deltaTagZh,
      weight: 1.5,
      d,
      mx,
      my,
      directed: false,
    });
  }

  const connected = new Set<string>();
  for (const e of edges) {
    connected.add(e.fromId);
    connected.add(e.toId);
  }
  const isolatedCount = nodes.filter((n) => !connected.has(n.paper.id)).length;

  return {
    nodes,
    edges,
    strata,
    stats: {
      technicalEdges: edges.filter((e) => e.kind === 'technical').length,
      citationEdges: edges.filter((e) => e.kind === 'citation').length,
      derivedEdges: edges.filter((e) => e.kind === 'co-cited' || e.kind === 'competes').length,
      isolatedCount,
    },
  };
}

/**
 * Trace complete multi-hop upstream ancestors and downstream descendants for a locked node.
 */
export function traceMultiHopChain(
  focusPaperId: string,
  edges: StorylineEdge[],
): { ancestors: Set<string>; descendants: Set<string>; edgeIds: Set<string> } {
  const ancestors = new Set<string>();
  const descendants = new Set<string>();
  const edgeIds = new Set<string>();
  if (!focusPaperId) return { ancestors, descendants, edgeIds };

  const upAdj = new Map<string, Array<{ next: string; eid: string }>>();
  const downAdj = new Map<string, Array<{ next: string; eid: string }>>();
  const peerEdges = new Map<string, Array<{ next: string; eid: string }>>();

  for (const e of edges) {
    if (e.kind === 'co-cited' || e.kind === 'competes' || !e.directed) {
      if (!peerEdges.has(e.fromId)) peerEdges.set(e.fromId, []);
      if (!peerEdges.has(e.toId)) peerEdges.set(e.toId, []);
      peerEdges.get(e.fromId)!.push({ next: e.toId, eid: e.id });
      peerEdges.get(e.toId)!.push({ next: e.fromId, eid: e.id });
      continue;
    }
    if (!downAdj.has(e.fromId)) downAdj.set(e.fromId, []);
    downAdj.get(e.fromId)!.push({ next: e.toId, eid: e.id });
    if (!upAdj.has(e.toId)) upAdj.set(e.toId, []);
    upAdj.get(e.toId)!.push({ next: e.fromId, eid: e.id });
  }

  // BFS upstream (ancestors)
  const upQ = [focusPaperId];
  const upSeen = new Set([focusPaperId]);
  while (upQ.length) {
    const cur = upQ.shift()!;
    for (const { next, eid } of upAdj.get(cur) || []) {
      edgeIds.add(eid);
      if (!upSeen.has(next)) {
        upSeen.add(next);
        ancestors.add(next);
        upQ.push(next);
      }
    }
  }

  // BFS downstream (descendants)
  const downQ = [focusPaperId];
  const downSeen = new Set([focusPaperId]);
  while (downQ.length) {
    const cur = downQ.shift()!;
    for (const { next, eid } of downAdj.get(cur) || []) {
      edgeIds.add(eid);
      if (!downSeen.has(next)) {
        downSeen.add(next);
        descendants.add(next);
        downQ.push(next);
      }
    }
  }

  // Immediate peer links (SAME_FAMILY / CO_CITED / COMPETES_WITH)
  for (const { next, eid } of peerEdges.get(focusPaperId) || []) {
    edgeIds.add(eid);
    if (!ancestors.has(next)) descendants.add(next);
  }

  return { ancestors, descendants, edgeIds };
}

/**
 * Build the Guided Beginner Reading Path ("新手阅读导航"):
 * Uses curated domain reading track when available in scope, and seamlessly
 * falls back to an algorithmic 5-stop narrative backbone when filtering by a sub-direction.
 */
export function buildReadingPath(params: {
  domainSlug: AtlasDomainSlug;
  papers: EnrichedPaper[];
  relations: Relation[];
  eras: DomainEraBand[];
  storylineNodeIds: Set<string>;
  selectedDirName?: string;
}): ReadingStop[] {
  const { domainSlug, papers, relations, eras, storylineNodeIds, selectedDirName } = params;
  if (!papers.length) return [];

  const byShort = new Map<string, EnrichedPaper>();
  for (const p of papers) {
    if (p.shortTitle && !byShort.has(p.shortTitle)) byShort.set(p.shortTitle, p);
  }

  const curated = DOMAIN_READING_TRACKS[domainSlug] || [];
  const matchedCurated: ReadingStop[] = [];
  if (!selectedDirName && curated.length) {
    for (const stop of curated) {
      const found = byShort.get(stop.shortTitle);
      if (found) {
        matchedCurated.push({
          step: matchedCurated.length + 1,
          paper: found,
          role: resolvePaperRole(found),
          stage: stop.stage,
          whyRead: stop.whyRead,
          whyReadZh: stop.whyReadZh,
          deltaFromPrev: matchedCurated.length > 0 ? stop.deltaFromPrev : undefined,
          deltaFromPrevZh: matchedCurated.length > 0 ? stop.deltaFromPrevZh : undefined,
          inStoryline: storylineNodeIds.has(found.id),
        });
      }
    }
  }
  if (matchedCurated.length >= 4) return matchedCurated;

  // Dynamic narrative reading path for filtered directions or new domains
  const scopeIds = new Set(papers.map((p) => p.id));
  const inDeg = new Map<string, number>();
  const techMap = new Map<string, Relation>();
  for (const r of relations) {
    if (!scopeIds.has(r.sourcePaperId) || !scopeIds.has(r.targetPaperId)) continue;
    inDeg.set(r.targetPaperId, (inDeg.get(r.targetPaperId) || 0) + 1);
    if (r.relationType !== 'CITES') {
      techMap.set(`${r.sourcePaperId}|${r.targetPaperId}`, r);
    }
  }

  const pickBest = (list: EnrichedPaper[], exclude: Set<string>) =>
    list
      .filter((p) => !exclude.has(p.id))
      .sort(
        (a, b) =>
          Math.log10((inDeg.get(b.id) || 0) + 1) * 320 +
          Math.log10((b.citationCount || 1) + 1) * 280 -
          (Math.log10((inDeg.get(a.id) || 0) + 1) * 320 +
            Math.log10((a.citationCount || 1) + 1) * 280),
      )[0];

  const used = new Set<string>();
  const stops: ReadingStop[] = [];
  const stageMeta: Array<{
    stage: ReadingStage;
    whyEn: string;
    whyZh: string;
  }> = [
    {
      stage: 'foundation',
      whyEn: 'Early foundational anchor with the highest corpus influence in this era.',
      whyZh: '该方向早期的奠基性工作，在语料内拥有最高基础影响力。',
    },
    {
      stage: 'turning-point',
      whyEn: 'Key architectural turning point bridging early baselines to modern designs.',
      whyZh: '承上启下的关键转折工作，奠定了中期主流架构范式。',
    },
    {
      stage: 'paradigm-leap',
      whyEn: 'Representative paradigm shift redefining accuracy and representation.',
      whyZh: '引发范式跃迁的代表性方法，重塑了该方向的核心技术路线。',
    },
    {
      stage: 'frontier',
      whyEn: 'High-velocity recent frontier paper pointing to where the field is heading.',
      whyZh: '高增速最新前沿突破，指示该方向当下与未来的演进趋势。',
    },
  ];

  eras.slice(0, 4).forEach((era, idx) => {
    const eraPapers = papers.filter((p) => {
      const role = resolvePaperRole(p);
      if (role === 'survey') return false;
      return classifyStratumIdx(p, eras) === idx;
    });
    const chosen = pickBest(eraPapers, used);
    if (!chosen) return;
    used.add(chosen.id);
    const prev = stops[stops.length - 1]?.paper;
    const directRel = prev
      ? techMap.get(`${chosen.id}|${prev.id}`) || techMap.get(`${prev.id}|${chosen.id}`)
      : undefined;
    const fam = resolveMethodFamily(chosen, domainSlug);
    const meta = stageMeta[idx] || stageMeta[3];
    stops.push({
      step: stops.length + 1,
      paper: chosen,
      role: resolvePaperRole(chosen),
      stage: resolvePaperRole(chosen) === 'dataset' ? 'benchmark' : meta.stage,
      whyRead: directRel?.evidence || `${era.label} milestone (${fam.name}): ${meta.whyEn}`,
      whyReadZh: directRel?.deltaTagZh
        ? `${fam.nameZh}代表作：${directRel.deltaTagZh}，${meta.whyZh}`
        : `${fam.nameZh}核心代表作：${meta.whyZh}`,
      deltaFromPrev: prev ? directRel?.deltaTag || fam.name : undefined,
      deltaFromPrevZh: prev ? directRel?.deltaTagZh || fam.nameZh : undefined,
      inStoryline: storylineNodeIds.has(chosen.id),
    });
  });

  // Optionally append top Survey if available so beginners also get a comprehensive review reference
  const topSurvey = pickBest(
    papers.filter((p) => resolvePaperRole(p) === 'survey'),
    used,
  );
  if (topSurvey && stops.length < 5) {
    stops.push({
      step: stops.length + 1,
      paper: topSurvey,
      role: 'survey',
      stage: 'survey',
      whyRead: 'Comprehensive survey summarizing taxonomy, benchmarks, and open challenges.',
      whyReadZh: '高被引权威综述，适合串联全方向脉络与快速梳理 Related Work。',
      deltaFromPrev: 'Field Survey',
      deltaFromPrevZh: '全景综述索引',
      inStoryline: storylineNodeIds.has(topSurvey.id),
    });
  }

  return stops;
}

/**
 * Build the 4-Column Multi-Entity Heterogeneous Knowledge Graph:
 * Directions <-> Method Families <-> Landmark Papers <-> Datasets / Institutions
 */
export function buildHeteroGraph(params: {
  domainSlug: AtlasDomainSlug;
  directions: Direction[];
  papers: EnrichedPaper[];
  datasets: Dataset[];
  tree: Hierarchy;
  rightMode?: 'datasets' | 'institutions';
  canvasHeight?: number;
}): HeteroGraph {
  const {
    domainSlug,
    directions,
    papers,
    datasets,
    tree,
    rightMode = 'datasets',
    canvasHeight = 472,
  } = params;

  const colX = [88, 274, 474, 668] as const;
  const columns = [
    { key: 'direction', label: 'Directions', x: colX[0] },
    { key: 'method', label: 'Method Families', x: colX[1] },
    { key: 'paper', label: 'Landmark Papers', x: colX[2] },
    {
      key: rightMode === 'datasets' ? 'dataset' : 'institution',
      label: rightMode === 'datasets' ? 'Datasets' : 'Institutions',
      x: colX[3],
    },
  ];

  const primaryDirs = directions
    .filter((d) => !d.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, 6);

  const dirMembers = new Map<string, EnrichedPaper[]>();
  for (const d of primaryDirs) dirMembers.set(d.id, []);
  for (const p of papers) {
    const pDirs = paperDirections(p, tree);
    for (const d of primaryDirs) {
      if (pDirs.has(d.id)) dirMembers.get(d.id)!.push(p);
    }
  }

  const familySpecs = getDomainMethodFamilies(domainSlug);
  const familyMembers = new Map<string, EnrichedPaper[]>();
  for (const f of familySpecs) familyMembers.set(f.id, []);
  for (const p of papers) {
    const f = resolveMethodFamily(p, domainSlug);
    if (!familyMembers.has(f.id)) familyMembers.set(f.id, []);
    familyMembers.get(f.id)!.push(p);
  }
  const activeFamilies = familySpecs
    .filter((f) => (familyMembers.get(f.id)?.length || 0) > 0)
    .sort((a, b) => (familyMembers.get(b.id)?.length || 0) - (familyMembers.get(a.id)?.length || 0))
    .slice(0, 7);

  // Select 9 diverse landmark papers covering both high citations & dataset/institution connectivity
  const activePaperIds = new Set(papers.map((p) => p.id));
  const dsByPaper = new Map<string, string[]>();
  for (const ds of datasets) {
    for (const pid of ds.paperIds || []) {
      if (!activePaperIds.has(pid)) continue;
      if (!dsByPaper.has(pid)) dsByPaper.set(pid, []);
      dsByPaper.get(pid)!.push(ds.id);
    }
  }

  const paperScore = (p: EnrichedPaper) => {
    const role = resolvePaperRole(p);
    const hasDs = (dsByPaper.get(p.id)?.length || 0) > 0 ? 180 : 0;
    const hasInst = (p.institutions?.length || 0) > 0 ? 70 : 0;
    const surveyPenalty = role === 'survey' ? -300 : 0;
    return (
      Math.log10((p.citationCount || 1) + 1) * 260 +
      Math.log10(resolveVelocity(p) + 1) * 140 +
      (rightMode === 'datasets' ? hasDs : hasInst) +
      surveyPenalty
    );
  };

  const chosenPapers: EnrichedPaper[] = [];
  const chosenSet = new Set<string>();
  // Ensure top representative per active method family first so every method connects cleanly
  for (const f of activeFamilies) {
    const top = [...(familyMembers.get(f.id) || [])]
      .sort((a, b) => paperScore(b) - paperScore(a))
      .find((p) => !chosenSet.has(p.id));
    if (top) {
      chosenPapers.push(top);
      chosenSet.add(top.id);
    }
  }
  const remaining = [...papers]
    .filter((p) => !chosenSet.has(p.id))
    .sort((a, b) => paperScore(b) - paperScore(a));
  for (const p of remaining) {
    if (chosenPapers.length >= 9) break;
    chosenPapers.push(p);
    chosenSet.add(p.id);
  }
  chosenPapers.sort((a, b) => (a.publicationYear || 2020) - (b.publicationYear || 2020));

  // Rightmost anchor entities: Datasets OR Leading Institutions
  const rightNodesRaw: Array<{
    id: string;
    rawId: string;
    kind: 'dataset' | 'institution';
    label: string;
    sublabel: string;
    count: number;
    color: string;
    dataset?: Dataset;
    paperIdSet: Set<string>;
  }> = [];

  if (rightMode === 'datasets') {
    const rankedDs = datasets
      .map((ds) => {
        const pids = new Set((ds.paperIds || []).filter((id) => activePaperIds.has(id)));
        const hitChosen = chosenPapers.filter((p) => pids.has(p.id)).length;
        return { ds, pids, score: hitChosen * 25 + pids.size };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 7);

    rankedDs.forEach(({ ds, pids }, idx) => {
      rightNodesRaw.push({
        id: 'ds:' + ds.id,
        rawId: ds.id,
        kind: 'dataset',
        label: ds.name.split('(')[0].trim(),
        sublabel: `${pids.size} papers`,
        count: pids.size,
        color: colorAt(idx + 2),
        dataset: ds,
        paperIdSet: pids,
      });
    });
  } else {
    const instMap = new Map<string, Set<string>>();
    for (const p of papers) {
      for (const inst of p.institutions || []) {
        if (!instMap.has(inst.name)) instMap.set(inst.name, new Set());
        instMap.get(inst.name)!.add(p.id);
      }
    }
    const rankedInst = [...instMap.entries()]
      .map(([name, pids]) => ({
        name,
        pids,
        score: chosenPapers.filter((p) => pids.has(p.id)).length * 20 + pids.size,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 7);

    rankedInst.forEach(({ name, pids }, idx) => {
      rightNodesRaw.push({
        id: 'inst:' + name,
        rawId: name,
        kind: 'institution',
        label: name,
        sublabel: `${pids.size} papers`,
        count: pids.size,
        color: colorAt(idx + 3),
        paperIdSet: pids,
      });
    });
  }

  const placeColumn = (n: number, yTop = 70, yBot = canvasHeight - 36) => {
    const span = Math.max(240, yBot - yTop);
    return (i: number) => (n <= 1 ? yTop + span / 2 : yTop + (i / (n - 1)) * span);
  };

  const nodes: HeteroNode[] = [];
  const nodeMap = new Map<string, HeteroNode>();
  const addNode = (node: HeteroNode) => {
    nodes.push(node);
    nodeMap.set(node.id, node);
  };

  const yDir = placeColumn(primaryDirs.length, 76, canvasHeight - 40);
  primaryDirs.forEach((d, i) => {
    const cnt = dirMembers.get(d.id)?.length || 0;
    addNode({
      id: 'dir:' + d.id,
      rawId: d.id,
      kind: 'direction',
      label: d.name,
      sublabel: `${cnt}`,
      count: cnt,
      color: colorAt(i, d.color),
      col: 0,
      x: colX[0],
      y: yDir(i),
      r: 12,
    });
  });

  const yFam = placeColumn(activeFamilies.length, 72, canvasHeight - 38);
  activeFamilies.forEach((f, i) => {
    const cnt = familyMembers.get(f.id)?.length || 0;
    addNode({
      id: 'fam:' + f.id,
      rawId: f.id,
      kind: 'method',
      label: f.name,
      labelZh: f.nameZh,
      sublabel: `${cnt}`,
      count: cnt,
      color: f.color,
      col: 1,
      x: colX[1],
      y: yFam(i),
      r: 11,
    });
  });

  const yPap = placeColumn(chosenPapers.length, 66, canvasHeight - 34);
  chosenPapers.forEach((p, i) => {
    const fam = resolveMethodFamily(p, domainSlug);
    addNode({
      id: 'pap:' + p.id,
      rawId: p.id,
      kind: 'paper',
      label: p.shortTitle || p.title,
      sublabel: `${p.publicationYear || ''}${p.venueAcronym ? ' · ' + p.venueAcronym : ''}`,
      count: p.citationCount || 0,
      color: fam.color,
      col: 2,
      x: colX[2],
      y: yPap(i),
      r: 9,
      role: resolvePaperRole(p),
      paper: p,
    });
  });

  const yRight = placeColumn(rightNodesRaw.length, 72, canvasHeight - 38);
  rightNodesRaw.forEach((rn, i) => {
    addNode({
      id: rn.id,
      rawId: rn.rawId,
      kind: rn.kind,
      label: rn.label,
      sublabel: rn.sublabel,
      count: rn.count,
      color: rn.color,
      col: 3,
      x: colX[3],
      y: yRight(i),
      r: 11,
      dataset: rn.dataset,
    });
  });

  const makeSpline = (a: HeteroNode, b: HeteroNode) => {
    const sx = a.x + 68;
    const tx = b.x - 68;
    const mx = (sx + tx) / 2;
    return `M ${sx.toFixed(1)} ${a.y.toFixed(1)} C ${mx.toFixed(1)} ${a.y.toFixed(1)}, ${mx.toFixed(1)} ${b.y.toFixed(1)}, ${tx.toFixed(1)} ${b.y.toFixed(1)}`;
  };

  const edges: HeteroEdge[] = [];

  // 1) Direction -> Method Family edges (top 3 method links per direction so visual stays crisp)
  for (const d of primaryDirs) {
    const members = dirMembers.get(d.id) || [];
    const famCounts = new Map<string, number>();
    for (const p of members) {
      const f = resolveMethodFamily(p, domainSlug);
      famCounts.set(f.id, (famCounts.get(f.id) || 0) + 1);
    }
    const topFams = [...famCounts.entries()]
      .filter(([fid]) => nodeMap.has('fam:' + fid))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    const dn = nodeMap.get('dir:' + d.id)!;
    for (const [fid, cnt] of topFams) {
      const fn = nodeMap.get('fam:' + fid)!;
      edges.push({
        id: `dm:${d.id}|${fid}`,
        source: dn.id,
        target: fn.id,
        kind: 'dir-method',
        weight: cnt,
        color: dn.color,
        d: makeSpline(dn, fn),
      });
    }
  }

  // 2) Method Family -> Landmark Paper edges
  for (const p of chosenPapers) {
    const fam = resolveMethodFamily(p, domainSlug);
    const fn = nodeMap.get('fam:' + fam.id);
    const pn = nodeMap.get('pap:' + p.id);
    if (fn && pn) {
      edges.push({
        id: `mp:${fam.id}|${p.id}`,
        source: fn.id,
        target: pn.id,
        kind: 'method-paper',
        weight: Math.max(1, Math.log10((p.citationCount || 10) + 1)),
        color: fn.color,
        d: makeSpline(fn, pn),
      });
    }
  }

  // 3) Landmark Paper -> Dataset / Institution edges (with direction-overlap fallback if sparse)
  for (const rn of rightNodesRaw) {
    const rNode = nodeMap.get(rn.id)!;
    let directLinks = 0;
    for (const p of chosenPapers) {
      if (rn.paperIdSet.has(p.id)) {
        const pn = nodeMap.get('pap:' + p.id)!;
        edges.push({
          id: `pr:${p.id}|${rn.id}`,
          source: pn.id,
          target: rNode.id,
          kind: rn.kind === 'dataset' ? 'paper-dataset' : 'paper-inst',
          weight: 3,
          color: rNode.color,
          d: makeSpline(pn, rNode),
        });
        directLinks++;
      }
    }
    // If a benchmark dataset has no direct match among the 9 chosen papers, connect to the top same-direction paper
    if (directLinks === 0 && rn.paperIdSet.size > 0) {
      const samplePaper = papers.find((p) => rn.paperIdSet.has(p.id));
      const sampleDirs = samplePaper ? paperDirections(samplePaper, tree) : new Set<string>();
      const proxy = chosenPapers.find((p) =>
        [...paperDirections(p, tree)].some((did) => sampleDirs.has(did)),
      );
      if (proxy) {
        const pn = nodeMap.get('pap:' + proxy.id)!;
        edges.push({
          id: `pr-ctx:${proxy.id}|${rn.id}`,
          source: pn.id,
          target: rNode.id,
          kind: rn.kind === 'dataset' ? 'paper-dataset' : 'paper-inst',
          weight: 1,
          color: rNode.color,
          d: makeSpline(pn, rNode),
        });
      }
    }
  }

  return { nodes, edges, rightMode, columns };
}

/**
 * Trace complete cross-layer paths passing through any selected Heterogeneous Graph entity.
 */
export function traceHeteroSelection(
  nodeId: string,
  graph: HeteroGraph,
): { activeNodes: Set<string>; activeEdges: Set<string> } {
  const activeNodes = new Set<string>();
  const activeEdges = new Set<string>();
  if (!nodeId) return { activeNodes, activeEdges };
  activeNodes.add(nodeId);

  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const start = nodeMap.get(nodeId);
  if (!start) return { activeNodes, activeEdges };

  // Propagate both leftward (col - 1) and rightward (col + 1) along columns without bouncing back
  const forward = new Set<string>([nodeId]);
  for (let col = start.col; col < 3; col++) {
    for (const e of graph.edges) {
      if (forward.has(e.source) && nodeMap.get(e.target)?.col === col + 1) {
        activeEdges.add(e.id);
        activeNodes.add(e.target);
        forward.add(e.target);
      }
    }
  }

  const backward = new Set<string>([nodeId]);
  for (let col = start.col; col > 0; col--) {
    for (const e of graph.edges) {
      if (backward.has(e.target) && nodeMap.get(e.source)?.col === col - 1) {
        activeEdges.add(e.id);
        activeNodes.add(e.source);
        backward.add(e.source);
      }
    }
  }

  return { activeNodes, activeEdges };
}

/**
 * Compute the Direction x Method Family Research Gap & Opportunity Matrix.
 * Detects frontier white-space where a high-growth Direction meets a high-growth Method Family
 * yet only 0-3 papers exist, and provides concrete reading seeds from both sides!
 */
export function buildGapMatrix(params: {
  domainSlug: AtlasDomainSlug;
  directions: Direction[];
  papers: EnrichedPaper[];
  tree: Hierarchy;
}): GapMatrix {
  const { domainSlug, directions, papers, tree } = params;
  const primaryDirs = directions
    .filter((d) => !d.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const families = getDomainMethodFamilies(domainSlug);

  const dirPapers = new Map<string, EnrichedPaper[]>();
  for (const d of primaryDirs) dirPapers.set(d.id, []);
  const famPapers = new Map<string, EnrichedPaper[]>();
  for (const f of families) famPapers.set(f.id, []);

  const paperFamMap = new Map<string, string>();
  for (const p of papers) {
    const f = resolveMethodFamily(p, domainSlug);
    paperFamMap.set(p.id, f.id);
    if (!famPapers.has(f.id)) famPapers.set(f.id, []);
    famPapers.get(f.id)!.push(p);
    const pDirs = paperDirections(p, tree);
    for (const d of primaryDirs) {
      if (pDirs.has(d.id)) dirPapers.get(d.id)!.push(p);
    }
  }

  const recentShareOf = (list: EnrichedPaper[]) =>
    list.length
      ? list.filter((p) => (p.publicationYear || 0) >= 2024).length / list.length
      : 0;

  const rows = primaryDirs.map((d, i) => {
    const list = dirPapers.get(d.id) || [];
    return {
      id: d.id,
      label: d.name,
      color: colorAt(i, d.color),
      total: list.length,
      recentShare: recentShareOf(list),
    };
  });

  const cols = families
    .filter((f) => (famPapers.get(f.id)?.length || 0) > 0)
    .map((f) => {
      const list = famPapers.get(f.id) || [];
      return {
        id: f.id,
        label: f.name,
        labelZh: f.nameZh,
        color: f.color,
        total: list.length,
        recentShare: recentShareOf(list),
      };
    });

  const cells: GapCell[] = [];
  const cellMap = new Map<string, GapCell>();
  let maxCount = 1;

  for (const row of rows) {
    const rPapers = dirPapers.get(row.id) || [];
    for (const col of cols) {
      const hit = rPapers
        .filter((p) => paperFamMap.get(p.id) === col.id)
        .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0));
      const count = hit.length;
      if (count > maxCount) maxCount = count;
      const recentCount = hit.filter((p) => (p.publicationYear || 0) >= 2024).length;
      const recentShare = count ? recentCount / count : 0;
      const avgCitations = count
        ? Math.round(hit.reduce((s, p) => s + (p.citationCount || 0), 0) / count)
        : 0;
      const avgVelocity = count
        ? Math.round((hit.reduce((s, p) => s + resolveVelocity(p), 0) / count) * 10) / 10
        : 0;

      // Avoid marking "Benchmarks & Datasets" row as a methodological frontier gap
      const isBenchmarkRow = /benchmark|dataset|corpora/i.test(row.label);
      const isHighMomentumMethod = col.recentShare >= 0.62 && col.total >= 12;
      const isActiveDirection = row.total >= 25 && row.recentShare >= 0.48;

      let status: GapCellStatus = 'quiet';
      let opportunityScore = 0;

      if (!isBenchmarkRow && isHighMomentumMethod && isActiveDirection && count <= 5) {
        status = 'gap';
        opportunityScore = Math.round(
          (row.recentShare * 50 + col.recentShare * 60 + Math.min(20, Math.log10(row.total + 1) * 8)) *
            (count === 0 ? 1.15 : count <= 2 ? 1.05 : 0.92),
        );
      } else if (count >= 4 && recentShare >= 0.72) {
        status = 'emerging';
        opportunityScore = Math.round(recentShare * 70 + Math.min(25, count * 0.4));
      } else if (count >= Math.max(18, papers.length * 0.035)) {
        status = 'hot';
      } else if (count >= 8) {
        status = 'saturated';
      }

      const cell: GapCell = {
        rowId: row.id,
        rowLabel: row.label,
        colId: col.id,
        colLabel: col.label,
        colLabelZh: col.labelZh,
        colColor: col.color,
        count,
        recentCount,
        recentShare,
        avgCitations,
        avgVelocity,
        directionGrowth: row.recentShare,
        methodGrowth: col.recentShare,
        opportunityScore,
        status,
        papers: hit,
      };
      cells.push(cell);
      cellMap.set(`${row.id}|${col.id}`, cell);
    }
  }

  const sortSeed = (list: EnrichedPaper[]) =>
    [...list]
      .filter((p) => resolvePaperRole(p) !== 'survey')
      .sort(
        (a, b) =>
          (b.publicationYear || 0) * 10 +
          Math.log10((b.citationCount || 1) + 1) * 35 -
          ((a.publicationYear || 0) * 10 + Math.log10((a.citationCount || 1) + 1) * 35),
      )
      .slice(0, 3);

  const opportunities: GapOpportunity[] = cells
    .filter((c) => c.status === 'gap')
    .sort((a, b) => b.opportunityScore - a.opportunityScore)
    .slice(0, 4)
    .map((cell) => {
      const dirPct = Math.round(cell.directionGrowth * 100);
      const metPct = Math.round(cell.methodGrowth * 100);
      return {
        cell,
        rationaleEn: `${cell.rowLabel} (${dirPct}% since 2024) × ${cell.colLabel} (${metPct}% since 2024): only ${cell.count} paper${cell.count === 1 ? '' : 's'} at the intersection — strong cross-paradigm opportunity.`,
        rationaleZh: `「${cell.rowLabel}」近两年占比 ${dirPct}%，而「${cell.colLabelZh}」全领域近两年占比 ${metPct}%，但二者交叉仅 ${cell.count} 篇论文，具备显著的范式迁移选题空间。`,
        directionSeeds: sortSeed(dirPapers.get(cell.rowId) || []),
        methodSeeds: sortSeed(famPapers.get(cell.colId) || []),
      };
    });

  return { rows, cols, cells, cellMap, maxCount, opportunities };
}
