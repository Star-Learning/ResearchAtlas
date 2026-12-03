import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "research-atlas",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-02",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      headSamplingRate: 1,
      logs: {
        enabled: true,
        persist: true,
        invocationLogs: true,
      },
      traces: {
        enabled: true,
        persist: true,
        headSamplingRate: 0.25,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/atlas/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      ENGAGEMENT_DB: bindings.d1({
        id: "5540c51a-743f-41a5-9b8a-743d0e96d05c",
        name: "research-atlas-engagement",
      }),
    },
  }),
});
