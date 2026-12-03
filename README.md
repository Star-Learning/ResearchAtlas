# Research Atlas

[![Visitors](https://research-atlas.star-xussi.workers.dev/api/badge?metric=visitors)](https://research-atlas.star-xussi.workers.dev)
[![Visits](https://research-atlas.star-xussi.workers.dev/api/badge?metric=visits)](https://research-atlas.star-xussi.workers.dev)
[![Likes](https://research-atlas.star-xussi.workers.dev/api/badge?metric=likes)](https://research-atlas.star-xussi.workers.dev)

- **Live Atlas (Global / Cloudflare)**: https://research-atlas.star-xussi.workers.dev
- **Live Atlas (国内直连免梯子 / ModelScope Studio)**: https://www.modelscope.cn/studios/PromptImage/ResearchAtlas

> The **Visitors (独立访客人数)**, **Visits (累计访问人次)**, and **Likes (点赞数)** badges above sync live across both **Cloudflare** and **ModelScope Studio** via shared Cloudflare D1 (`research-atlas-engagement`) without altering counts on README views.

Open-source, zero-login scientific literature knowledge atlas for researchers — unifying an interactive **Research Landscape Knowledge Graph**, **Multi-Lane Technical Evolution Timeline**, **Institutional Output & Quality Analytics**, and browsable **Papers**, **Datasets**, and **Benchmarks** catalogs across multiple research domains.

---

## Live Domains & Corpus Statistics

> Last synced: **2026-12-03** · Automated monthly refresh across **2015–2026** official proceedings & journals (NeurIPS, ICML/PMLR, ICLR, AAAI, IJCAI, KDD, CVPR, ICCV, PVLDB, WWW, SIGMOD, ICDE, ACM MM, TPAMI, TKDE, TNNLS, IEEE TGRS, ISPRS JPRS, IEEE TITS, IJF, Applied Energy, etc.).

| Domain (研究领域) | Status | Span | Verified Papers | CCF-A | CAS Q1 | Citation & Lineage Links | Verified Institutions | Datasets / Benchmarks | Direct Link |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Remote Sensing Image Segmentation**<br>遥感影像分割 | Live | 2015–2026 | **773** | 164 | 643 | 6,951 | 586 | 16 / 10 | [Explore →](https://research-atlas.star-xussi.workers.dev/?domain=remote-sensing-image-segmentation) |
| **Time Series Forecasting**<br>时间序列预测 | Live | 2015–2026 | **2,689** | 1,195 | 1,431 | 13,854 | 898 | 14 / 10 | [Explore →](https://research-atlas.star-xussi.workers.dev/?domain=time-series-forecasting) |
| **Total (2 Live Domains)** | **Active** | **2015–2026** | **3,462** | **1,359** | **2,074** | **20,805** | **1,484\*** | **30 / 20** | [Cloudflare →](https://research-atlas.star-xussi.workers.dev) · [国内直连 →](https://www.modelscope.cn/studios/PromptImage/ResearchAtlas) |

*\*Note: Dual-tier journals such as TPAMI, TKDE, IJCV, TIP, and JMLR count toward both CCF-A and CAS Q1 columns; institution totals reflect per-domain verified organizations.*

### Venue Highlights by Domain
- **Remote Sensing Image Segmentation**: IEEE TGRS (`365`), ISPRS JPRS (`118`), JAG (`57`), AAAI (`39`), CVPR (`34`), IEEE TIP (`20`), RSE (`19`), IJCAI (`14`), TPAMI (`13`), IEEE GRSM (`13`), ACM MM (`13`), Information Fusion (`12`).
- **Time Series Forecasting**: AAAI (`223`), NeurIPS (`218`), Applied Energy (`194`), IEEE TITS (`193`), KDD (`176`), ICML (`172`), IJF (`165`), IJCAI (`136`), TKDE (`129`), CIKM (`117`), KBS (`117`), IEEE TII (`105`), ESWA (`93`), IEEE TSG (`91`), ICLR (`85`), InfoSci (`76`), TNNLS (`67`), Information Fusion (`63`), Neural Networks (`61`), WWW (`37`), PVLDB (`32`), TPAMI (`30`), ICDE (`28`), TMLR (`21`).

---

## Domain Roadmap / TODO (待扩展领域清单)

Each domain module requires 100% verified bibliographic records (no fabricated entries), structured taxonomy, curated datasets/benchmarks, citation lineage, and institutional analytics:

- [x] **Remote Sensing Image Segmentation** (遥感影像分割) — *773 papers · Live*
- [x] **Time Series Forecasting** (时间序列预测) — *2,689 papers · Live*
- [ ] **Multimodal LLMs & Vision–Language Models** (多模态大模型与视觉语言模型) — *CVPR / ICCV / NeurIPS / ICML / ICLR / ACL / EMNLP / TPAMI*
- [ ] **Autonomous AI Agents & Tool-Use Systems** (自主智能体与工具调用) — *NeurIPS / ICML / ICLR / ACL / EMNLP / AAAI / KDD*
- [ ] **3D Vision, Neural Rendering & Embodied AI** (三维视觉、神经渲染与具身智能) — *CVPR / ICCV / ECCV / SIGGRAPH / NeurIPS / RSS / CoRL / TPAMI*
- [ ] **Remote Sensing Object Detection & Geospatial VLMs** (遥感目标检测与地理空间视觉语言模型) — *IEEE TGRS / ISPRS JPRS / CVPR / ICCV / AAAI / TIP*
- [ ] **AI for Earth, Weather & Climate Modeling** (地球系统、气象与气候科学大模型) — *Nature / Science / NeurIPS / ICML / ICLR / KDD*
- [ ] **Graph Neural Networks & Graph Foundation Models** (图神经网络与图基础模型) — *NeurIPS / ICML / ICLR / KDD / WWW / TKDE*
- [ ] **RAG, Long-Context Reasoning & Test-Time Scaling** (检索增强生成与长上下文推理) — *ACL / EMNLP / NAACL / SIGIR / NeurIPS / ICLR*

> Want to propose or contribute a new research domain? Open a GitHub Issue or PR with target venues, taxonomy branches, and landmark papers!

---

## Architecture Highlights

- **Edge Static Atlas Delivery**: Domain corpora compile to minified JSON assets under `public/atlas/<slug>.json` via `npm run build:atlas`, served directly by Cloudflare Workers Static Assets (`env.ASSETS` + edge Brotli compression). This keeps the Worker JS script under **1 MiB gzip** regardless of how many domains or thousands of papers are added.
- **Permanent Engagement Counters**: Unique **Visitors** (deduplicated), total **Visits** (person-times), and **Likes** are persisted independently of code releases in a single shared **Cloudflare D1** database (`research-atlas-engagement`) synced across both Cloudflare Workers and ModelScope Studio, and reflected live in the GitHub README badges above.
- **Monthly Corpus Sync**: Automated for all live domains via [`.github/workflows/monthly-update.yml`](.github/workflows/monthly-update.yml).

## Run Locally (Cloudflare Workers runtime via `vinext`)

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

## Automated GitHub + Cloudflare CI/CD

Production deployment is connected directly via **Cloudflare Workers Builds** (`Star-Learning/ResearchAtlas` `main` branch → Worker `research-atlas`):

- Every push to `main` (and every merged monthly update PR) automatically builds (`npm run build:vinext`) and deploys (`npx vinext-cloudflare deploy --skip-build`) on Cloudflare Workers without requiring GitHub deploy secrets.
- Historical visitor, visit, and like counts live in Cloudflare D1 (`research-atlas-engagement`) and remain untouched across deployments.

Included GitHub Actions workflows:
- [`.github/workflows/monthly-update.yml`](.github/workflows/monthly-update.yml) — runs on the 1st of every month to harvest new CCF-A & CAS Q1 papers across all active domains, update the monthly date stamp, verify typecheck/build, and open a PR.
- [`.github/workflows/deploy-cloudflare.yml`](.github/workflows/deploy-cloudflare.yml) — manual `workflow_dispatch` fallback (or for forks configuring `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`).
- [`.github/workflows/deploy-modelscope.yml`](.github/workflows/deploy-modelscope.yml) — automatically mirrors `main` to a ModelScope Studio Docker Space (`Dockerfile.modelscope`, port `7860`, iframe-enabled, shared Cloudflare D1 REST stats) when `MODELSCOPE_TOKEN` and `MODELSCOPE_SPACE` are configured.

## Verification

```sh
npx cf workers types
npm run build:atlas
npm run typecheck
npm test
npm run build:vinext
npm run test:e2e
```
