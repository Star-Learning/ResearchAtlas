import { db } from "@/lib/database/client";
import { Prisma } from "@prisma/client";
import { fail } from "./http";

const idOnly = { select: { id: true } } as const;
export const paperInclude = {
  directions: {
    select: {
      directionId: true,
      classificationSource: true,
      confirmed: true,
      relevance: true,
    },
  },
  methods: { select: { methodId: true } },
  datasets: { select: { datasetId: true, usage: true } },
  tags: idOnly,
  benchmarks: idOnly,
} as const;
type JoinedPaper = Prisma.PaperGetPayload<{ include: typeof paperInclude }>;
export function flatPaper(p: JoinedPaper) {
  const {
    ownerId: _,
    venueId: __,
    directions,
    methods,
    datasets,
    tags,
    benchmarks,
    ...paper
  } = p;
  return {
    ...paper,
    directionIds: directions.map((x) => x.directionId),
    classifications: directions,
    methodIds: methods.map((x) => x.methodId),
    datasetIds: datasets.map((x) => x.datasetId),
    datasetUsage: datasets,
    tagIds: tags.map((x) => x.id),
    benchmarkIds: benchmarks.map((x) => x.id),
  };
}
type Owner = { id: string; name: string; email: string };
export async function atlasFor(user: Owner, selected?: string | null) {
  const ownerId = user.id;
  const domains = await db.domain.findMany({
    where: { ownerId },
    orderBy: { createdAt: "asc" },
  });
  if (selected && !domains.some((x) => x.id === selected))
    fail(404, "Domain unavailable.");
  const domainId = selected || domains[0]?.id || "";
  const scope = { ownerId, domainId };
  const [
    directions,
    papers,
    methods,
    relations,
    datasets,
    benchmarks,
    notes,
    ideas,
    collections,
    tags,
    snapshots,
    imports,
  ] = await Promise.all([
    db.direction.findMany({
      where: scope,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    db.paper.findMany({
      where: scope,
      include: paperInclude,
      orderBy: [
        { publicationYear: { sort: "desc", nulls: "last" } },
        { title: "asc" },
      ],
    }),
    db.method.findMany({ where: scope, orderBy: { name: "asc" } }),
    db.paperRelation.findMany({
      where: { ownerId, sourcePaper: { domainId }, targetPaper: { domainId } },
    }),
    db.dataset.findMany({
      where: scope,
      include: { papers: { select: { paperId: true, usage: true } } },
      orderBy: { name: "asc" },
    }),
    db.benchmark.findMany({
      where: scope,
      include: { papers: idOnly, datasets: idOnly },
      orderBy: { name: "asc" },
    }),
    db.note.findMany({
      where: { ownerId, OR: [{ paperId: null }, { paper: { domainId } }] },
      orderBy: { updatedAt: "desc" },
    }),
    db.idea.findMany({
      where: { ownerId, OR: [{ domainId: null }, { domainId }] },
      include: {
        papers: idOnly,
        directions: idOnly,
        methods: idOnly,
        datasets: idOnly,
        benchmarks: idOnly,
      },
      orderBy: { updatedAt: "desc" },
    }),
    db.collection.findMany({
      where: { ownerId },
      include: { papers: idOnly },
      orderBy: { name: "asc" },
    }),
    db.tag.findMany({ where: { ownerId }, orderBy: { name: "asc" } }),
    db.publicationSnapshot.findMany({
      where: scope,
      select: {
        id: true,
        domainId: true,
        slug: true,
        version: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
    db.importJob.findMany({
      where: { ownerId },
      select: { id: true, source: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);
  return {
    user,
    domainId,
    domains,
    directions,
    papers: papers.map(flatPaper),
    methods,
    relations,
    datasets: datasets.map(({ papers, ...d }) => ({
      ...d,
      paperIds: papers.map((x) => x.paperId),
      paperUsage: papers,
    })),
    benchmarks: benchmarks.map(({ papers, datasets, ...b }) => ({
      ...b,
      paperIds: papers.map((x) => x.id),
      datasetIds: datasets.map((x) => x.id),
    })),
    ideas: ideas.map(
      ({ papers, directions, methods, datasets, benchmarks, ...i }) => ({
        ...i,
        paperIds: papers.map((x) => x.id),
        directionIds: directions.map((x) => x.id),
        methodIds: methods.map((x) => x.id),
        datasetIds: datasets.map((x) => x.id),
        benchmarkIds: benchmarks.map((x) => x.id),
      }),
    ),
    collections: collections.map(({ papers, ...c }) => ({
      ...c,
      paperIds: papers.map((x) => x.id),
    })),
    notes,
    tags,
    snapshots,
    imports,
  };
}
