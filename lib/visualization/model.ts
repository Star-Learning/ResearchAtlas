export interface VPaper {
  id: string;
  title: string;
  shortTitle?: string | null;
  abstract?: string | null;
  authors?: string[];
  publicationYear?: number | null;
  publicationDate?: string | null;
  preprintDate?: string | null;
  updatedAt?: string | null;
  venue?: string | null;
  keywords?: string[];
  directionIds: string[];
  methodIds: string[];
  doi?: string | null;
  url?: string | null;
  pdfUrl?: string | null;
  codeUrl?: string | null;
  citationCount?: number | null;
  metadataSource?: string | null;
}
export interface VDirection {
  id: string;
  domainId: string;
  parentId?: string | null;
  name: string;
  color?: string | null;
  sortOrder?: number;
  description?: string | null;
  slug?: string;
}
export interface VDomain {
  id: string;
  name: string;
  color?: string | null;
}
export interface VMethod {
  id: string;
  name: string;
  category?: string | null;
}
export interface VRelation {
  id: string;
  sourcePaperId: string;
  targetPaperId: string;
  relationType: string;
  evidence?: string | null;
  evidenceSource?: string | null;
  deltaTag?: string | null;
  deltaTagZh?: string | null;
  confidence?: number | null;
  verificationStatus?: string | null;
}
export interface VizData {
  domainId?: string | null;
  domains: VDomain[];
  papers: VPaper[];
  directions: VDirection[];
  methods: VMethod[];
  relations: VRelation[];
}
export interface VizFilters {
  domain: string;
  query: string;
  direction: string;
  method: string;
  venue: string;
  from: string;
  to: string;
}
export type Clock = "publication" | "preprint" | "updated";
export const palette = [
  "#52c4ff",
  "#ab97ff",
  "#39d6c1",
  "#f397c9",
  "#f3b76f",
  "#80c798",
  "#78a5ff",
  "#c4ad88",
];
export const defaultFilters: VizFilters = {
  domain: "",
  query: "",
  direction: "",
  method: "",
  venue: "",
  from: "",
  to: "",
};
export const colorAt = (index: number, color?: string | null) =>
  color && /^#[a-f0-9]{6}$/i.test(color)
    ? color
    : palette[Math.max(index, 0) % palette.length];
export const titleOf = (paper: VPaper) =>
  paper.shortTitle?.trim() || paper.title;
export const short = (text: string, limit: number) =>
  text.length > limit ? text.slice(0, limit - 1).trimEnd() + "…" : text;

export function hierarchy(directions: VDirection[]) {
  const byId = new Map(directions.map((d) => [d.id, d]));
  const parents = new Map<string, string[]>();
  const children = new Map<string, VDirection[]>();
  for (const d of directions) {
    const group = children.get(d.parentId || "") || [];
    group.push(d);
    children.set(d.parentId || "", group);
    const lineage = [d.id];
    let next = d.parentId;
    while (next && byId.has(next) && !lineage.includes(next)) {
      lineage.push(next);
      next = byId.get(next)?.parentId;
    }
    parents.set(d.id, lineage);
  }
  for (const siblings of children.values())
    siblings.sort(
      (a, b) =>
        (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name),
    );
  return { byId, parents, children };
}
export type Hierarchy = ReturnType<typeof hierarchy>;
export function paperDirections(paper: VPaper, tree: Hierarchy): Set<string> {
  return new Set(
    paper.directionIds.flatMap((id) => tree.parents.get(id) || [id]),
  );
}
export function indexPapers(papers: VPaper[], tree: Hierarchy) {
  return papers.map((p) => ({
    paper: p,
    directions: paperDirections(p, tree),
    domains: new Set(
      p.directionIds.map((d) => tree.byId.get(d)?.domainId).filter(Boolean),
    ),
    search: [
      p.title,
      p.shortTitle,
      p.venue,
      p.doi,
      ...(p.authors || []),
      ...(p.keywords || []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  }));
}
export function timeOf(
  p: VPaper,
  clock: Clock,
): { value: number; year: number; label: string; precise: boolean } | null {
  const input =
    clock === "publication"
      ? p.publicationDate
      : clock === "preprint"
        ? p.preprintDate
        : p.updatedAt;
  if (input) {
    const ms = Date.parse(input);
    if (Number.isFinite(ms)) {
      const time = new Date(ms),
        year = time.getUTCFullYear(),
        start = Date.UTC(year, 0, 1);
      return {
        value: year + (ms - start) / (Date.UTC(year + 1, 0, 1) - start),
        year,
        label: time.toISOString().slice(0, 10),
        precise: true,
      };
    }
  }
  if (
    clock === "publication" &&
    p.publicationYear &&
    Number.isInteger(p.publicationYear)
  ) {
    return {
      value: p.publicationYear,
      year: p.publicationYear,
      label: String(p.publicationYear),
      precise: false,
    };
  }
  return null;
}
export function filterPapers(
  index: ReturnType<typeof indexPapers>,
  filters: VizFilters,
  clock: Clock = "publication",
) {
  const query = filters.query.trim().toLowerCase();
  return index
    .filter((i) => {
      if (
        filters.domain &&
        !i.domains.has(filters.domain) &&
        (i.paper as VPaper & { domainId?: string }).domainId !== filters.domain
      )
        return false;
      if (filters.direction && !i.directions.has(filters.direction))
        return false;
      if (filters.method && !i.paper.methodIds.includes(filters.method))
        return false;
      if (filters.venue && i.paper.venue !== filters.venue) return false;
      if (
        query &&
        !i.search.includes(query) &&
        ![...i.directions].some((d) => d.toLowerCase().includes(query))
      )
        return false;
      if (!filters.from && !filters.to) return true;
      const t = timeOf(i.paper, clock);
      return (
        !!t &&
        (!filters.from || t.year >= +filters.from) &&
        (!filters.to || t.year <= +filters.to)
      );
    })
    .map((i) => i.paper);
}
export interface Lane {
  id: string;
  name: string;
  color: string;
  match: Set<string>;
}
export type LaneMode = "overview" | "direction" | "method";
export function buildLanes(
  data: VizData,
  tree: Hierarchy,
  mode: LaneMode,
  direction: string,
  domain: string,
): Lane[] {
  const dirs = data.directions.filter((d) => !domain || d.domainId === domain);
  if (mode === "method")
    return [
      ...data.methods.map((m, i) => ({
        id: m.id,
        name: m.name,
        color: colorAt(i),
        match: new Set([m.id]),
      })),
      {
        id: "__other",
        name: "Unassigned methods",
        color: "#91a3bb",
        match: new Set<string>(),
      },
    ];
  if (mode === "direction" && direction) {
    const focus = tree.byId.get(direction);
    const children = tree.children.get(direction) || [];
    return [...children, ...(focus ? [focus] : [])].map((d, i) => ({
      id: d.id,
      name: d.name,
      color: colorAt(i, d.color),
      match: new Set([d.id]),
    }));
  }
  // The pilot presets derive their membership from editable taxonomy nodes.
  const roots = dirs.filter((d) => !d.parentId || !tree.byId.has(d.parentId));
  const lanes: Lane[] = [];
  const make = (
    id: string,
    name: string,
    color: string,
    items: VDirection[],
  ) => {
    if (items.length)
      lanes.push({ id, name, color, match: new Set(items.map((d) => d.id)) });
  };
  for (const [i, root] of roots.entries()) {
    const descendants = dirs.filter(
      (d) => d.id !== root.id && tree.parents.get(d.id)?.includes(root.id),
    );
    if (mode !== "overview") {
      make(root.id, root.name, colorAt(i, root.color), [root]);
      continue;
    }
    if (/^domain adaptation.*generalization/i.test(root.name)) {
      make(
        root.id + "-adapt",
        "Domain Adaptation",
        colorAt(1),
        descendants.filter((d) => /adaptation/i.test(d.name)),
      );
      make(
        root.id + "-gen",
        "Domain Generalization",
        colorAt(5),
        descendants.filter((d) => /generalization/i.test(d.name)),
      );
      make(root.id, root.name, colorAt(i, root.color), [root]);
    } else if (/^semantic segmentation$/i.test(root.name)) {
      make(
        root.id + "-foundation",
        "Foundation Model Segmentation",
        colorAt(6),
        descendants.filter((d) => /foundation/i.test(d.name)),
      );
      make(root.id, root.name, colorAt(i, root.color), [root]);
    } else if (/benchmark|dataset/i.test(root.name)) {
      make(
        root.id + "-planetary",
        "Planetary Segmentation",
        colorAt(7),
        descendants.filter((d) => /planet|mars/i.test(d.name)),
      );
      make(root.id, root.name, colorAt(i, root.color), [root]);
    } else make(root.id, root.name, colorAt(i, root.color), [root]);
  }
  lanes.push({
    id: "__other",
    name: "Unassigned directions",
    color: "#91a3bb",
    match: new Set(),
  });
  return lanes;
}
export function assignLanes(
  paper: VPaper,
  lanes: Lane[],
  tree: Hierarchy,
  mode: LaneMode,
): string[] {
  if (mode === "method") {
    const hits = lanes
      .filter((l) => paper.methodIds.includes(l.id))
      .map((l) => l.id);
    return hits.length ? hits : ["__other"];
  }
  const matches = new Set<string>();
  for (const id of paper.directionIds) {
    const lineage = tree.parents.get(id) || [id];
    for (const ancestor of lineage) {
      const lane = lanes.find((l) => l.match.has(ancestor));
      if (lane) {
        matches.add(lane.id);
        break;
      }
    }
  }
  return matches.size ? [...matches] : ["__other"];
}
export function relatedPapers(id: string, relations: VRelation[]): Set<string> {
  const result = new Set<string>();
  for (const r of relations) {
    if (r.sourcePaperId === id) result.add(r.targetPaperId);
    if (r.targetPaperId === id) result.add(r.sourcePaperId);
  }
  return result;
}
export const relationTypes = [
  "EXTENDS",
  "IMPROVES",
  "CHALLENGES",
  "ADAPTS_FROM",
  "INSPIRED_BY",
  "OUTPERFORMS",
  "BENCHMARKS",
  "COMPARES_WITH",
  "SAME_FAMILY",
  "RELATED_TO",
  "CITES",
];
export const pretty = (value: string) =>
  value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (c) => c.toUpperCase());
export function safeLink(value?: string | null): string | undefined {
  try {
    const u = new URL(value || "");
    return ["http:", "https:"].includes(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
}
export function venueLabel(venue?: string | null): string {
  if (!venue) return "";
  const acronym = venue.match(/\(([A-Z][A-Za-z0-9-]{1,12})\)/);
  if (acronym) return acronym[1];
  const clean = venue.replace(/^\d{4}\s+/, "");
  const known: [RegExp, string][] = [
    [/computer vision and pattern recognition/i, "CVPR"],
    [/international conference on computer vision/i, "ICCV"],
    [/european conference on computer vision/i, "ECCV"],
    [/international geoscience and remote sensing symposium/i, "IGARSS"],
    [/transactions on geoscience and remote sensing/i, "TGRS"],
    [/transactions on pattern analysis and machine intelligence/i, "TPAMI"],
    [/neural information processing systems/i, "NeurIPS"],
    [/isprs journal/i, "ISPRS"],
    [/remote sensing of environment/i, "RSE"],
  ];
  return (
    known.find(([pattern]) => pattern.test(clean))?.[1] || short(clean, 16)
  );
}
