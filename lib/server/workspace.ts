import { Prisma } from "@prisma/client";
import { db } from "@/lib/database/client";
import { Fields, fail, ids, object, slugify, str } from "./http";
import {
  Entity,
  isEntity,
  models,
  scalarFields,
  validatePaper,
  validateRelation,
} from "./validation";
import { removeFromEditions } from "./publishing";

type Tx = Prisma.TransactionClient;
type RecordRow = Fields & {
  id: string;
  ownerId: string;
  domainId?: string;
  parentId?: string | null;
};
// Runtime dispatch is limited to the fixed entity map and validated scalar/join arguments below.
type Delegate = {
  findFirst(args: { where: Fields }): Promise<RecordRow | null>;
  count(args: { where: Fields }): Promise<number>;
  create(args: { data: Fields }): Promise<RecordRow>;
  update(args: { where: Fields; data: Fields }): Promise<RecordRow>;
  delete(args: { where: Fields }): Promise<RecordRow>;
};
function table(tx: Tx, entity: Entity) {
  return tx[models[entity]] as unknown as Delegate;
}
async function owned(
  tx: Tx,
  ownerId: string,
  entity: Entity,
  id: unknown,
  domainId?: string,
) {
  const row = await table(tx, entity).findFirst({
    where: {
      ownerId,
      id: str(id, entity + " ID", 180),
      ...(domainId ? { domainId } : {}),
    },
  });
  return row || fail(404, "Record unavailable.");
}
async function ownedIds(
  tx: Tx,
  ownerId: string,
  entity: Entity,
  selection: unknown,
  domainId?: string,
) {
  const list = ids(selection);
  if (
    list.length &&
    (await table(tx, entity).count({
      where: { ownerId, id: { in: list }, ...(domainId ? { domainId } : {}) },
    })) !== list.length
  )
    fail(404, "A linked record is unavailable.");
  return list;
}
async function checkParent(
  tx: Tx,
  ownerId: string,
  domainId: string,
  movingId: string | undefined,
  parentId: unknown,
) {
  if (!parentId) return;
  const seen = new Set<string>(movingId ? [movingId] : []);
  let next = String(parentId);
  while (next) {
    if (seen.has(next)) fail(400, "A direction cannot be its own ancestor.");
    seen.add(next);
    const parent = await owned(tx, ownerId, "directions", next, domainId);
    next = parent.parentId || "";
  }
}
const connect = (keys: string[]) => keys.map((id) => ({ id }));
function linkUsage(input: unknown, id: string, existing?: string | null) {
  const value = input && typeof input === "object" && !Array.isArray(input)
    ? (input as Fields)[id]
    : undefined;
  return typeof value === "string" ? (value.trim() ? str(value, "dataset usage", 3000) : null) : existing;
}

async function relatedData(
  tx: Tx,
  ownerId: string,
  entity: Entity,
  domainId: string | undefined,
  input: Fields,
  recordId?: string,
) {
  const create = !recordId;
  const result: Fields = {};
  const links: Partial<Record<Entity, [string, Entity, string][]>> = {
    ideas: [
      ["paperIds", "papers", "papers"],
      ["directionIds", "directions", "directions"],
      ["methodIds", "methods", "methods"],
      ["datasetIds", "datasets", "datasets"],
      ["benchmarkIds", "benchmarks", "benchmarks"],
    ],
    benchmarks: [
      ["paperIds", "papers", "papers"],
      ["datasetIds", "datasets", "datasets"],
    ],
    papers: [
      ["tagIds", "tags", "tags"],
      ["benchmarkIds", "benchmarks", "benchmarks"],
    ],
    collections: [["paperIds", "papers", "papers"]],
    tags: [["paperIds", "papers", "papers"]],
  };
  for (const [key, target, relation] of links[entity] || []) {
    if (key in input) {
      const list = await ownedIds(
        tx,
        ownerId,
        target,
        input[key],
        target === "tags" ? undefined : domainId,
      );
      result[relation] = { [create ? "connect" : "set"]: connect(list) };
    }
  }
  if (entity === "papers") {
    const joins: [string, Entity, string, string][] = [
      ["directionIds", "directions", "directions", "directionId"],
      ["methodIds", "methods", "methods", "methodId"],
      ["datasetIds", "datasets", "datasets", "datasetId"],
    ];
    for (const [key, target, relation, fk] of joins)
      if (key in input) {
        const list = await ownedIds(tx, ownerId, target, input[key], domainId);
        const assignments = target === "directions" && recordId
          ? await tx.paperDirection.findMany({
              where: { paperId: recordId },
              select: { directionId: true, classificationSource: true, confirmed: true, relevance: true },
            })
          : [];
        const classifications = new Map(assignments.map(({ directionId, ...data }) => [directionId, data]));
        const datasetLinks = target === "datasets" && recordId
          ? await tx.paperDataset.findMany({ where: { paperId: recordId }, select: { datasetId: true, usage: true } })
          : [];
        const datasetUsage = new Map(datasetLinks.map(({ datasetId, usage }) => [datasetId, usage]));
        const rows = list.map((id) => ({
          [fk]: id,
          ...(target === "directions"
            ? classifications.get(id) ?? { classificationSource: "MANUAL", confirmed: true }
            : {}),
          ...(target === "datasets"
            ? { usage: linkUsage(input.datasetUsage, id, datasetUsage.get(id)) }
            : {}),
        }));
        result[relation] = {
          ...(create ? {} : { deleteMany: {} }),
          create: rows,
        };
      }
  }
  if (entity === "datasets" && "paperIds" in input) {
    const list = await ownedIds(
      tx,
      ownerId,
      "papers",
      input.paperIds,
      domainId,
    );
    const existing = recordId
      ? await tx.paperDataset.findMany({ where: { datasetId: recordId }, select: { paperId: true, usage: true } })
      : [];
    const usageByPaper = new Map(existing.map(({ paperId, usage }) => [paperId, usage]));
    result.papers = {
      ...(create ? {} : { deleteMany: {} }),
      create: list.map((paperId) => ({ paperId, usage: linkUsage(input.paperUsage, paperId, usageByPaper.get(paperId)) })),
    };
  }
  return result;
}
async function syncAuthorship(
  tx: Tx,
  ownerId: string,
  paperId: string,
  scalar: Fields,
) {
  if ("authors" in scalar) {
    const authors = scalar.authors as string[];
    if (authors.length)
      await tx.author.createMany({
        data: authors.map((name) => ({ ownerId, name })),
        skipDuplicates: true,
      });
    const records = await tx.author.findMany({
      where: { ownerId, name: { in: authors } },
      select: { id: true },
    });
    await tx.paper.update({
      where: { id: paperId, ownerId },
      data: { authorRecords: { set: records } },
    });
  }
  if ("venue" in scalar) {
    const name = scalar.venue as string | null;
    const venue = name
      ? await tx.publicationVenue.upsert({
          where: { ownerId_name: { ownerId, name } },
          create: { ownerId, name },
          update: {},
        })
      : null;
    await tx.paper.update({
      where: { id: paperId, ownerId },
      data: { venueId: venue?.id || null },
    });
  }
}
async function splitOrMerge(
  tx: Tx,
  ownerId: string,
  from: RecordRow,
  action: string,
  input: Fields,
) {
  const domainId = from.domainId!;
  if (action === "split") {
    const name = str(input.name, "new direction name");
    const paperIds = await ownedIds(
      tx,
      ownerId,
      "papers",
      input.paperIds ?? [],
      domainId,
    );
    const assignments = await tx.paperDirection.findMany({
      where: { directionId: from.id, paperId: { in: paperIds } },
    });
    if (assignments.length !== paperIds.length)
      fail(400, "Move papers that belong to the source direction.");
    const created = await tx.direction.create({
      data: {
        ownerId,
        domainId,
        parentId: from.parentId,
        name,
        color: from.color as string,
        slug: slugify(name),
      },
    });
    await tx.paperDirection.updateMany({
      where: { directionId: from.id, paperId: { in: paperIds } },
      data: {
        directionId: created.id,
        confirmed: true,
        classificationSource: "MANUAL",
      },
    });
    return created;
  }
  const target = await owned(
    tx,
    ownerId,
    "directions",
    input.targetId,
    domainId,
  );
  await checkParent(tx, ownerId, domainId, from.id, target.id);
  const links = await tx.paperDirection.findMany({
    where: { directionId: from.id },
  });
  if (links.length)
    await tx.paperDirection.createMany({
      data: links.map((x) => ({ ...x, directionId: target.id })),
      skipDuplicates: true,
    });
  const ideas = await tx.idea.findMany({
    where: { ownerId, directions: { some: { id: from.id } } },
    select: { id: true },
  });
  for (const idea of ideas)
    await tx.idea.update({
      where: { id: idea.id, ownerId },
      data: { directions: { connect: { id: target.id } } },
    });
  await tx.direction.updateMany({
    where: { parentId: from.id, ownerId },
    data: { parentId: target.id },
  });
  await removeFromEditions(tx, ownerId, domainId, "directions", from.id);
  await tx.direction.delete({ where: { id: from.id, ownerId } });
  return target;
}
async function batchPapers(
  tx: Tx,
  ownerId: string,
  input: Fields,
  action: string,
) {
  const paperIds = await ownedIds(tx, ownerId, "papers", input.paperIds);
  if (!paperIds.length) fail(400, "Select at least one paper.");
  if (action === "tag") {
    const tagIds = await ownedIds(tx, ownerId, "tags", input.tagIds);
    for (const id of tagIds)
      await tx.tag.update({
        where: { ownerId, id },
        data: { papers: { connect: connect(paperIds) } },
      });
  } else {
    const sample = await owned(tx, ownerId, "papers", paperIds[0]);
    await ownedIds(tx, ownerId, "papers", paperIds, sample.domainId);
    const directionIds = await ownedIds(
      tx,
      ownerId,
      "directions",
      input.directionIds,
      sample.domainId,
    );
    if (paperIds.length * directionIds.length > 50000)
      fail(400, "Use a smaller classification batch.");
    await tx.paperDirection.createMany({
      data: paperIds.flatMap((paperId) =>
        directionIds.map((directionId) => ({
          paperId,
          directionId,
          classificationSource: "MANUAL",
          confirmed: true,
        })),
      ),
      skipDuplicates: true,
    });
    await tx.paperDirection.updateMany({
      where: { paperId: { in: paperIds }, directionId: { in: directionIds } },
      data: { confirmed: true },
    });
  }
  return { id: paperIds[0], count: paperIds.length };
}
export async function mutate(
  ownerId: string,
  params: Fields,
  auditDetails?: Prisma.InputJsonValue,
) {
  const name = str(params.entity, "entity"),
    action = str(params.action, "action");
  if (!isEntity(name)) fail(400, "Unknown entity.");
  const entity = name,
    input = object(params.data ?? {});
  return db.$transaction(
    async (tx) => {
      let result: Fields;
      if (entity === "papers" && ["classify", "tag"].includes(action))
        result = await batchPapers(tx, ownerId, input, action);
      else {
        const create = action === "create";
        const old = create ? null : await owned(tx, ownerId, entity, params.id);
        if (
          params.ifUnmodifiedSince &&
          old?.updatedAt instanceof Date &&
          old.updatedAt.toISOString() !== params.ifUnmodifiedSince
        )
          fail(409, "This record changed. Refresh it before saving.");
        const scoped = [
          "directions",
          "papers",
          "methods",
          "datasets",
          "benchmarks",
        ].includes(entity);
        let domainId =
          old?.domainId ||
          (scoped || entity === "ideas"
            ? input.domainId
              ? str(input.domainId, "domain")
              : undefined
            : undefined);
        if (
          old &&
          input.domainId &&
          old.domainId &&
          input.domainId !== old.domainId
        )
          fail(400, "Linked records belong to their original domain.");
        if (domainId) await owned(tx, ownerId, "domains", domainId);
        if (scoped && !domainId) fail(400, "Select a domain.");
        if (entity === "relations" && old)
          domainId = (await owned(tx, ownerId, "papers", old.sourcePaperId))
            .domainId;
        if (
          entity === "directions" &&
          old &&
          ["merge", "split"].includes(action)
        )
          result = await splitOrMerge(tx, ownerId, old, action, input);
        else if (action === "delete" && old) {
          if (
            domainId &&
            (entity === "papers" ||
              entity === "directions" ||
              entity === "methods" ||
              entity === "relations")
          )
            await removeFromEditions(tx, ownerId, domainId, entity, old.id);
          result = await table(tx, entity).delete({
            where: { id: old.id, ownerId },
          });
        } else {
          if (!create && action !== "update")
            fail(400, "Unknown workspace action.");
          const scalar = scalarFields(entity, input, create);
          if (entity === "directions")
            await checkParent(tx, ownerId, domainId!, old?.id, scalar.parentId);
          if (entity === "notes" && scalar.paperId)
            await owned(tx, ownerId, "papers", scalar.paperId);
          if (entity === "papers") {
            if (create && !scalar.metadataSource)
              scalar.metadataSource =
                scalar.url ||
                (scalar.doi ? "https://doi.org/" + scalar.doi : "Manual entry");
            const bibliographicEdit = Object.keys(scalar).some(
              (k) => k !== "verificationStatus",
            );
            if (old && bibliographicEdit && !("verificationStatus" in scalar))
              scalar.verificationStatus = "PENDING";
            validatePaper({ ...old, ...scalar });
            if ("verificationStatus" in scalar)
              scalar.metadataVerifiedAt =
                scalar.verificationStatus === "VERIFIED" ? new Date() : null;
            if (create || "title" in scalar) {
              const clash = await tx.paper.findFirst({
                where: {
                  ownerId,
                  title: { equals: String(scalar.title), mode: "insensitive" },
                  ...(old ? { id: { not: old.id } } : {}),
                },
                select: { id: true },
              });
              if (clash) fail(409, "A paper with this title already exists.");
            }
          }
          if (entity === "relations") {
            const record = { ...old, ...scalar };
            validateRelation(record);
            const source = await owned(
              tx,
              ownerId,
              "papers",
              record.sourcePaperId,
            );
            await owned(
              tx,
              ownerId,
              "papers",
              record.targetPaperId,
              source.domainId,
            );
            // Rechecking or changing a published edge requires an explicit new publication.
            if (old?.visibility === "PUBLIC" && domainId)
              await removeFromEditions(
                tx,
                ownerId,
                domainId,
                "relations",
                old.id,
              );
          }
          const links = await relatedData(
            tx,
            ownerId,
            entity,
            domainId,
            input,
            old?.id,
          );
          const data = {
            ...scalar,
            ...links,
            ...(domainId && (scoped || entity === "ideas") ? { domainId } : {}),
          };
          result = create
            ? await table(tx, entity).create({ data: { ownerId, ...data } })
            : await table(tx, entity).update({
                where: { id: old!.id, ownerId },
                data,
              });
          if (entity === "papers")
            await syncAuthorship(tx, ownerId, String(result.id), scalar);
        }
      }
      const id = String(result.id);
      await tx.auditLog.create({
        data: {
          ownerId,
          action,
          entityType: entity,
          entityId: id,
          details: auditDetails,
        },
      });
      return { ok: true, id, record: result };
    },
    { isolationLevel: "Serializable", timeout: 30000 },
  );
}
