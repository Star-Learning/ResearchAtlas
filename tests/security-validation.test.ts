import test from "node:test";
import assert from "node:assert/strict";
import {
  scalarFields,
  validateRelation,
  validatePaper,
} from "../lib/server/validation";

test("paper dates retain verified precision and DOI is normalized", () => {
  assert.equal(
    scalarFields("papers", { doi: "https://doi.org/10.1234/ABC" }, false).doi,
    "10.1234/abc",
  );
  assert.throws(() =>
    scalarFields("papers", { publicationDate: "2025-02-30" }, false),
  );
  assert.throws(() =>
    scalarFields("papers", { publicationDate: "2016" }, false),
  );
  assert.throws(() => scalarFields("papers", { publicationYear: "0" }, false));
  assert.throws(() => validatePaper({ title: "Missing source" }));
});
test("manual verification requires enough bibliographic metadata", () => {
  assert.throws(() =>
    validatePaper({ metadataSource: "Owner", verificationStatus: "VERIFIED" }),
  );
  assert.doesNotThrow(() =>
    validatePaper({
      metadataSource: "arXiv",
      verificationStatus: "VERIFIED",
      authors: ["A"],
      publicationYear: 2020,
      paperType: "Preprint",
      arxivId: "test",
    }),
  );
});
test("technical and verified relations require evidence", () => {
  const pair = { sourcePaperId: "first", targetPaperId: "second" };
  assert.throws(() => validateRelation({ ...pair, relationType: "EXTENDS" }));
  assert.throws(() =>
    validateRelation({
      ...pair,
      relationType: "CITES",
      verificationStatus: "VERIFIED",
    }),
  );
  assert.throws(() =>
    validateRelation({
      ...pair,
      targetPaperId: "first",
      relationType: "CITES",
    }),
  );
  assert.doesNotThrow(() =>
    validateRelation({
      ...pair,
      relationType: "EXTENDS",
      evidence: "Verified passage",
      evidenceSource: "Reference",
    }),
  );
});
test("owner, visibility and verification timestamp are server controlled", () => {
  const result = scalarFields(
    "papers",
    {
      title: "Fixture",
      ownerId: "other",
      visibility: "PUBLIC",
      metadataVerifiedAt: "2020-01-01",
    },
    true,
  );
  assert.deepEqual(result, { title: "Fixture" });
  assert.throws(() => scalarFields("papers", { url: "example" }, false));
});
