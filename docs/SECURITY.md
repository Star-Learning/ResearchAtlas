# Workspace and publication security

## Authentication

The database stores salted scrypt password digests. Sign-in checks passwords using a timing-safe comparison, creates a random 256-bit session token and stores its SHA-256 digest in PostgreSQL. The HTTP-only SameSite=Lax cookie expires after seven days. Signing out deletes the server-side session. Browser access to the private layout and every private API request checks the current session independently.

Configure `APP_ORIGIN` with the public origin when deploying behind an HTTPS reverse proxy. HTTPS origins enable the Secure cookie flag. It may also be enabled explicitly with `COOKIE_SECURE=true`. The single-instance deployment rate-limits failed login attempts per normalized email in process memory. Horizontal scaling requires a shared throttle at the reverse proxy or database layer.

Generate a unique `OWNER_PASSWORD` for each installation. Use HTTPS for hosted access and restrict database access to the application and backup operators. PostgreSQL and backups contain private notes and snapshot history in readable form. There is no end-to-end encryption.

## Writes and scope

The server derives owner identity from the session. Every resource mutation and every linked foreign ID is checked against the signed-in owner. Links between domain-scoped resources are checked against the same domain. Mutations accept explicit scalar and relationship field lists and run in serializable transactions. Cross-origin browser mutations are rejected. JSON input is capped at 4 MiB, import previews at 2,000 records. A confirmation uses an owner-bound preview persisted in the database and expires after one hour. Roles and visibility are server-controlled fields.

## Visitor access

Only active snapshot payloads are served to anonymous visitors. The publisher builds them with explicit database field selections and intersects nested relationships with the selected record IDs. API responses disable browser and shared caching. Public search, detail views and export all use the same snapshot. Revocation, relationship withdrawal and deletion update the publication state in the same transaction as the corresponding owner action.

Paper full text lives in a separate table and is fetched only through the owner-scoped paper text route. An owner search can return the bibliography of a paper with matching words. The stored body remains out of atlas payloads and bibliography exports.

## Testing

Run the web app against a migrated PostgreSQL database. Run `npx tsx tests/security-run.ts` with optional `ATLAS_TEST_URL` to test a different address. The suite provisions two throwaway accounts, sends normal requests as both owners and an anonymous visitor, inspects the returned HTML and export contents, then removes both accounts and their fixtures. It writes the observed checks to `reports/security/security-test-results.json` and `reports/security/security-test-report.md`.

Run `npm test` for the independent validator and database integration checks. These cover scalar validation, manual evidence, hierarchical cycles, direction merges and splits, multi-domain ownership, nested data, publication withdrawal and overlapping editions.
