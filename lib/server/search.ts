import { Prisma } from "@prisma/client";
import { db } from "@/lib/database/client";
import { fail } from "./http";
import { flatPaper, paperInclude } from "./atlas";

export function paperConditions(ownerId: string, p: URLSearchParams) {
  const conditions = [Prisma.sql`p."ownerId" = ${ownerId}`];
  for (const field of ["domainId", "id", "venue"] as const) {
    const v = p.get(field);
    if (v)
      conditions.push(
        Prisma.sql`${field === "domainId" ? Prisma.sql`p."domainId"` : field === "id" ? Prisma.sql`p.id` : Prisma.sql`p.venue`} = ${v}`,
      );
  }
  const selected = p.get("ids");
  if (selected !== null) {
    const list = selected.split(",").filter(Boolean);
    conditions.push(
      list.length
        ? Prisma.sql`p.id IN (${Prisma.join(list)})`
        : Prisma.sql`FALSE`,
    );
  }
  const direction = p.get("directionId"),
    tag = p.get("tagId"),
    method = p.get("methodId");
  if (direction)
    conditions.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "PaperDirection" d WHERE d."paperId"=p.id AND d."directionId"=${direction})`,
    );
  if (tag)
    conditions.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "_PaperTags" t WHERE t."A"=p.id AND t."B"=${tag})`,
    );
  if (method)
    conditions.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "PaperMethod" m WHERE m."paperId"=p.id AND m."methodId"=${method})`,
    );
  const term = (p.get("q") || "").trim().slice(0, 250);
  if (term)
    conditions.push(Prisma.sql`(
    to_tsvector('simple',coalesce(p.title,'') || ' ' || coalesce(p.abstract,'')) @@ plainto_tsquery('simple',${term}) OR
    p.id IN (SELECT "paperId" FROM "PaperFullText" WHERE to_tsvector('simple',"content") @@ plainto_tsquery('simple',${term})) OR
    position(lower(${term}) in lower(concat_ws(' ',p.title,p."shortTitle",p.doi,p.venue,p.abstract,array_to_string(p.authors,' '),array_to_string(p.keywords,' ')))) > 0)`);
  return Prisma.join(conditions, " AND ");
}
export async function searchPapers(
  ownerId: string,
  p: URLSearchParams,
  tx: Prisma.TransactionClient = db,
) {
  const page = Number(p.get("page") || 1),
    pageSize = Number(p.get("pageSize") || 30);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 1000000 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 200
  )
    fail(400, "Invalid pagination.");
  const where = paperConditions(ownerId, p);
  const sort = p.get("sort") || "newest";
  const orderBy =
    sort === "citations"
      ? Prisma.sql`p."citationCount" DESC NULLS LAST, p."publicationYear" DESC NULLS LAST, p.id`
      : sort === "oldest"
        ? Prisma.sql`p."publicationYear" ASC NULLS LAST, p.id`
        : sort === "title"
          ? Prisma.sql`lower(p.title) ASC, p.id`
          : Prisma.sql`p."publicationYear" DESC NULLS LAST, p.id`;
  const [count, ids] = await Promise.all([
    tx.$queryRaw<
      { total: number }[]
    >`SELECT count(*)::int AS total FROM "Paper" p WHERE ${where}`,
    tx.$queryRaw<
      { id: string }[]
    >`SELECT p.id FROM "Paper" p WHERE ${where} ORDER BY ${orderBy} LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ]);
  const records = await tx.paper.findMany({
    where: { ownerId, id: { in: ids.map((p) => p.id) } },
    include: paperInclude,
  });
  const byId = new Map(records.map((row) => [row.id, flatPaper(row)]));
  return {
    total: count[0].total,
    page,
    pageSize,
    papers: ids.flatMap((row) => byId.get(row.id) ?? []),
  };
}
