import "dotenv/config";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { cpus, platform, release } from "node:os";
import { chromium, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { AtlasData } from "../lib/types";
import { performanceFixture } from "./viz-performance-fixture";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const round = process.argv[2] || "final",
  stress = process.argv.includes("--stress");
const dest =
  round === "final"
    ? "reports/visual-review/screenshots"
    : "reports/visual-review/" + round;
const ready: Record<string, string> = {
  timeline: '[data-testid="timeline-mark"]',
  landscape: '[data-testid="landscape-direction"]',
  graph: '[data-testid="graph-canvas"] canvas',
};
async function chart(page: Page, kind: string) {
  await page.goto(base + "/" + kind);
  await page.locator(ready[kind]).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await frames(page);
}
async function frames(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}
function stats(values: number[]) {
  const vs = [...values].sort((a, b) => a - b),
    at = (p: number) =>
      Math.round(
        vs[Math.min(vs.length - 1, Math.ceil(vs.length * p) - 1)] * 10,
      ) / 10;
  return {
    samples: values.length,
    medianMs: at(0.5),
    p95Ms: at(0.95),
    maxMs: at(1),
  };
}
async function main() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      acceptDownloads: true,
    });
    const login = await context.request.post(base + "/api/auth", {
      data: {
        email: process.env.OWNER_EMAIL,
        password: process.env.OWNER_PASSWORD,
      },
    });
    assert.ok(login.ok(), "Owner sign-in required to run browser acceptance");
    const data = (await (
      await context.request.get(base + "/api/atlas")
    ).json()) as AtlasData;
    assert.ok(
      data.papers.length && data.relations.length,
      "A populated academic atlas is required",
    );
    const page = await context.newPage(),
      errors: string[] = [],
      checks: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await mkdir(dest, { recursive: true });
    for (const kind of ["timeline", "landscape", "graph"]) {
      await chart(page, kind);
      await page.screenshot({
        path: dest + "/" + kind + "-desktop.png",
        fullPage: true,
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(()=>(document.querySelector(".sidebar")?.getBoundingClientRect().right || 0) <= 1);
      await frames(page);
      await page.screenshot({
        path: dest + "/" + kind + "-mobile.png",
        fullPage: true,
      });
      const overflowing = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 2,
      );
      assert.equal(overflowing, false, kind + " overflows mobile viewport");
      checks.push(
        kind + " desktop/mobile renders and stays within the viewport",
      );
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    await chart(page, "timeline");
    const svg = page.getByTestId("timeline-svg"),
      before = Number(await svg.getAttribute("width"));
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    expect(Number(await svg.getAttribute("width"))).toBeGreaterThan(before);
    await page.getByRole("button", { name: "Latest", exact: true }).click();
    await expect(
      page.getByLabel("Selected paper", { exact: true }),
    ).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "SVG", exact: true }).click();
    const vector = await download;
    assert.equal(vector.suggestedFilename(), "research-atlas-timeline.svg");
    const markup = await readFile((await vector.path())!, "utf8");
    assert.match(markup, /xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.doesNotMatch(markup, /data-fixed-lane-labels=""[^>]*transform=/);
    const pngDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "PNG", exact: true }).click();
    const raster = await pngDownload;
    assert.equal(raster.suggestedFilename(), "research-atlas-timeline.png");
    const png = await readFile((await raster.path())!);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), 2 * Number(await svg.getAttribute("width")));
    assert.equal(png.readUInt32BE(20), 2 * Number(await svg.getAttribute("height")));
    await page.getByLabel("Time basis").selectOption("preprint");
    await page.getByTestId("timeline-mark").first().waitFor();
    await page.getByLabel("Group by").selectOption("method");
    await expect(svg).toBeVisible();
    await page.getByRole("button", { name: "Lanes", exact: true }).click();
    const lane = page.locator(".viz-lane-choices input").first();
    await lane.uncheck();
    await expect(lane).not.toBeChecked();
    checks.push(
      "timeline zoom, latest publication, full SVG and PNG export, preprint time basis, method lanes and lane visibility",
    );
    await chart(page, "landscape");
    const branch = page.getByTestId("landscape-direction").first();
    await branch.click();
    const expand = page.getByRole("button", { name: "Expand direction" });
    await expect(expand).toBeVisible();
    await expand.click();
    await expect(
      page.getByRole("button", { name: "Up one level" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    const transform = await page
      .getByTestId("landscape-svg")
      .locator(":scope > g")
      .getAttribute("transform");
    assert.ok(transform?.includes("scale(1.35)"));
    await page.getByRole("button", { name: "Fit view" }).click();
    await page.getByRole("button", { name: "Up one level" }).click();
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    await page.getByLabel("Year from", { exact: true }).fill("9999");
    await expect(page.locator(".viz-match")).toHaveText("0 papers in view");
    checks.push(
      "landscape direction selection, subtree navigation, zoom/fit and year filter",
    );
    await chart(page, "graph");
    const rel = data.relations[0];
    await page.getByLabel("Graph layout").selectOption("force");
    await frames(page);
    await page.getByLabel("Graph layout").selectOption("hierarchy");
    await frames(page);
    await page.getByLabel("Graph layout").selectOption("cluster");
    await page.getByLabel("Focus paper").selectOption(rel.sourcePaperId);
    await expect(
      page.getByLabel("Selected paper", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Find path" }).click();
    await page.getByLabel("Path start").selectOption(rel.sourcePaperId);
    await page.getByLabel("Path end").selectOption(rel.targetPaperId);
    await page.getByRole("button", { name: "Trace path" }).click();
    await expect(page.locator(".viz-path-panel p")).toContainText(
      "1 connections",
    );
    await page.locator(".viz-relation-list button").first().click();
    await expect(page.locator(".viz-evidence")).toBeVisible();
    await page
      .getByRole("button", { name: "Edit relationship", exact: true })
      .click();
    await expect(
      page.getByRole("form", { name: "Relationship editor" }),
    ).toBeVisible();
    checks.push(
      "graph cluster, force and hierarchical layouts, neighbor focus, shortest path, edge evidence and authorized edit form",
    );
    assert.deepEqual(errors, [], "Browser runtime errors");
    await writeFile(
      dest + "/interaction-checks.json",
      JSON.stringify(
        {
          testedAt: new Date().toISOString(),
          browser: browser.version(),
          privateDatabaseRecords: {
            papers: data.papers.length,
            relations: data.relations.length,
            directions: data.directions.length,
          },
          checks,
          errors,
        },
        null,
        2,
      ),
    );
    console.log("Visual acceptance checks passed:", checks.length);
    if (stress) {
      const fixture = performanceFixture(),
        payload = JSON.stringify(fixture);
      await page.route("**/api/atlas*", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: payload,
        }),
      );
      const timings: Record<string, unknown> = {};
      const urlMoves: number[] = [];
      for (const kind of [
        "timeline",
        "landscape",
        "graph",
        "timeline",
        "landscape",
        "graph",
      ]) {
        const start = performance.now();
        await chart(page, kind);
        urlMoves.push(performance.now() - start);
      }
      timings.routeToChartReady = stats(urlMoves);
      await chart(page, "timeline");
      const marks = await page.getByTestId("timeline-mark").count();
      assert.ok(marks < 4800 && marks > 0);
      const zoomSamples: number[] = [],
        searchSamples: number[] = [];
      for (let i = 0; i < 12; i++) {
        const t = performance.now();
        await page
          .getByRole("button", {
            name: i % 2 ? "Zoom out" : "Zoom in",
            exact: true,
          })
          .click();
        await frames(page);
        zoomSamples.push(performance.now() - t);
      }
      timings.timelineZoomClickToPaint = stats(zoomSamples);
      for (let i = 0; i < 12; i++) {
        const t = performance.now();
        await page
          .getByLabel("Search visualization")
          .fill(i % 2 ? "" : "Perf publication 04799");
        await expect(page.locator(".viz-match")).toHaveText(
          i % 2 ? "4,800 papers in view" : "1 paper in view",
        );
        await frames(page);
        searchSamples.push(performance.now() - t);
      }
      timings.debouncedPaperSearch = stats(searchSamples);
      await chart(page, "landscape");
      const first = page.getByTestId("landscape-direction").first();
      await first.click();
      const t = performance.now();
      await page.getByRole("button", { name: "Expand direction" }).click();
      await page.getByRole("button", { name: "Up one level" }).waitFor();
      await frames(page);
      timings.expandDirectionMs = Math.round(performance.now() - t);
      await chart(page, "graph");
      const clusterOptions = page.getByLabel("Explore cluster");
      await clusterOptions.selectOption("root-0");
      await page.getByLabel("Focus paper").waitFor();
      await frames(page);
      const graphZoom: number[] = [];
      for (let i = 0; i < 12; i++) {
        const t = performance.now();
        await page
          .getByRole("button", {
            name: i % 2 ? "Zoom out" : "Zoom in",
            exact: true,
          })
          .click();
        await frames(page);
        graphZoom.push(performance.now() - t);
      }
      timings.graphZoomClickToPaint = stats(graphZoom);
      const bounds = await page.getByTestId("graph-canvas").boundingBox();
      assert.ok(bounds);
      await page.evaluate(() => {
        const w = window as unknown as {
          vizSampler: { frames: number[]; active: boolean };
        };
        const sampler = { frames: [] as number[], active: true };
        w.vizSampler = sampler;
        void (async () => {
          let previous = window.performance.now();
          while (sampler.active) {
            const time = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
            if (sampler.active) sampler.frames.push(time - previous);
            previous = time;
          }
        })();
      });
      const x = bounds.x + 16,
        y = bounds.y + 16;
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let i = 0; i < 8; i++) {
        await page.mouse.move(x + (i % 2 ? 8 : 125), y + 64, { steps: 6 });
      }
      await page.mouse.up();
      const samples = await page.evaluate(() => {
        const w = window as unknown as {
          vizSampler: { frames: number[]; active: boolean };
        };
        w.vizSampler.active = false;
        return w.vizSampler.frames.slice(1);
      });
      timings.graphDragFrameIntervals = stats(samples);
      await mkdir("reports/performance", { recursive: true });
      await writeFile(
        "reports/performance/visualizations.json",
        JSON.stringify(
          {
            testedAt: new Date().toISOString(),
            fixture:
              "Browser-only synthetic payload injected at the authenticated atlas read endpoint. No database rows written.",
            sample: {
              papers: 4800,
              directions: 240,
              edges: 9600,
              payloadBytes: Buffer.byteLength(payload),
              timelineMarksAtFit: marks,
              graphNodesPerExpandedPage: 120,
            },
            browser: browser.version(),
            host: { os: platform() + " " + release(), cpu: cpus()[0].model },
            viewport: "1440×1000",
            timings,
            errors,
          },
          null,
          2,
        ),
      );
      console.log("Visualization load benchmark", JSON.stringify(timings));
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
