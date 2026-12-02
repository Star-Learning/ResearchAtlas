# V1 acceptance

The December 1, 2026 acceptance run used PostgreSQL 17.12, the production Next.js standalone server and Playwright Chromium 149. A fresh PostgreSQL database applied both migrations, seeded 28 papers and 43 directions with zero public editions and zero private paper bodies, then preserved existing state on a second seed run. The workspace's existing review edition was used for public screenshots.

| Gate | Result | Evidence |
|---|---|---|
| Visual quality | PASS. 8.82 weighted, visualization 8.8, interaction 8.8. | [Visual review](../reports/visual-review/visual-review.md) |
| Academic data quality | PASS. 28 external bibliographic comparisons, 77 reachable source URLs, zero blocking findings. | [Academic data audit](../reports/data-quality/data-quality-report.md) |
| Privacy and publication security | PASS. 19 scenarios across two owners and an anonymous visitor. | [Security report](../reports/security/security-test-report.md) |

The academic audit lists 50 sourced assignments pending owner review. A reviewer can confirm an assignment from the paper detail and retain its original classification provenance. The public projection and its withdrawal were independently exercised at the API, search, page and export layers.

## Automated verification

Type checking, 18 unit and database integration tests, one end-to-end editorial workflow and six visualization checks passed. The browser workflow covered paper entry, notes, import, classification provenance, private body search, dataset usage, bibliography export, relationship verification, publication, anonymous access, withdrawal and cross-domain selection. Both Crossref and OpenAlex returned one result for an actual DOI looked up through the built application. The [Playwright report](../reports/e2e/playwright-results.json) records the browser steps.

## Deployment verification

The Compose stack built in Linux, applied both migrations through `init`, seeded a clean PostgreSQL volume and reached healthy service status. The containerized runtime passed its HTTP smoke check for owner login, anonymous denial, pilot counts and private body lookup. The [deployment report](../reports/deployment.md) records the test environment and service outcomes.

## Reproduce

Run the database and application, then execute the following commands from the project root. Set `ATLAS_TEST_URL` for the API and browser suite and `BASE_URL` for visualization checks if the application uses a different port. A visual capture needs the explicitly published pilot review edition. For the first capture against a clean pilot database, append `--publish-seed` to the visual review command to publish its verified seed selection.

```sh
npm run typecheck
npm test
npm run test:e2e
npx tsx tests/security-run.ts
npm run audit:data
node scripts/visual-review.mjs
npx tsx tests/viz-browser.ts final --stress
npx tsx tests/performance-database.ts
```

The [database performance report](../reports/performance/database.md) and [browser performance report](../reports/performance/browser.md) describe separate synthetic loads. The database fixture is rolled back. Browser test data is confined to the Chromium context.
