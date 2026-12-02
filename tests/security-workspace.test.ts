import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../lib/database/client";
import { mutate } from "../lib/server/workspace";
import { publish, getPublicAtlas } from "../lib/server/publishing";
import { atlasFor } from "../lib/server/atlas";

test("PostgreSQL workspace, hierarchical classification, linking and edition lifecycle", async () => {
  const stamp = randomUUID(),
    owner = await db.user.create({
      data: {
        email: stamp + "@tests.invalid",
        name: "Synthetic integration fixture",
        passwordHash: "disabled",
      },
    });
  const call = (entity: string, action: string, data: object, id?: string) =>
    mutate(owner.id, { entity, action, data, id });
  try {
    const domainId = (
      await call("domains", "create", { name: "Integration fixture " + stamp })
    ).id;
    const make = (entity: string, data: object) =>
      call(entity, "create", { ...data, domainId });
    const a = (await make("directions", { name: "Class A" })).id;
    const b = (await make("directions", { name: "Class B", parentId: a })).id;
    await assert.rejects(
      call("directions", "update", { parentId: b }, a),
      /ancestor/,
    );
    const paper = (
      await make("papers", {
        title: "Synthetic research fixture " + stamp,
        authors: ["Fixture Author"],
        venue: "Fixture Venue",
        directionIds: [a, b],
      })
    ).id;
    const newDir = (
      await call(
        "directions",
        "split",
        { name: "Class C", paperIds: [paper] },
        a,
      )
    ).id;
    assert.equal(
      (await db.paperDirection.findMany({ where: { paperId: paper } })).length,
      2,
    );
    await call("directions", "merge", { targetId: b }, newDir);
    assert.deepEqual(
      (await db.paperDirection.findMany({ where: { paperId: paper } })).map(
        (x) => x.directionId,
      ),
      [b],
    );
    await call("papers", "classify", { paperIds: [paper], directionIds: [a] });
    const tagId = (await call("tags", "create", { name: "Review" })).id;
    await call("papers", "tag", { paperIds: [paper], tagIds: [tagId] });
    const method = (await make("methods", { name: "Fixture method" })).id;
    const dataset = (
      await make("datasets", {
        name: "Fixture dataset",
        paperIds: [paper],
        classes: ["Example"],
      })
    ).id;
    const benchmark = (
      await make("benchmarks", {
        name: "Fixture evaluation",
        paperIds: [paper],
        datasetIds: [dataset],
        metrics: ["accuracy"],
      })
    ).id;
    await call("papers", "update", { methodIds: [method] }, paper);
    await call("collections", "create", {
      name: "Fixture collection",
      paperIds: [paper],
    });
    await make("notes", {
      title: "Internal plan",
      body: "Private fixture",
      kind: "EXPERIMENT_PLAN",
      paperId: paper,
    });
    await make("ideas", {
      title: "Fixture question",
      paperIds: [paper],
      directionIds: [a, b],
      methodIds: [method],
      datasetIds: [dataset],
      benchmarkIds: [benchmark],
    });
    const atlas = await atlasFor(
      { id: owner.id, name: owner.name, email: owner.email },
      domainId,
    );
    assert.deepEqual(atlas.papers[0].datasetIds, [dataset]);
    assert.deepEqual(atlas.papers[0].tagIds, [tagId]);
    assert.equal(atlas.ideas[0].status, "Inbox");
    assert.equal(atlas.ideas[0].benchmarkIds[0], benchmark);
    assert.equal(atlas.notes[0].paperId, paper);
    assert.equal(atlas.collections[0].paperIds[0], paper);
    assert.equal(
      await db.author.count({
        where: { ownerId: owner.id, papers: { some: { id: paper } } },
      }),
      1,
    );
    await call("papers", "update", { authors: [], venue: null }, paper);
    assert.equal(
      await db.author.count({
        where: { ownerId: owner.id, papers: { some: { id: paper } } },
      }),
      0,
    );
    const pub = {
      slug: stamp,
      domainId,
      directionIds: [b],
      paperIds: [paper],
      methodIds: [method],
    };
    await publish(owner.id, { ...pub, action: "preview" });
    assert.equal(await getPublicAtlas(stamp), null);
    await publish(owner.id, { ...pub, action: "publish" });
    assert.equal((await getPublicAtlas(stamp))?.directions[0].parentId, null);
    await publish(owner.id, { ...pub, slug: stamp + "-b", action: "publish" });
    await publish(owner.id, { ...pub, action: "unpublish" });
    assert.equal(
      (await db.paper.findUniqueOrThrow({ where: { id: paper } })).visibility,
      "PUBLIC",
    );
    await publish(owner.id, {
      ...pub,
      slug: stamp + "-b",
      action: "unpublish",
    });
    assert.equal(
      (await db.paper.findUniqueOrThrow({ where: { id: paper } })).visibility,
      "UNPUBLISHED",
    );
  } finally {
    await db.user.delete({ where: { id: owner.id } });
    await db.$disconnect();
  }
});
