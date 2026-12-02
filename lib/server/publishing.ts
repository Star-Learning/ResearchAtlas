import { Prisma } from "@prisma/client";
import { db } from "@/lib/database/client";
import { Fields, fail, ids, str, slugify } from "./http";

type Tx = Prisma.TransactionClient;
const paperFields = {
  id: true,
  domainId: true,
  title: true,
  shortTitle: true,
  abstract: true,
  authors: true,
  publicationYear: true,
  publicationDate: true,
  preprintDate: true,
  venue: true,
  doi: true,
  arxivId: true,
  openAlexId: true,
  semanticScholarId: true,
  url: true,
  pdfUrl: true,
  codeUrl: true,
  keywords: true,
  paperType: true,
  citationCount: true,
  verificationStatus: true,
  metadataVerifiedAt: true,
  updatedAt: true,
} as const;
export async function buildPublicPayload(
  tx: Tx,
  ownerId: string,
  domainId: string,
  slug: string,
  input: Fields,
) {
  const paperIds = ids(input.paperIds ?? []),
    directionIds = ids(input.directionIds ?? []),
    relationIds = ids(input.relationIds ?? []),
    methodIds = ids(input.methodIds ?? []);
  const domain = await tx.domain.findFirst({
    where: { ownerId, id: domainId },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      color: true,
      icon: true,
    },
  });
  if (!domain) fail(404, "Domain unavailable.");
  const [papers, directions, methods, relations] = await Promise.all([
    tx.paper.findMany({
      where: { ownerId, domainId, id: { in: paperIds } },
      select: {
        ...paperFields,
        directions: {
          where: { directionId: { in: directionIds } },
          select: { directionId: true },
        },
        methods: {
          where: { methodId: { in: methodIds } },
          select: { methodId: true },
        },
      },
      orderBy: [
        { publicationYear: { sort: "desc", nulls: "last" } },
        { id: "asc" },
      ],
    }),
    tx.direction.findMany({
      where: { ownerId, domainId, id: { in: directionIds } },
      select: {
        id: true,
        domainId: true,
        parentId: true,
        name: true,
        slug: true,
        color: true,
        description: true,
        sortOrder: true,
      },
      orderBy: { sortOrder: "asc" },
    }),
    tx.method.findMany({
      where: { ownerId, domainId, id: { in: methodIds } },
      select: { id: true, domainId: true, name: true, category: true },
    }),
    tx.paperRelation.findMany({
      where: {
        ownerId,
        id: { in: relationIds },
        sourcePaperId: { in: paperIds },
        targetPaperId: { in: paperIds },
        verificationStatus: "VERIFIED",
        evidence: { not: null },
        evidenceSource: { not: null },
      },
      select: {
        id: true,
        sourcePaperId: true,
        targetPaperId: true,
        relationType: true,
        verificationStatus: true,
      },
    }),
  ]);
  if (
    papers.length !== paperIds.length ||
    directions.length !== directionIds.length ||
    methods.length !== methodIds.length
  )
    fail(404, "A selected record is unavailable in this domain.");
  if (relations.length !== relationIds.length)
    fail(
      400,
      "Select verified relations with evidence and both endpoints in the selection.",
    );
  const selected = new Set(directionIds);
  return {
    name: input.name ? str(input.name, "publication name") : domain.name,
    slug,
    domainId,
    domains: [domain],
    user: null,
    papers: papers.map(({ directions, methods, ...p }) => ({
      ...p,
      metadataSource: p.url || (p.doi ? "https://doi.org/" + p.doi : null),
      directionIds: directions.map((d) => d.directionId),
      methodIds: methods.map((m) => m.methodId),
      datasetIds: [],
      tagIds: [],
      visibility: "PUBLIC",
    })),
    directions: directions.map((d) => ({
      ...d,
      parentId: d.parentId && selected.has(d.parentId) ? d.parentId : null,
    })),
    relations,
    methods,
    datasets: [],
    benchmarks: [],
    ideas: [],
    notes: [],
    collections: [],
    tags: [],
    imports: [],
    snapshots: [],
  };
}
type Payload = Awaited<ReturnType<typeof buildPublicPayload>>;
export async function getPublicAtlas(slug: string) {
  const record = await db.publicationSnapshot.findFirst({
    where: { slug, active: true },
    select: { payload: true, version: true, updatedAt: true },
  });
  if (!record) return null;
  return {
    ...(record.payload as unknown as Payload),
    version: record.version,
    publishedAt: record.updatedAt.toISOString(),
  };
}
// Recalculate live visibility from the union of active editions. A paper can be in several atlases.
async function syncVisibility(tx: Tx, ownerId: string, domainId: string) {
  const snapshots = await tx.publicationSnapshot.findMany({
    where: { ownerId, domainId, active: true },
    select: { payload: true },
  });
  const paperIds = new Set<string>(),
    directionIds = new Set<string>(),
    relationIds = new Set<string>();
  for (const { payload } of snapshots) {
    const data = payload as unknown as Payload;
    for (const p of data.papers) paperIds.add(p.id);
    for (const d of data.directions) directionIds.add(d.id);
    for (const r of data.relations) relationIds.add(r.id);
  }
  const scope = { ownerId, domainId };
  await tx.paper.updateMany({
    where: { ...scope, visibility: "PUBLIC", id: { notIn: [...paperIds] } },
    data: { visibility: "UNPUBLISHED" },
  });
  await tx.paper.updateMany({
    where: {
      ...scope,
      id: { in: [...paperIds] },
      visibility: { not: "PUBLIC" },
    },
    data: { visibility: "PUBLIC" },
  });
  await tx.direction.updateMany({
    where: { ...scope, visibility: "PUBLIC", id: { notIn: [...directionIds] } },
    data: { visibility: "UNPUBLISHED" },
  });
  await tx.direction.updateMany({
    where: {
      ...scope,
      id: { in: [...directionIds] },
      visibility: { not: "PUBLIC" },
    },
    data: { visibility: "PUBLIC" },
  });
  const rs = { ownerId, sourcePaper: { domainId } };
  await tx.paperRelation.updateMany({
    where: { ...rs, visibility: "PUBLIC", id: { notIn: [...relationIds] } },
    data: { visibility: "UNPUBLISHED" },
  });
  await tx.paperRelation.updateMany({
    where: {
      ...rs,
      id: { in: [...relationIds] },
      visibility: { not: "PUBLIC" },
    },
    data: { visibility: "PUBLIC" },
  });
  await tx.domain.update({
    where: { id: domainId, ownerId },
    data: { visibility: snapshots.length ? "PUBLIC" : "UNPUBLISHED" },
  });
}
export async function publish(ownerId: string, input: Fields) {
  const action = str(input.action, "action");
  const slug = str(input.slug, "slug", 100);
  if (slug !== slugify(slug)) fail(400, "Use a lowercase, URL-friendly slug.");
  if (!["preview", "publish", "unpublish"].includes(action))
    fail(400, "Invalid publication action.");
  return db.$transaction(
    async (tx) => {
      const old = await tx.publicationSnapshot.findUnique({
        where: { slug },
        select: { id: true, ownerId: true, domainId: true, version: true },
      });
      if (
        old &&
        (old.ownerId !== ownerId ||
          (input.domainId && input.domainId !== old.domainId))
      )
        fail(409, "This publication URL is unavailable.");
      if (action === "unpublish") {
        if (!old) fail(404, "Publication unavailable.");
        await tx.publicationSnapshot.update({
          where: { id: old.id, ownerId },
          data: { active: false },
        });
        await syncVisibility(tx, ownerId, old.domainId);
        await tx.auditLog.create({
          data: {
            ownerId,
            action: "unpublish",
            entityType: "snapshot",
            entityId: old.id,
          },
        });
        return { ok: true, active: false, slug };
      }
      const domainId = str(input.domainId, "domain");
      const data = await buildPublicPayload(tx, ownerId, domainId, slug, input),
        version = (old?.version || 0) + 1;
      if (action === "preview") return { ...data, version, preview: true };
      const payload = JSON.parse(JSON.stringify(data)) as Prisma.InputJsonValue;
      const result = old
        ? await tx.publicationSnapshot.update({
            where: { id: old.id, ownerId },
            data: { active: true, version, payload },
          })
        : await tx.publicationSnapshot.create({
            data: { ownerId, domainId, slug, version, payload },
          });
      await syncVisibility(tx, ownerId, domainId);
      await tx.auditLog.create({
        data: {
          ownerId,
          action: "publish",
          entityType: "snapshot",
          entityId: result.id,
          details: { version },
        },
      });
      return { id: result.id, slug, version, active: true, ok: true };
    },
    { isolationLevel: "Serializable", timeout: 30000 },
  );
}

// Explicit withdrawal/deletion also removes references from every edition holding the record.
export async function removeFromEditions(
  tx: Tx,
  ownerId: string,
  domainId: string,
  entity: "papers" | "directions" | "relations" | "methods",
  id: string,
) {
  const editions = await tx.publicationSnapshot.findMany({
    where: { ownerId, domainId, active: true },
  });
  for (const edition of editions) {
    const data = edition.payload as unknown as Payload;
    if (!data[entity].some((x) => x.id === id)) continue;
    if (entity === "papers") {
      data.papers = data.papers.filter((x) => x.id !== id);
      data.relations = data.relations.filter(
        (x) => x.sourcePaperId !== id && x.targetPaperId !== id,
      );
    }
    if (entity === "directions") {
      data.directions = data.directions
        .filter((x) => x.id !== id)
        .map((x) => ({
          ...x,
          parentId: x.parentId === id ? null : x.parentId,
        }));
      data.papers = data.papers.map((p) => ({
        ...p,
        directionIds: p.directionIds.filter((x) => x !== id),
      }));
    }
    if (entity === "methods") {
      data.methods = data.methods.filter((x) => x.id !== id);
      data.papers = data.papers.map((p) => ({
        ...p,
        methodIds: p.methodIds.filter((x) => x !== id),
      }));
    }
    if (entity === "relations")
      data.relations = data.relations.filter((x) => x.id !== id);
    await tx.publicationSnapshot.update({
      where: { id: edition.id, ownerId },
      data: {
        version: { increment: 1 },
        payload: JSON.parse(JSON.stringify(data)),
      },
    });
  }
  if (editions.length) await syncVisibility(tx, ownerId, domainId);
}
