import type { Hierarchy, VPaper, VRelation } from "./model";

export function groupFor(p: VPaper, tree: Hierarchy) {
  const lineage = tree.parents.get(p.directionIds[0]);
  return lineage?.at(-1) || "__unclassified";
}

const RELATION_STEP_COST: Record<string, number> = {
  EXTENDS: 1,
  IMPROVES: 1,
  CHALLENGES: 1,
  ADAPTS_FROM: 1,
  INSPIRED_BY: 1.2,
  OUTPERFORMS: 1.3,
  BENCHMARKS: 1.5,
  SAME_FAMILY: 1.6,
  COMPARES_WITH: 1.8,
  RELATED_TO: 2,
  CITES: 4,
};

// All endpoints and edges here have already passed the active filters.
export function shortestPath(
  source: string,
  target: string,
  relations: VRelation[],
  options?: { weighted?: boolean },
) {
  if (!source || !target) return null;
  if (source === target) return { nodes: [source], edges: [] as string[] };

  const adjacency = new Map<
    string,
    { next: string; edge: string; cost: number }[]
  >();
  for (const r of relations) {
    const cost = options?.weighted
      ? RELATION_STEP_COST[r.relationType] ?? 3
      : 1;
    const pairs: [string, string][] = [
      [r.sourcePaperId, r.targetPaperId],
      [r.targetPaperId, r.sourcePaperId],
    ];
    for (const [node, next] of pairs) {
      const neighbors = adjacency.get(node) || [];
      neighbors.push({ next, edge: r.id, cost });
      adjacency.set(node, neighbors);
    }
  }

  if (!options?.weighted) {
    const prev = new Map<string, { node: string; edge: string }>(),
      queue = [source],
      visited = new Set(queue);
    for (let head = 0; head < queue.length; head++) {
      const node = queue[head];
      if (node === target) break;
      for (const { next, edge } of adjacency.get(node) || []) {
        if (visited.has(next)) continue;
        visited.add(next);
        prev.set(next, { node, edge });
        queue.push(next);
      }
    }
    if (!visited.has(target)) return null;
    const nodes = [target],
      edges: string[] = [];
    let current = target;
    while (current !== source) {
      const step = prev.get(current)!;
      nodes.unshift(step.node);
      edges.unshift(step.edge);
      current = step.node;
    }
    return { nodes, edges };
  }

  // Dijkstra weighted shortest path preferring semantic technical evolution chains over generic CITES
  const dist = new Map<string, number>([[source, 0]]);
  const prev = new Map<string, { node: string; edge: string }>();
  const settled = new Set<string>();
  const frontier: Array<{ node: string; d: number }> = [{ node: source, d: 0 }];

  while (frontier.length) {
    let bestIdx = 0;
    for (let i = 1; i < frontier.length; i++) {
      if (frontier[i].d < frontier[bestIdx].d) bestIdx = i;
    }
    const { node, d } = frontier.splice(bestIdx, 1)[0];
    if (settled.has(node)) continue;
    settled.add(node);
    if (node === target) break;
    for (const { next, edge, cost } of adjacency.get(node) || []) {
      if (settled.has(next)) continue;
      const nd = d + cost;
      if (nd < (dist.get(next) ?? Infinity)) {
        dist.set(next, nd);
        prev.set(next, { node, edge });
        frontier.push({ node: next, d: nd });
      }
    }
  }

  if (!prev.has(target)) return null;
  const nodes = [target];
  const edges: string[] = [];
  let current = target;
  while (current !== source) {
    const step = prev.get(current)!;
    nodes.unshift(step.node);
    edges.unshift(step.edge);
    current = step.node;
  }
  return { nodes, edges };
}
