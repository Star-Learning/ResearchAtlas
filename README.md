# Research Atlas

Open-source, zero-login scientific literature knowledge atlas for researchers — unifying an interactive **Research Landscape Knowledge Graph**, **Multi-Lane Technical Evolution Timeline**, **Institutional Output & Quality Analytics**, and browsable **Papers**, **Datasets**, and **Benchmarks** catalogs.

- **Active domain**: Remote Sensing Image Segmentation (`773` verified CCF-A & CAS Q1 papers · `6,951` citation & technical evolution links · `586` verified institutions · `16` datasets · `10` benchmarks)
- **Upcoming domain slot**: Time Series Forecasting (modular multi-domain selector in `lib/domains.ts`)
- **Monthly corpus sync**: Automated via `.github/workflows/monthly-update.yml`
- **Permanent deduplicated engagement**: Unique visitor & like counters persisted independently of code releases via **Cloudflare D1** (or Upstash Redis / local disk fallback)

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

Push this repository to GitHub and configure two repository secrets (`Settings → Secrets and variables → Actions`):

- `CLOUDFLARE_API_TOKEN` (Cloudflare Workers & D1 deploy permissions)
- `CLOUDFLARE_ACCOUNT_ID` (your Cloudflare account ID from the dashboard)
- *(Optional)* `OPENALEX_API_KEY` for higher monthly harvest rate limits

Included workflows:
- [`.github/workflows/deploy-cloudflare.yml`](.github/workflows/deploy-cloudflare.yml) — builds and deploys to Cloudflare Workers on every push to `main`.
- [`.github/workflows/monthly-update.yml`](.github/workflows/monthly-update.yml) — runs on the 1st of every month to harvest new CCF-A & CAS Q1 papers and affiliations, update the monthly date stamp, verify typecheck/build, and open a PR.

## Verification

```sh
npx cf workers types
npm run typecheck
npm test
npm run build:vinext
npm run test:e2e
```
