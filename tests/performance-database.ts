import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { db } from "../lib/database/client";
import { searchPapers } from "../lib/server/search";

const fixture = randomUUID(),
  domain = fixture + "-domain";
const sizes = { papers: 6000, directions: 240, relations: 18000, indexedBodies: 1600 };
const samples: {
  name: string;
  runs: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
}[] = [];
async function observe(name: string, work: () => Promise<void>) {
  await work();
  const ms: number[] = [];
  for (let i = 0; i < 12; i++) {
    const start = performance.now();
    await work();
    ms.push(performance.now() - start);
  }
  ms.sort((a, b) => a - b);
  const percentile = (q: number) =>
    Number(ms[Math.ceil(ms.length * q) - 1].toFixed(2));
  samples.push({
    name,
    runs: ms.length,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    maxMs: percentile(1),
  });
}
class RollbackFixture extends Error {}
async function run() {
  const start = performance.now();
  try {
    await db.$transaction(
      async (tx) => {
        await tx.user.create({
          data: {
            id: fixture,
            email: fixture + "@performance.invalid",
            name: "Uncommitted performance fixture",
            passwordHash: "disabled",
          },
        });
        await tx.domain.create({
          data: {
            id: domain,
            ownerId: fixture,
            name: "Synthetic load test",
            slug: "synthetic",
          },
        });
        await tx.$executeRaw`INSERT INTO "Direction" (id,"ownerId","domainId",name,slug,"updatedAt")
        SELECT ${fixture} || '-d-' || n,${fixture},${domain}, 'Synthetic direction ' || n, 'direction-' || n, now() FROM generate_series(0,239) AS n`;
        await tx.$executeRaw`INSERT INTO "Paper" (id,"ownerId","domainId",title,abstract,authors,keywords,venue,"publicationYear","metadataSource","updatedAt")
        SELECT ${fixture} || '-p-' || n,${fixture},${domain}, 'Synthetic paper ' || n,'Synthetic load test topic ' || n%50,
        ARRAY['Synthetic author ' || n%150],ARRAY['Topic' || n%50], 'Test venue ' || n%25,1995+n%30,'Rollback-only performance fixture',now() FROM generate_series(0,5999) AS n`;
        await tx.$executeRaw`INSERT INTO "PaperFullText" ("paperId",content)
        SELECT ${fixture} || '-p-' || n, repeat('Synthetic stress corpus phrase for raster segmentation across multispectral channels. ', 22)
        || CASE WHEN n = 1599 THEN 'Coldwater calibration term' ELSE 'Synthetic marker ' || n END
        FROM generate_series(0,1599) AS n`;
        await tx.$executeRaw`INSERT INTO "PaperDirection" ("paperId","directionId")
        SELECT ${fixture} || '-p-' || n,${fixture} || '-d-' || n%240 FROM generate_series(0,5999) AS n`;
        await tx.$executeRaw`INSERT INTO "PaperRelation" (id,"ownerId","sourcePaperId","targetPaperId","relationType","updatedAt")
        SELECT ${fixture} || '-r-' || n || '-' || d,${fixture},${fixture} || '-p-' || n,${fixture} || '-p-' || (n+d)%6000,
        'RELATED_TO'::"RelationType",now() FROM generate_series(0,5999) AS n CROSS JOIN generate_series(1,3) AS d`;
        const read = async (q: Record<string, string>, size: number) => {
          const result = await searchPapers(
            fixture,
            new URLSearchParams({ domainId: domain, pageSize: "30", ...q }),
            tx,
          );
          assert.equal(result.papers.length, size);
        };
        await observe(
          "First paper page, total count and nested associations",
          () => read({}, 30),
        );
        await observe("Deep pagination, page 140", () =>
          read({ page: "140" }, 30),
        );
        await observe("Author substring across 6,000 papers", () =>
          read({ q: "Synthetic author 147" }, 30),
        );
        await observe("Body term search across 1,600 indexed papers", () =>
          read({ q: "calibration coldwater" }, 1),
        );
        await observe("Direction-filtered paper page", () =>
          read({ directionId: fixture + "-d-147" }, 25),
        );
        await observe("One-hop neighbors over 18,000 edges", async () => {
          const id = fixture + "-p-443";
          const edges = await tx.paperRelation.findMany({
            where: {
              ownerId: fixture,
              OR: [{ sourcePaperId: id }, { targetPaperId: id }],
            },
            select: { id: true, sourcePaperId: true, targetPaperId: true },
          });
          assert.equal(edges.length, 6);
        });
        throw new RollbackFixture();
      },
      { timeout: 120000 },
    );
  } catch (e) {
    if (!(e instanceof RollbackFixture)) throw e;
  }
  const residue = await db.user.count({ where: { id: fixture } });
  assert.equal(residue, 0);
  const elapsedMs = Math.round(performance.now() - start);
  const report = {
    timestamp: new Date().toISOString(),
    engine: "PostgreSQL through Prisma",
    sizes,
    runsPerCase: 12,
    warmupPerCase: 1,
    rollbackVerified: true,
    elapsedMs,
    samples,
  };
  await mkdir("reports/performance", { recursive: true });
  await writeFile(
    "reports/performance/database.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  await writeFile(
    "reports/performance/database.md",
    [
      "# Database performance",
      "",
      report.timestamp,
      "",
      "Each query ran once to warm the connection and 12 times for measurement against 6,000 synthetic papers, 1,600 indexed paper bodies, 240 directions and 18,000 directed edges. Timings include application-side query orchestration and nested row hydration on localhost. This test uses one concurrent client. The complete fixture was rolled back, and a fresh query confirmed the synthetic owner was absent.",
      "",
      "| Operation | p50 ms | p95 ms | Maximum ms |",
      "|---|---:|---:|---:|",
      ...samples.map(
        (v) =>
          "| " +
          v.name +
          " | " +
          v.p50Ms +
          " | " +
          v.p95Ms +
          " | " +
          v.maxMs +
          " |",
      ),
      "",
    ].join("\n"),
  );
  console.log(JSON.stringify(report, null, 2));
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
