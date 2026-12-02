import type { AtlasData, Direction, Paper, Relation } from "../lib/types";
export function performanceFixture(): AtlasData {
  const domainId = "browser-perf-only";
  const directions: Direction[] = [];
  for (let i = 0; i < 12; i++) {
    const id = "root-" + i,
      color = [
        "#58c7eb",
        "#ab96ee",
        "#4cd1b5",
        "#e6a37d",
        "#ea91b5",
        "#8ab5f5",
      ][i % 6];
    directions.push({
      id,
      name: "Fixture family " + i,
      domainId,
      parentId: null,
      slug: id,
      sortOrder: i,
      color,
    });
    for (let j = 0; j < 19; j++) {
      const sub = id + "-" + j;
      directions.push({
        id: sub,
        name: "Fixture topic " + i + "." + j,
        domainId,
        parentId: id,
        slug: sub,
        sortOrder: j,
        color,
      });
    }
  }
  const papers: Paper[] = Array.from({ length: 4800 }, (_, i) => {
    const year = 2000 + (i % 25),
      id = "perf-" + i,
      shortTitle = "Perf publication " + String(i).padStart(5, "0");
    const first = "root-" + (i % 12) + "-" + (Math.floor(i / 12) % 19),
      other = "root-" + ((i + 3) % 12) + "-" + (i % 19);
    return {
      id,
      domainId,
      title: shortTitle + " [synthetic browser performance fixture]",
      shortTitle,
      authors: ["Synthetic fixture"],
      publicationYear: year,
      publicationDate:
        year +
        "-" +
        String(1 + (Math.floor(i / 25) % 12)).padStart(2, "0") +
        "-15",
      preprintDate: null,
      updatedAt: "2026-01-01",
      venue: "Fixture venue " + (i % 13),
      doi: null,
      url: null,
      keywords: ["synthetic"],
      directionIds: i % 5 === 0 ? [first, other] : [first],
      methodIds: ["m" + (i % 9)],
      datasetIds: [],
      tagIds: [],
    };
  });
  const relations: Relation[] = papers.flatMap((p, i) =>
    [1, 137].map((offset, j) => ({
      id: p.id + "-r" + j,
      sourcePaperId: p.id,
      targetPaperId: papers[(i + offset) % papers.length].id,
      relationType: j ? "RELATED_TO" : "CITES",
      verificationStatus: "PENDING",
    })),
  );
  return {
    domainId,
    domains: [
      {
        id: domainId,
        name: "Browser performance fixture",
        slug: "performance",
      },
    ],
    directions,
    papers,
    relations,
    methods: Array.from({ length: 9 }, (_, i) => ({
      id: "m" + i,
      name: "Fixture method " + i,
    })),
    datasets: [],
    benchmarks: [],
    ideas: [],
    collections: [],
    notes: [],
    tags: [],
    imports: [],
    snapshots: [],
  };
}
