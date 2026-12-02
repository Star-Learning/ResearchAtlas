import { Fields, fail, str, slugify } from "./http";
export const models = {
  domains: "domain",
  directions: "direction",
  papers: "paper",
  methods: "method",
  relations: "paperRelation",
  datasets: "dataset",
  benchmarks: "benchmark",
  notes: "note",
  ideas: "idea",
  collections: "collection",
  tags: "tag",
} as const;
export type Entity = keyof typeof models;
const editable: Record<Entity, string[]> = {
  domains: ["name", "slug", "description", "color", "icon"],
  directions: ["name", "slug", "parentId", "description", "color", "sortOrder"],
  papers: [
    "title",
    "shortTitle",
    "abstract",
    "authors",
    "publicationYear",
    "publicationDate",
    "preprintDate",
    "venue",
    "doi",
    "arxivId",
    "openAlexId",
    "semanticScholarId",
    "url",
    "pdfUrl",
    "codeUrl",
    "keywords",
    "paperType",
    "citationCount",
    "metadataSource",
    "verificationStatus",
  ],
  methods: ["name", "category", "description"],
  relations: [
    "sourcePaperId",
    "targetPaperId",
    "relationType",
    "evidence",
    "evidenceSource",
    "confidence",
    "verificationStatus",
  ],
  datasets: [
    "name",
    "description",
    "category",
    "modality",
    "resolution",
    "numberOfImages",
    "classes",
    "annotationType",
    "geographicCoverage",
    "url",
    "officialSource",
    "metadataSource",
    "verificationStatus",
  ],
  benchmarks: [
    "name",
    "description",
    "task",
    "evaluationProtocol",
    "metrics",
    "officialUrl",
  ],
  notes: ["title", "paperId", "body", "kind"],
  ideas: ["title", "body", "status"],
  collections: ["name", "description"],
  tags: ["name", "color"],
};
const integer = new Set([
  "publicationYear",
  "citationCount",
  "numberOfImages",
  "sortOrder",
]);
const arrays = new Set(["authors", "keywords", "metrics", "classes"]);
const urls = new Set(["url", "codeUrl", "pdfUrl", "officialUrl"]);
const longText = new Set([
  "abstract",
  "description",
  "evidence",
  "evaluationProtocol",
  "body",
]);
const requiredNames = new Set([
  "title",
  "name",
  "slug",
  "relationType",
  "verificationStatus",
  "sourcePaperId",
  "targetPaperId",
  "status",
  "kind",
]);
export function isEntity(key: string): key is Entity {
  return Object.hasOwn(models, key);
}
export function scalarFields(
  entity: Entity,
  input: Fields,
  create: boolean,
): Fields {
  const result: Fields = {};
  for (const name of editable[entity]) {
    if (!(name in input)) continue;
    const raw = input[name];
    if (arrays.has(name)) {
      if (!Array.isArray(raw) || raw.length > 1000)
        fail(400, "Invalid " + name + " list.");
      result[name] = [
        ...new Set(
          raw
            .filter((v) => typeof v !== "string" || v.trim())
            .map((v) => str(v, name, 500)),
        ),
      ];
      continue;
    }
    if (raw === null || raw === "") {
      if (requiredNames.has(name) || name === "color" || name === "sortOrder")
        fail(400, "A value is required for " + name + ".");
      result[name] = name === "body" ? "" : null;
      continue;
    }
    if (integer.has(name) || name === "confidence") {
      if (typeof raw !== "number" && typeof raw !== "string")
        fail(400, "Invalid " + name + ".");
      const n = Number(raw);
      if (
        !Number.isFinite(n) ||
        n < 0 ||
        (integer.has(name) && (!Number.isInteger(n) || n > 2147483647))
      )
        fail(400, "Invalid " + name + ".");
      if (
        name === "publicationYear" &&
        (n < 1400 || n > new Date().getUTCFullYear() + 1)
      )
        fail(400, "Invalid publication year.");
      if (name === "confidence" && n > 1)
        fail(400, "Confidence must be between 0 and 1.");
      result[name] = n;
      continue;
    }
    let value = str(raw, name, longText.has(name) ? 100000 : 3000);
    if (urls.has(name)) {
      try {
        const u = new URL(value);
        if (
          !["https:", "http:"].includes(u.protocol) ||
          u.username ||
          u.password
        )
          throw new Error();
      } catch {
        fail(400, "A valid HTTP(S) URL is required for " + name + ".");
      }
    }
    if (name === "doi") {
      value = value
        .replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "")
        .toLowerCase();
      if (!/^10\.\d{4,9}\/[^\s]+$/.test(value)) fail(400, "Invalid DOI.");
    }
    if (name === "openAlexId")
      value = value.replace(/^https?:\/\/openalex\.org\//i, "").toUpperCase();
    if (name === "arxivId")
      value = value.replace(/^(?:arxiv:\s*|https?:\/\/arxiv\.org\/abs\/)/i, "");
    if (name === "publicationDate" || name === "preprintDate") {
      const day = value.slice(0, 10),
        d = new Date(day + "T00:00:00Z");
      if (
        !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value) ||
        !Number.isFinite(d.getTime()) ||
        d.toISOString().slice(0, 10) !== day
      )
        fail(400, "Use a complete calendar date for " + name + ".");
      result[name] = d;
      continue;
    }
    if (name === "color" && !/^#[0-9a-f]{6}$/i.test(value))
      fail(400, "Use a six-digit hex color.");
    if (name === "slug") {
      value = slugify(value);
      if (!value) fail(400, "A valid slug is required.");
    }
    if (
      name === "verificationStatus" &&
      !["VERIFIED", "PENDING", "REJECTED"].includes(value)
    )
      fail(400, "Invalid verification status.");
    if (
      name === "relationType" &&
      ![
        "CITES",
        "EXTENDS",
        "INSPIRED_BY",
        "COMPARES_WITH",
        "SAME_FAMILY",
        "RELATED_TO",
      ].includes(value)
    )
      fail(400, "Invalid relation type.");
    if (
      name === "status" &&
      ![
        "Inbox",
        "Exploring",
        "Validating",
        "Experimenting",
        "Writing",
        "Completed",
        "Archived",
      ].includes(value)
    )
      fail(400, "Invalid idea status.");
    result[name] = value;
  }
  if (create) {
    if (entity !== "relations")
      str(
        result[
          ["papers", "notes", "ideas"].includes(entity) ? "title" : "name"
        ],
        "name/title",
        3000,
      );
    if ((entity === "domains" || entity === "directions") && !result.slug)
      result.slug =
        slugify(result.name as string) || fail(400, "Choose a slug.");
  }
  return result;
}
export function validateRelation(record: Fields) {
  const {
    sourcePaperId,
    targetPaperId,
    relationType,
    verificationStatus,
    evidence,
    evidenceSource,
  } = record;
  if (
    !sourcePaperId ||
    !targetPaperId ||
    !relationType ||
    sourcePaperId === targetPaperId
  )
    fail(400, "Choose two distinct papers and a relation type.");
  if (
    (["EXTENDS", "INSPIRED_BY"].includes(String(relationType)) ||
      verificationStatus === "VERIFIED") &&
    (!evidence || !evidenceSource)
  )
    fail(400, "This relation needs evidence and its source.");
}
export function validatePaper(record: Fields) {
  if (!record.metadataSource) fail(400, "Record the metadata source.");
  if (
    record.verificationStatus === "VERIFIED" &&
    (!Array.isArray(record.authors) ||
      !record.authors.length ||
      !record.publicationYear ||
      !(record.venue || record.paperType) ||
      !(record.doi || record.url || record.arxivId || record.openAlexId))
  )
    fail(
      400,
      "A verified paper needs authors, year, venue or type, and a stable source.",
    );
}
