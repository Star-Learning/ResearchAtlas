# Database

PostgreSQL 17 and Prisma store the workspace. Apply the versioned SQL with `npm run db:migrate`. The seed imports the pilot for `OWNER_EMAIL` once and preserves workspace edits on subsequent runs.

| Area | Entities and cardinality |
|---|---|
| Workspace identity | `User` owns domains, records, sessions and audit events. `Session` stores a token digest and expiration. |
| Taxonomy | `Domain` owns the research scope. `Direction.parentId` is nullable and points to a direction in the same domain. `PaperDirection` is a many-to-many assignment with provenance, relevance and review status. |
| Bibliography | `Paper` stores bibliographic dates, identifiers, authors, links and verification. `PaperFullText` optionally stores a private indexed body and is deleted with its paper. `Author` and `PublicationVenue` support normalized lookup. `Method` is linked through `PaperMethod`. |
| Evidence | `PaperRelation` is a directed source–target pair with a type, evidence text, source, optional confidence and verification state. |
| Research resources | `Dataset` and `Benchmark` are domain scoped. `PaperDataset` records how a paper uses a dataset. Benchmarks link to papers and datasets and store evaluation protocols and metrics. |
| Private organization | `Note` can reference a paper. `Idea` links to research entities and stores workflow status. `Collection` and `Tag` organize papers. |
| Operations | `ImportJob` stores original and normalized input and row outcomes. `PublicationSnapshot` stores the public projection, slug, active flag and version. `AuditLog` records owner actions. |

Paper identifiers use owner-scoped unique constraints. Direction and dataset names or slugs are scoped to the appropriate domain. Junction tables use composite keys. The migrations define the search indexes and foreign keys, including a separate GIN index for paper body queries. The application validates the owner, domain, direction ancestry and evidence requirements when it writes. The [Prisma schema](../prisma/schema.prisma) lists the exact columns and delete behavior.

The default pilot currently includes 28 papers, 43 directions, 14 methods, 51 relationships, 7 datasets and 4 benchmarks. Optional missing fields retain their actual precision and nullability. Publication snapshots and notes do not add to these counts. Use the [data quality report](../reports/data-quality/data-quality-report.md) to inspect the corpus and provenance checks.
