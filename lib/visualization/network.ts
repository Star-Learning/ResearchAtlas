import type { Hierarchy, VPaper, VRelation } from "./model";
export function groupFor(p: VPaper, tree: Hierarchy) {
  const lineage = tree.parents.get(p.directionIds[0]);
  return lineage?.at(-1) || "__unclassified";
}
// All endpoints and edges here have already passed the active filters.
export function shortestPath(
  source: string,
  target: string,
  relations: VRelation[],
) {
  if (!source || !target) return null;
  const adjacency = new Map<string, { next: string; edge: string }[]>();
  for (const r of relations) {
    const pairs = [
      [r.sourcePaperId, r.targetPaperId],
      [r.targetPaperId, r.sourcePaperId],
    ];
    for (const [node, next] of pairs) {
      const neighbors = adjacency.get(node) || [];
      neighbors.push({ next, edge: r.id });
      adjacency.set(node, neighbors);
    }
  }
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
