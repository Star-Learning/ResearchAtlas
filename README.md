# Research Atlas

[![Visitors](https://research-atlas.star-xussi.workers.dev/api/badge?metric=visitors)](https://research-atlas.star-xussi.workers.dev)
[![Visits](https://research-atlas.star-xussi.workers.dev/api/badge?metric=visits)](https://research-atlas.star-xussi.workers.dev)
[![Likes](https://research-atlas.star-xussi.workers.dev/api/badge?metric=likes)](https://research-atlas.star-xussi.workers.dev)

**Live Atlas**: https://research-atlas.star-xussi.workers.dev

> The **Visitors (独立访客人数)**, **Visits (累计访问人次)**, and **Likes (点赞数)** badges above sync live from Cloudflare D1 (`research-atlas-engagement`) via `/api/badge` without altering counts on README views.

Open-source, zero-login scientific literature knowledge atlas for researchers — unifying an interactive **Research Landscape Knowledge Graph**, **Multi-Lane Technical Evolution Timeline**, **Institutional Output & Quality Analytics**, and browsable **Papers**, **Datasets**, and **Benchmarks** catalogs.

- **Active domains (2 live, switchable in-app)**:
  - **Remote Sensing Image Segmentation**: `773` verified CCF-A & CAS Q1 papers · `6,951` citation & lineage links · `586` verified institutions · `16` datasets · `10` benchmarks
  - **Time Series Forecasting**: `619` verified CCF-A / ICLR / CAS Q1 papers · `6,151` citation & lineage links · `495` verified institutions · `14` datasets · `10` benchmarks
- **Monthly corpus sync**: Automated for both domains via `.github/workflows/monthly-update.yml`
- **Permanent engagement metrics**: Unique **Visitors** (deduplicated), total **Visits** (person-times), and **Likes** persisted independently of code releases via **Cloudflare D1** (or Upstash Redis / local disk fallback) and dynamically reflected in the README badges above

## Run locally (Cloudflare Workers runtime via vinext)

```sh
npm ci
npm run dev:vinext
```

Or build and preview locally inside real Cloudflare `workerd` (with local D1 persistence):

```sh
npm run build:vinext
npm run start:vinext
```

Classic Next.js local dev also continues to work (`npm run dev`).

## Deploy to Cloudflare Workers (`vinext` + D1)

1. Sign in to the Cloudflare CLI once:

```sh
npx cf auth login
```

2. Build and deploy directly to Cloudflare Workers (`cloudflare.config.ts` binds the D1 database `research-atlas-engagement` and enables Workers Logs & Traces):

```sh
npm run deploy:vinext
```

### Automated GitHub + Cloudflare CI/CD

Production deployment is connected directly via **Cloudflare Workers Builds** (`Star-Learning/ResearchAtlas` `main` branch → Worker `research-atlas`):

- Every push to `main` (and every merged monthly update PR) automatically builds (`npm run build:vinext`) and deploys (`npx vinext-cloudflare deploy --skip-build`) on Cloudflare Workers without requiring GitHub deploy secrets.
- Historical visitor & like counts live in Cloudflare D1 (`research-atlas-engagement`) and remain untouched across deployments.

Included GitHub Actions workflows:
- [`.github/workflows/monthly-update.yml`](.github/workflows/monthly-update.yml) — runs on the 1st of every month to harvest new CCF-A & CAS Q1 papers and affiliations, update the monthly date stamp, verify typecheck/build, and open a PR (optionally configure `OPENALEX_API_KEY` secret for higher rate limits).
- [`.github/workflows/deploy-cloudflare.yml`](.github/workflows/deploy-cloudflare.yml) — manual `workflow_dispatch` fallback (or for forks that configure `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`).

## Verification

```sh
npx cf workers types
npm run typecheck
npm test
npm run build:vinext
npm run test:e2e
```
