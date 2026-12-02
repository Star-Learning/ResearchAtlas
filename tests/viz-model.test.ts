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
