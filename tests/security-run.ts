import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { db } from "../lib/database/client";

// All synthetic records use throwaway accounts. Deleting the accounts cascades their fixtures.
const origin = process.env.ATLAS_TEST_URL || "http://127.0.0.1:3000";
const suffix = randomBytes(5).toString("hex");
const tag = (s: string) => "QA-" + suffix + "-" + s;
const password = randomBytes(24).toString("base64url");
const ownerIds: string[] = [];
const checks: {
  name: string;
  passed: boolean;
  elapsedMs: number;
  detail?: string;
}[] = [];
const secrets = [
  "private-paper",
  "internal-note",
  "private-idea",
  "private-direction",
  "internal-evidence",
  "pending-edge",
  "unrelated-method",
  "owner-paper-text",
].map(tag);
async function check(name: string, fn: () => Promise<void>) {
  const start = performance.now();
  try {
    await fn();
    checks.push({
      name,
      passed: true,
      elapsedMs: Math.round(performance.now() - start),
    });
  } catch (err) {
    checks.push({
      name,
      passed: false,
      elapsedMs: Math.round(performance.now() - start),
      detail: err instanceof Error ? err.message : "Failure",
    });
    throw err;
  }
}
const noSecrets = (response: string) => {
  for (const value of secrets)
    assert.ok(!response.includes(value), "Private marker appeared in response");
};
async function request(path: string, cookie?: string, data?: unknown) {
  return fetch(origin + path, {
    method: data === undefined ? "GET" : "POST",
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(data !== undefined ? { "Content-Type": "application/json", Origin:origin } : {}),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    redirect: "manual",
    cache: "no-store",
  });
}
async function accepted(path: string, cookie: string, data?: unknown) {
  const r = await request(path, cookie, data),
    s = await r.text();
  assert.equal(r.status, 200, path + " " + s.slice(0, 300));
  return JSON.parse(s);
}
async function account(label: string) {
  const email = tag(label).toLowerCase() + "@tests.invalid",
    salt = randomBytes(16).toString("hex");
  const user = await db.user.create({
    data: {
      email,
      name: "Temporary QA fixture",
      passwordHash: salt + ":" + scryptSync(password, salt, 64).toString("hex"),
    },
  });
  ownerIds.push(user.id);
  const auth = await request("/api/auth", undefined, { email, password });
  assert.equal(auth.status, 200);
  const header = auth.headers.get("set-cookie")!;
  assert.ok(header.includes("HttpOnly") && header.includes("SameSite=lax"));
  return header.split(";")[0];
}
async function run() {
  const owner = await account("owner"),
    other = await account("peer");
  const change = (
    entity: string,
    action: string,
    data: object,
    id?: string,
    cookie = owner,
  ) => accepted("/api/workspace", cookie, { entity, action, id, data });
  const domainId = (await change("domains", "create", { name: tag("scope") }))
    .id;
  const alt = (
    await change(
      "domains",
      "create",
      { name: tag("foreign") },
      undefined,
      other,
    )
  ).id;
  const add = (entity: string, data: object) =>
    change(entity, "create", { domainId, ...data });
  const visible = (
    await add("papers", {
      title: tag("selected-one"),
      paperType: "Synthetic QA fixture",
    })
  ).id;
  const second = (
    await add("papers", {
      title: tag("selected-two"),
      paperType: "Synthetic QA fixture",
    })
  ).id;
  const privateId = (
    await add("papers", {
      title: secrets[0],
      paperType: "Synthetic QA fixture",
    })
  ).id;
  const direction = (await add("directions", { name: tag("public-direction") }))
    .id;
  const privateDir = (await add("directions", { name: secrets[3] })).id;
  const privateMethod = (await add("methods", { name: secrets[6] })).id;
  await change(
    "papers",
    "update",
    { directionIds: [direction, privateDir], methodIds: [privateMethod] },
    visible,
  );
  await add("notes", { title: secrets[1], body: secrets[1], paperId: visible });
  await add("ideas", {
    title: secrets[2],
    body: secrets[2],
    paperIds: [visible, privateId],
  });
  const relation = (
    await add("relations", {
      sourcePaperId: visible,
      targetPaperId: second,
      relationType: "CITES",
      verificationStatus: "VERIFIED",
      evidence: secrets[4],
      evidenceSource: secrets[4],
    })
  ).id;
  const pending = (
    await add("relations", {
      sourcePaperId: visible,
      targetPaperId: privateId,
      relationType: "RELATED_TO",
      verificationStatus: "PENDING",
      evidence: secrets[5],
    })
  ).id;
  const slug = tag("public").toLowerCase(),
    pub = {
      domainId,
      slug,
      paperIds: [visible, second],
      directionIds: [direction],
      relationIds: [relation],
    };
  const publicPath = "/api/public/" + slug;
  await check("Paper full text stays owner-scoped in read, write, search and export", async () => {
    const path = "/api/papers/" + visible + "/text";
    const query = "/api/papers?q=" + encodeURIComponent(secrets[7]);
    assert.equal((await request(path)).status, 401);
    assert.equal((await request(path, undefined, { content: "foreign" })).status, 401);
    assert.equal((await request(path, other)).status, 404);
    assert.equal((await request(path, other, { content: "foreign" })).status, 404);
    await accepted(path, owner, { content: secrets[7] });
    assert.equal((await accepted(path, owner)).content, secrets[7]);
    assert.equal((await accepted(query, owner)).total, 1);
    assert.equal((await accepted(query, other)).total, 0);
    noSecrets(await (await request("/api/export?format=json&ids=" + visible, owner)).text());
    await accepted(path, owner, { content: "" });
    assert.equal((await accepted(query, owner)).total, 0);
    await accepted(path, owner, { content: secrets[7] });
  });
  await check(
    "Owner can retrieve own private paper, reading note and idea",
    async () => {
      const d = await accepted("/api/atlas?domainId=" + domainId, owner);
      assert.ok(d.papers.some((x: { id: string }) => x.id === privateId));
      assert.equal(d.notes[0].title, secrets[1]);
      assert.equal(d.ideas[0].title, secrets[2]);
    },
  );
  await check(
    "Anonymous workspace reads, item search and private exports require authentication",
    async () => {
      for (const path of [
        "/api/atlas?domainId=" + domainId,
        "/api/papers?id=" + privateId,
        "/api/papers?q=" + secrets[0],
        "/api/export?format=csv",
      ])
        assert.equal((await request(path)).status, 401);
      const page = await request("/ideas");
      assert.ok([302, 303, 307, 308].includes(page.status));
      assert.ok(page.headers.get("location")?.includes("/login"));
    },
  );
  await check(
    "Anonymous mutations, imports and publication commands require authentication",
    async () => {
      for (const path of ["/api/workspace", "/api/import", "/api/publish"])
        assert.equal(
          (await request(path, undefined, { action: "preview" })).status,
          401,
        );
    },
  );
  await check(
    "Other account cannot read, export, edit or link owner records",
    async () => {
      assert.equal(
        (await request("/api/atlas?domainId=" + domainId, other)).status,
        404,
      );
      assert.equal(
        (await accepted("/api/papers?id=" + privateId, other)).total,
        0,
      );
      const exp = await request(
        "/api/export?format=json&ids=" + privateId,
        other,
      );
      assert.equal(exp.status, 200);
      noSecrets(await exp.text());
      assert.equal(
        (
          await request("/api/workspace", other, {
            entity: "papers",
            action: "update",
            id: privateId,
            data: { title: "changed" },
          })
        ).status,
        404,
      );
      assert.equal(
        (
          await request("/api/workspace", other, {
            entity: "ideas",
            action: "create",
            data: { domainId: alt, title: "link", paperIds: [privateId] },
          })
        ).status,
        404,
      );
    },
  );
  await check(
    "Owner-bound import preview, confirmation, duplicate/skip/failure counts and idempotent retry",
    async () => {
      const entries = [
        {
          title: tag("temporary-import"),
          metadataSource: "Synthetic QA",
          publicationYear: 2020,
        },
        { title: secrets[0] },
        { title: "" },
        { title: tag("ignored") },
      ];
      const raw = JSON.stringify(entries);
      const input = await accepted("/api/import", owner, {
        action: "preview",
        format: "json",
        text: raw,
        domainId,
      });
      assert.deepEqual(
        input.rows.map((r: { status: string }) => r.status),
        ["READY", "DUPLICATE", "FAILED", "READY"],
      );
      assert.equal(
        (
          await request("/api/import", other, {
            action: "commit",
            previewId: input.previewId,
          })
        ).status,
        404,
      );
      const action = {
        action: "commit",
        previewId: input.previewId,
        selectedIndices: [0],
      };
      const result = await accepted("/api/import", owner, action);
      assert.deepEqual(
        [result.imported, result.duplicate, result.failed, result.skipped],
        [1, 1, 1, 1],
      );
      assert.equal(
        (await accepted("/api/import", owner, action)).jobId,
        result.jobId,
      );
      const stored = await db.importJob.findUniqueOrThrow({
        where: { id: input.previewId },
      });
      assert.equal(
        (stored.normalizedMetadata as { rawFileText: string }).rawFileText,
        raw,
      );
    },
  );
  await check(
    "Enrichment preview fills empty metadata without overwriting an existing title",
    async () => {
      const original = {
        title: tag("selected-one"),
        authors: ["Synthetic author"],
        metadataSource: "Synthetic QA enrichment",
      };
      const preview = await accepted("/api/import", owner, {
        action: "preview",
        text: JSON.stringify([original]),
        format: "json",
        domainId,
      });
      const save = await accepted("/api/import", owner, {
        action: "apply-enrichment",
        previewId: preview.previewId,
        paperId: visible,
      });
      assert.ok(save.filled.includes("authors"));
      assert.equal(save.record.title, original.title);
      assert.equal(
        (
          await request("/api/import", owner, {
            action: "apply-enrichment",
            previewId: preview.previewId,
            paperId: privateId,
          })
        ).status,
        409,
      );
    },
  );
  await check(
    "Preview is private, read-only and strips internal nested fields",
    async () => {
      const preview = await accepted("/api/publish", owner, {
        ...pub,
        action: "preview",
      });
      noSecrets(JSON.stringify(preview));
      assert.equal(preview.papers.length, 2);
      assert.equal(preview.relations.length, 1);
      assert.equal((await request(publicPath)).status, 404);
    },
  );
  await check(
    "Publishing rejects unverified or out-of-selection relations",
    async () => {
      assert.equal(
        (
          await request("/api/publish", owner, {
            ...pub,
            action: "publish",
            relationIds: [pending],
          })
        ).status,
        400,
      );
    },
  );
  await check(
    "Public snapshot exposes explicitly selected nodes, safe edges and fields",
    async () => {
      await accepted("/api/publish", owner, { ...pub, action: "publish" });
      const d = await accepted(publicPath, "");
      noSecrets(JSON.stringify(d));
      assert.deepEqual(d.notes, []);
      assert.deepEqual(d.ideas, []);
      assert.deepEqual(d.methods, []);
      assert.deepEqual(
        d.papers.map((p: { id: string }) => p.id).sort(),
        [visible, second].sort(),
      );
      assert.deepEqual(
        d.papers.find((p: { id: string }) => p.id === visible).directionIds,
        [direction],
      );
      assert.equal(d.relations.length, 1);
      assert.ok(!("evidenceSource" in d.relations[0]));
      assert.ok(!("evidence" in d.relations[0]));
    },
  );
  await check(
    "Public search and direct paper IDs exclude unpublished records and private body text",
    async () => {
      const d = await accepted(publicPath + "?q=" + secrets[0], "");
      assert.deepEqual(d.papers, []);
      noSecrets(JSON.stringify(d));
      const bodySearch = await accepted(publicPath + "?q=" + secrets[7], "");
      assert.deepEqual(bodySearch.papers, []);
      assert.equal(
        (await request(publicPath + "?id=" + privateId)).status,
        404,
      );
      const found = await accepted(
        publicPath + "?q=" + tag("selected-one"),
        "",
      );
      assert.equal(found.papers[0].id, visible);
    },
  );
  await check(
    "Every public export format excludes private metadata and records",
    async () => {
      for (const format of ["json", "csv", "bibtex", "ris"]) {
        const response = await request(publicPath + "?format=" + format);
        assert.equal(response.status, 200);
        const s = await response.text();
        assert.ok(s.includes(tag("selected-one")));
        noSecrets(s);
      }
    },
  );
  await check(
    "Public page HTML renders public title and excludes all private markers",
    async () => {
      const res = await request("/explore/" + slug),
        html = await res.text();
      assert.equal(res.status, 200);
      assert.ok(html.includes(tag("selected-one")));
      noSecrets(html);
    },
  );
  await check(
    "Unpublished workspace edits stay out of the existing edition",
    async () => {
      await change(
        "papers",
        "update",
        { shortTitle: tag("new-draft-title") },
        visible,
      );
      const res = await request(publicPath);
      assert.ok(!(await res.text()).includes(tag("new-draft-title")));
    },
  );
  await check(
    "Second account cannot replace or withdraw another owner's edition",
    async () => {
      for (const action of ["publish", "unpublish"])
        assert.equal(
          (
            await request("/api/publish", other, {
              ...pub,
              action,
              domainId: alt,
            })
          ).status,
          409,
        );
    },
  );
  await check(
    "Deleting a published paper withdraws nested edges and increments snapshot version",
    async () => {
      await change("papers", "delete", {}, second);
      const d = await accepted(publicPath, "");
      assert.equal(d.papers.length, 1);
      assert.deepEqual(d.relations, []);
      assert.ok(d.version > 1);
    },
  );
  await check(
    "Unpublish removes public page, API, search, listing and exports",
    async () => {
      await accepted("/api/publish", owner, { ...pub, action: "unpublish" });
      for (const path of [
        publicPath,
        publicPath + "?q=test",
        publicPath + "?format=json",
        "/explore/" + slug,
      ]) {
        const response = await request(path);
        assert.equal(response.status, 404, path);
        noSecrets(await response.text());
      }
      assert.ok(!(await (await request("/api/public")).text()).includes(slug));
    },
  );
  await check("Browser-origin mutations accept the configured host and reject a different origin", async () => {
    const denied=await fetch(origin+"/api/workspace",{method:"POST",headers:{"Content-Type":"application/json",cookie:owner,Origin:"https://other.tests.invalid"},body:JSON.stringify({entity:"notes",action:"create",data:{title:"Foreign-origin request"}})});
    assert.equal(denied.status,403);
  });
  await check("Logout revokes the server session", async () => {
    await fetch(origin + "/api/auth", {
      method: "DELETE",
      headers: { cookie: owner, Origin:origin },
    });
    assert.equal((await request("/api/atlas", owner)).status, 401);
  });
}
async function main() {
  let failure = false;
  try {
    await run();
  } catch (err) {
    failure = true;
    if (!checks.some((c) => !c.passed)) {
      checks.push({name:"Provision isolated accounts and prepare HTTP fixtures",passed:false,elapsedMs:0,
        detail:err instanceof Error ? err.message : String(err)});
    }
    console.error(err instanceof Error ? err.message : err);
  } finally {
    await db.user.deleteMany({ where: { id: { in: ownerIds } } });
    await db.$disconnect();
    const result = {
      timestamp: new Date().toISOString(),
      origin,
      passed: !failure && checks.length > 0,
      scenarios: checks.length,
      checks,
    };
    await mkdir("reports/security", { recursive: true });
    await writeFile(
      "reports/security/security-test-results.json",
      JSON.stringify(result, null, 2) + "\n",
    );
    await writeFile(
      "reports/security/security-test-report.md",
      [
        "# Privacy and publication security",
        "",
        "Executed " + result.timestamp + " against " + origin + ".",
        "",
        "Two isolated database accounts and an anonymous HTTP visitor exercised the running application. Temporary records were removed by cascading deletion after the run.",
        "",
        "| Scenario | Result | Time (ms) |",
        "|---|---|---:|",
        ...checks.map(
          (c) =>
            "| " +
            c.name +
            " | " +
            (c.passed ? "PASS" : "FAIL") +
            " | " +
            c.elapsedMs +
            " |",
        ),
        "",
        "Overall result " + (result.passed ? "PASS" : "FAIL") + ".",
        "",
      ].join("\n"),
    );
    console.log(
      "Security acceptance",
      result.passed ? "PASS" : "FAIL",
      checks.length,
      "scenarios",
    );
    if (!result.passed) process.exitCode = 1;
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
