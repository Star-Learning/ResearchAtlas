# Architecture

Next.js App Router serves the owner workspace, the anonymous atlas and JSON routes. PostgreSQL is the source of truth. Prisma maintains relational data and migrations, and the TypeScript server modules own validation, authorization, imports and publication.

| Layer | Responsibility |
|---|---|
| `app/(private)` | Authenticated workspace layout and navigation for each module |
| `app/explore/[slug]` | Dedicated visitor layout using a published snapshot |
| `components` | Workspace tools, accessible dialogs and data-driven visualizations |
| `lib/server` | Owner scope, CRUD, transaction boundaries, search, publication and export |
| `lib/metadata` | Provider adapters, normalization, preview, deduplication and commit |
| `lib/visualization` | Search index, taxonomy ancestry, lane assignment and network traversal |
| `prisma` | Data model, SQL migrations and traceable pilot fixtures |

The workspace loads the active domain through `/api/atlas`. The paper library uses the paginated `/api/papers` route for metadata and private full-text queries. The paper detail loads the owner's stored text separately through `/api/papers/[id]/text`. The D3 time scale and landscape and the Cytoscape network are loaded on demand. Recharts renders corpus statistics. Chart filters use client-side indexes so that ordinary changes within a loaded domain do not require another database query. Domain switches reload their scoped records. The graph displays large networks through clusters and 120-paper pages.

All owner writes derive identity from the server session. Workspace writes use a serializable transaction with an audit record. An import preview is durable and owner-bound. Confirming it uses the stored rows and records per-row outcomes. See the [database guide](DATABASE.md) for the stored entity model.

The publishing flow constructs a field-allowlisted snapshot from the explicit selection. Anonymous routes use that snapshot for rendering, search and exports. The [publishing guide](PUBLISHING.md) describes updates and withdrawal.
