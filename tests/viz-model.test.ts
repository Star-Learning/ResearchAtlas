import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assignLanes,
  buildLanes,
  defaultFilters,
  filterPapers,
  hierarchy,
  indexPapers,
  relatedPapers,
  safeLink,
  timeOf,
  venueLabel,
} from "../lib/visualization/model";
import { shortestPath } from "../lib/visualization/network";
import {
  buildGapMatrix,
  buildHeteroGraph,
  buildReadingPath,
  buildStorylineGraph,
  traceHeteroSelection,
  traceMultiHopChain,
} from "../lib/visualization/knowledge-graph";
import { getDomainEntry } from "../lib/domains";
import type { EnrichedPaper } from "../lib/open-atlas";
import type { Dataset, Direction, Relation } from "../lib/types";
import type {
  VPaper,
  VDirection,
  VizData,
  VRelation,
} from "../lib/visualization/model";
const directions: VDirection[] = [
  { id: "s", domainId: "a", name: "Semantic Segmentation" },
  {
    id: "sf",
    domainId: "a",
    parentId: "s",
    name: "Foundation Model-based Segmentation",
  },
  { id: "sc", domainId: "a", parentId: "s", name: "CNN-based Segmentation" },
  { id: "d", domainId: "a", name: "Domain Adaptation & Generalization" },
  { id: "dg", domainId: "a", parentId: "d", name: "Domain Generalization" },
];
const paper: VPaper = {
  id: "p",
  title: "TEST FIXTURE",
  directionIds: ["sf", "dg"],
  methodIds: ["m"],
  publicationYear: 2021,
  authors: ["Fixture Researcher"],
  venue: "Test Proceedings",
};
const tree = hierarchy(directions);
const data: VizData = {
  domains: [{ id: "a", name: "Fixture" }],
  papers: [paper],
  methods: [{ id: "m", name: "Fixture method" }],
  directions,
  relations: [],
};
test("year-only dates keep year precision and alternate clocks never impute missing dates", () => {
  assert.deepEqual(timeOf(paper, "publication"), {
    value: 2021,
    year: 2021,
    label: "2021",
    precise: false,
  });
  assert.equal(timeOf(paper, "updated"), null);
  assert.equal(timeOf(paper, "preprint"), null);
  const actual = timeOf(
    { ...paper, publicationDate: "2020-12-31T12:00:00Z" },
    "publication",
  )!;
  assert.equal(actual.year, 2020);
  assert.ok(actual.value < 2021 && actual.value > 2020.9);
  assert.equal(actual.precise, true);
});
test("direction filters include descendants; publication, method, and venue filters intersect", () => {
  const index = indexPapers([paper], tree);
  assert.equal(
    filterPapers(index, {
      ...defaultFilters,
      direction: "s",
      method: "m",
      venue: "Test Proceedings",
      from: "2021",
      to: "2021",
      query: "researcher",
    }).length,
    1,
  );
  assert.equal(
    filterPapers(index, { ...defaultFilters, direction: "sc" }).length,
    0,
  );
  assert.equal(
    filterPapers(index, { ...defaultFilters, to: "2020" }).length,
    0,
  );
  assert.equal(
    filterPapers(index, { ...defaultFilters, from: "2020" }, "preprint").length,
    0,
  );
});
test("pilot timeline permits one paper in two branches without doubling its ancestors", () => {
  const lanes = buildLanes(data, tree, "overview", "", "a");
  assert.deepEqual(assignLanes(paper, lanes, tree, "overview").sort(), [
    "d-gen",
    "s-foundation",
  ]);
  assert.deepEqual(
    assignLanes({ ...paper, directionIds: ["sc"] }, lanes, tree, "overview"),
    ["s"],
  );
  assert.deepEqual(
    assignLanes({ ...paper, directionIds: [] }, lanes, tree, "overview"),
    ["__other"],
  );
});
test("custom direction and method lanes are built from owner taxonomy", () => {
  const lanes = buildLanes(data, tree, "direction", "s", "a");
  assert.deepEqual(assignLanes(paper, lanes, tree, "direction"), ["sf"]);
  const methods = buildLanes(data, tree, "method", "", "a");
  assert.deepEqual(assignLanes(paper, methods, tree, "method"), ["m"]);
});
test("shortest path uses only supplied evidence edges and supports isolated vertices", () => {
  const edges: VRelation[] = [
    ["a", "b"],
    ["b", "c"],
    ["a", "d"],
    ["c", "d"],
    ["d", "e"],
  ].map(([sourcePaperId, targetPaperId], i) => ({
    id: String(i),
    sourcePaperId,
    targetPaperId,
    relationType: "CITES",
  }));
  assert.deepEqual(shortestPath("e", "a", edges), {
    nodes: ["e", "d", "a"],
    edges: ["4", "2"],
  });
  assert.equal(shortestPath("e", "a", edges.slice(0, 2)), null);
  assert.deepEqual(shortestPath("z", "z", edges), { nodes: ["z"], edges: [] });
  assert.deepEqual([...relatedPapers("a", edges)], ["b", "d"]);
});
test("cyclic imported ancestry terminates; external evidence links require HTTP(S)", () => {
  assert.deepEqual(
    hierarchy([
      { id: "x", domainId: "a", name: "X", parentId: "x" },
    ]).parents.get("x"),
    ["x"],
  );
  assert.equal(safeLink("javascript:alert(1)"), undefined);
  assert.equal(safeLink("https://example.org/p"), "https://example.org/p");
  assert.equal(
    venueLabel(
      "2015 IEEE Conference on Computer Vision and Pattern Recognition (CVPR)",
    ),
    "CVPR",
  );
});

test("weighted shortestPath prefers technical evolution chains over generic CITES shortcuts", () => {
  const rels: VRelation[] = [
    { id: "c1", sourcePaperId: "a", targetPaperId: "hub", relationType: "CITES" },
    { id: "c2", sourcePaperId: "b", targetPaperId: "hub", relationType: "CITES" },
    { id: "t1", sourcePaperId: "m1", targetPaperId: "a", relationType: "EXTENDS" },
    { id: "t2", sourcePaperId: "b", targetPaperId: "m1", relationType: "IMPROVES" },
  ];
  assert.deepEqual(shortestPath("a", "b", rels, { weighted: true }), {
    nodes: ["a", "m1", "b"],
    edges: ["t1", "t2"],
  });
});

test("storyline engine prevents survey out-degree hijack, preserves connectivity, and traces multi-hop chains", () => {
  const entry = getDomainEntry("remote-sensing-image-segmentation");
  const mkPaper = (
    id: string,
    shortTitle: string,
    year: number,
    citationCount: number,
    role: EnrichedPaper["paperRole"] = "method",
    methodFamily = "Transformer / ViT",
  ): EnrichedPaper => ({
    id,
    domainId: entry.id,
    title: `${shortTitle} full title`,
    shortTitle,
    authors: ["Author"],
    publicationYear: year,
    publicationDate: `${year}-06-01`,
    preprintDate: null,
    updatedAt: "2026-12-04",
    venue: "CVPR",
    venueAcronym: "CVPR",
    venueTier: "CCF-A",
    isCcfA: true,
    isCasQ1: false,
    institutions: [{ id: "inst-1", name: "Wuhan University", country: "CN", type: "education" }],
    doi: null,
    url: null,
    keywords: [],
    paperType: role === "survey" ? "Survey" : "Research Paper",
    paperRole: role,
    methodFamily,
    citationCount,
    directionIds: ["d1"],
    methodIds: [],
    datasetIds: ["ds1"],
    tagIds: [],
  });

  const papers: EnrichedPaper[] = [
    mkPaper("p0", "U-Net", 2015, 50000, "foundation", "CNN & Multiscale Attention"),
    mkPaper("p1", "STANet", 2020, 2000, "method", "Siamese & Change Modeling"),
    mkPaper("p2", "BIT", 2022, 1800, "method", "Transformer / ViT"),
    mkPaper("p3", "SpectralGPT", 2024, 1200, "foundation", "Foundation & SAM"),
    mkPaper("p4", "ChangeMamba", 2024, 900, "method", "Mamba / SSM"),
    mkPaper("p5", "Survey-2024", 2024, 50, "survey", "CNN & Multiscale Attention"),
  ];
  const rels: Relation[] = [
    { id: "r1", sourcePaperId: "p1", targetPaperId: "p0", relationType: "EXTENDS", deltaTag: "Skip to Attention" },
    { id: "r2", sourcePaperId: "p2", targetPaperId: "p1", relationType: "IMPROVES", deltaTag: "Semantic Tokens" },
    { id: "r3", sourcePaperId: "p4", targetPaperId: "p2", relationType: "ADAPTS_FROM", deltaTag: "O(N) Mamba" },
    { id: "r4", sourcePaperId: "p3", targetPaperId: "p2", relationType: "CITES" },
    // Survey cites everyone (high out-degree)
    { id: "s1", sourcePaperId: "p5", targetPaperId: "p0", relationType: "CITES" },
    { id: "s2", sourcePaperId: "p5", targetPaperId: "p1", relationType: "CITES" },
    { id: "s3", sourcePaperId: "p5", targetPaperId: "p2", relationType: "CITES" },
  ];

  const story = buildStorylineGraph({
    papers,
    relations: rels,
    eras: entry.eras,
    flowDirection: "evolution",
    maxPerColumn: 2,
  });

  const col3Ids = story.nodes.filter((n) => n.col === 3).map((n) => n.paper.id);
  assert.ok(col3Ids.includes("p3"), "High-impact SpectralGPT should be selected in latest era");
  assert.ok(col3Ids.includes("p4"), "ChangeMamba should be selected in latest era");
  assert.ok(!col3Ids.includes("p5"), "Low-citation survey must not crowd out milestones");
  assert.equal(story.stats.isolatedCount, 0, "All connected nodes should stay connected");

  const chain = traceMultiHopChain("p2", story.edges);
  assert.ok(chain.ancestors.has("p1") && chain.ancestors.has("p0"), "Multi-hop ancestors include STANet and U-Net");
  assert.ok(chain.descendants.has("p4"), "Downstream descendants include ChangeMamba");

  const reading = buildReadingPath({
    domainSlug: "remote-sensing-image-segmentation",
    papers,
    relations: rels,
    eras: entry.eras,
    storylineNodeIds: new Set(story.nodes.map((n) => n.paper.id)),
    selectedDirName: "Semantic Segmentation",
  });
  assert.ok(reading.length >= 3, "Dynamic reading path should generate multi-stage narrative stops");
});

test("heterogeneous graph tracing and gap matrix detect frontier opportunities", () => {
  const entry = getDomainEntry("remote-sensing-image-segmentation");
  const dirs: Direction[] = [
    { id: "d1", domainId: entry.id, parentId: null, name: "Open-Vocabulary Segmentation", slug: "ov", sortOrder: 0, color: "#38bdf8" },
    { id: "d2", domainId: entry.id, parentId: null, name: "Change Detection", slug: "cd", sortOrder: 1, color: "#2dd4bf" },
  ];
  const dTree = hierarchy(dirs);
  const papers: EnrichedPaper[] = [];
  // 30 recent Open-Vocab papers using VLM & Open-Vocab (0 using Mamba)
  for (let i = 0; i < 30; i++) {
    papers.push({
      id: `ov-${i}`,
      domainId: entry.id,
      title: `OV paper ${i}`,
      shortTitle: `OV-${i}`,
      authors: ["A"],
      publicationYear: 2024,
      publicationDate: "2024-05-01",
      preprintDate: null,
      updatedAt: "2026-12-04",
      venue: "CVPR",
      venueAcronym: "CVPR",
      venueTier: "CCF-A",
      isCcfA: true,
      isCasQ1: false,
      institutions: [{ id: "w", name: "Wuhan University", country: "CN", type: "education" }],
      doi: null,
      url: null,
      keywords: [],
      paperRole: "method",
      methodFamily: "VLM & Open-Vocab",
      citationCount: 100 + i,
      directionIds: ["d1"],
      methodIds: [],
      datasetIds: ["ds1"],
      tagIds: [],
    });
  }
  // 30 recent Change Detection papers using Mamba / SSM
  for (let i = 0; i < 30; i++) {
    papers.push({
      id: `cd-${i}`,
      domainId: entry.id,
      title: `Mamba CD ${i}`,
      shortTitle: `MambaCD-${i}`,
      authors: ["B"],
      publicationYear: 2024,
      publicationDate: "2024-08-01",
      preprintDate: null,
      updatedAt: "2026-12-04",
      venue: "TGRS",
      venueAcronym: "TGRS",
      venueTier: "CAS Q1",
      isCcfA: false,
      isCasQ1: true,
      institutions: [{ id: "c", name: "Chinese Academy of Sciences", country: "CN", type: "facility" }],
      doi: null,
      url: null,
      keywords: [],
      paperRole: "method",
      methodFamily: "Mamba / SSM",
      citationCount: 80 + i,
      directionIds: ["d2"],
      methodIds: [],
      datasetIds: ["ds1"],
      tagIds: [],
    });
  }
  const datasets: Dataset[] = [
    { id: "ds1", domainId: entry.id, name: "LoveDA", classes: [], paperIds: ["ov-0", "cd-0"] },
  ];

  const hetero = buildHeteroGraph({
    domainSlug: "remote-sensing-image-segmentation",
    directions: dirs,
    papers,
    datasets,
    tree: dTree,
    rightMode: "datasets",
  });
  assert.ok(hetero.nodes.length >= 5 && hetero.edges.length >= 4);
  const trace = traceHeteroSelection("dir:d1", hetero);
  assert.ok(trace.activeNodes.has("fam:vlm-ov"), "Selecting direction highlights linked method family");

  const matrix = buildGapMatrix({
    domainSlug: "remote-sensing-image-segmentation",
    directions: dirs,
    papers,
    tree: dTree,
  });
  assert.ok(
    matrix.opportunities.some((o) => o.cell.rowId === "d1" && o.cell.colId === "mamba-ssm" && o.cell.count === 0),
    "Gap matrix should surface high-growth Direction x high-growth Method white space",
  );
});
