"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { scaleLinear, range, max, min, group } from "d3";
import {
  ArrowDown,
  ArrowUp,
  Download,
  GitBranch,
  Layers,
  ListFilter,
  MoveHorizontal,
  SkipForward,
  X,
} from "lucide-react";
import {
  assignLanes,
  buildLanes,
  pretty,
  relatedPapers,
  short,
  timeOf,
  titleOf,
  venueLabel,
} from "@/lib/visualization/model";
import type {
  Clock,
  Hierarchy,
  LaneMode,
  VPaper,
  VizData,
  VizFilters,
} from "@/lib/visualization/model";
import { Choice, Empty, useWidth, ZoomBar } from "./shared";
import { useLocale } from "@/components/shared/Language";

type Props = {
  data: VizData;
  papers: VPaper[];
  tree: Hierarchy;
  filters: VizFilters;
  clock: Clock;
  setClock: (v: Clock) => void;
  selected: string;
  onSelect: (id: string) => void;
};

type Entry = {
  paper: VPaper;
  time: NonNullable<ReturnType<typeof timeOf>>;
  laneId: string;
};

const clocks = {
  publication: "Publication date",
  preprint: "Preprint date",
  updated: "Last updated",
};

const arcColors: Record<string, string> = {
  EXTENDS: "#38bdf8",
  INSPIRED_BY: "#a78bfa",
  COMPARES_WITH: "#fbbf24",
  SAME_FAMILY: "#2dd4bf",
  CITES: "#94a3b8",
  RELATED_TO: "#f472b6",
};

function wrap(text: string, limit: number): string[] {
  if (/\p{Script=Han}/u.test(text)) {
    const width = Math.floor(limit * 0.62);
    const chars = Array.from(text);
    return Array.from({ length: Math.ceil(chars.length / width) }, (_, i) =>
      chars.slice(i * width, (i + 1) * width).join(""),
    );
  }
  const words = text.replace(/ & /g, " & ").split(" "),
    lines: string[] = [""];
  for (const w of words) {
    const i = lines.length - 1;
    if (lines[i] && (lines[i] + " " + w).length > limit) lines.push(w);
    else lines[i] = (lines[i] + " " + w).trim();
  }
  return lines;
}

function download(blob: Blob, format: "svg" | "png") {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `research-atlas-timeline.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

async function exportTimeline(svg: SVGSVGElement, format: "svg" | "png") {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.removeAttribute("class");
  copy.querySelector("[data-fixed-lane-labels]")?.removeAttribute("transform");
  const vector = new Blob([new XMLSerializer().serializeToString(copy)], {
    type: "image/svg+xml;charset=utf-8",
  });
  if (format === "svg") {
    download(vector, format);
    return;
  }

  const source = URL.createObjectURL(vector);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const scale = Math.min(
      2,
      8192 / width,
      8192 / height,
      Math.sqrt(16_000_000 / (width * height)),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(width * scale));
    canvas.height = Math.max(1, Math.floor(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!png) throw new Error("Canvas export failed");
    download(png, format);
  } finally {
    URL.revokeObjectURL(source);
  }
}

export default function Timeline({
  data,
  papers,
  tree,
  filters,
  clock,
  setClock,
  selected,
  onSelect,
}: Props) {
  const { t, term, number: formatNumber } = useLocale();
  const frame = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null),
    viewport = useWidth(frame);

  const [zoom, setZoom] = useState(1),
    [mode, setMode] = useState<LaneMode>("overview"),
    [manage, setManage] = useState(false),
    [showArcs, setShowArcs] = useState(true);
  const [hidden, setHidden] = useState<string[]>([]),
    [order, setOrder] = useState<string[]>([]),
    [cluster, setCluster] = useState<Entry[]>([]);
  const [clusterLimit, setClusterLimit] = useState(36);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<"" | "svg" | "png">("");
  const labels = useRef<SVGGElement>(null);
  const [hover, setHover] = useState<{
    entry: Entry;
    x: number;
    y: number;
  } | null>(null);
  const [focusDirection, setFocusDirection] = useState("");
  const drag = useRef<{ start: number; scroll: number } | null>(null);
  const direction = focusDirection || filters.direction;

  const allLanes = useMemo(
    () => buildLanes(data, tree, mode, direction, filters.domain),
    [data, tree, mode, direction, filters.domain],
  );

  const entries = useMemo(() => {
    const valid: Entry[] = [];
    let missing = 0;
    for (const paper of papers) {
      if (
        mode === "direction" &&
        direction &&
        !paper.directionIds.some((id) =>
          tree.parents.get(id)?.includes(direction),
        )
      )
        continue;
      const time = timeOf(paper, clock);
      if (!time) {
        missing++;
        continue;
      }
      for (const laneId of assignLanes(paper, allLanes, tree, mode))
        valid.push({ paper, time, laneId });
    }
    return {
      valid: valid.sort(
        (a, b) =>
          a.time.value - b.time.value || a.paper.id.localeCompare(b.paper.id),
      ),
      missing,
    };
  }, [papers, clock, tree, allLanes, mode, direction]);

  const grouped = useMemo(
    () => group(entries.valid, (e) => e.laneId),
    [entries],
  );

  const lanes = useMemo(() => {
    const pilotOrder = [
      "Semantic Segmentation",
      "Domain Adaptation",
      "Domain Generalization",
      "Multimodal",
      "Open-Vocabulary",
      "Change Detection",
      "Foundation Model",
      "Planetary",
    ];
    const rank = (id: string) => {
      if (order.includes(id)) return order.indexOf(id);
      const index = allLanes.findIndex((l) => l.id === id),
        name = allLanes[index].name;
      const preset =
        mode === "overview"
          ? pilotOrder.findIndex((k) => name === k || name.startsWith(k + " "))
          : -1;
      return 10000 + (preset < 0 ? 1000 + index : preset);
    };
    return allLanes
      .filter(
        (l) =>
          grouped.has(l.id) ||
          (l.id !== "__other" &&
            !l.name.match(
              /^Domain Adaptation.*Generalization|Benchmark|Dataset/i,
            ) &&
            mode === "overview"),
      )
      .sort((a, b) => rank(a.id) - rank(b.id));
  }, [allLanes, grouped, order, mode]);

  const visible = useMemo(
    () => lanes.filter((l) => !hidden.includes(l.id)),
    [lanes, hidden],
  );

  const visibleEntries = useMemo(() => {
    const laneIds = new Set(visible.map((lane) => lane.id));
    return entries.valid.filter((entry) => laneIds.has(entry.laneId));
  }, [entries, visible]);

  const yearMin = min(visibleEntries, (e) => e.time.year),
    yearMax = max(visibleEntries, (e) => e.time.year);
  const first = yearMin ?? 2000,
    last = yearMax ?? first;
  const width = Math.round(Math.max(880, viewport) * zoom),
    labelWidth = viewport < 590 ? 132 : 162,
    cardW = 132,
    rowH = 92,
    top = 68,
    height = top + visible.length * rowH + 18;

  const x = useMemo(
    () => scaleLinear([first, last + 1], [labelWidth + 24, width - 80]),
    [first, last, width, labelWidth],
  );

  const layout = useMemo(
    () =>
      visible.map((l) => {
        const laneEntries = grouped.get(l.id) || [];
        const marks: { x: number; row: number; items: Entry[] }[] = [];
        const tracks = [-Infinity, -Infinity];
        const minGap = cardW + 8;
        for (const e of laneEntries) {
          const pos = x(e.time.value);
          const lane =
            tracks[0] + minGap < pos ? 0 : tracks[1] + minGap < pos ? 1 : -1;
          if (lane >= 0) {
            marks.push({ x: pos, row: lane, items: [e] });
            tracks[lane] = pos;
          } else {
            const lastMark = marks[marks.length - 1];
            lastMark.items.push(e);
          }
        }
        return { lane: l, marks };
      }),
    [visible, grouped, x],
  );

  // Map each paperId to its primary rendered SVG coordinate for drawing lineage arcs
  const paperCoords = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    layout.forEach(({ marks }, i) => {
      const laneY = top + i * rowH;
      for (const mark of marks) {
        const py = laneY + (mark.row ? 64 : 24);
        for (const item of mark.items) {
          if (!map.has(item.paper.id)) {
            map.set(item.paper.id, { x: mark.x, y: py });
          }
        }
      }
    });
    return map;
  }, [layout, top, rowH]);

  const activeFocusId = hover?.entry.paper.id || selected;

  const activeArcs = useMemo(() => {
    if (!showArcs || !activeFocusId) return [];
    const origin = paperCoords.get(activeFocusId);
    if (!origin) return [];
    return data.relations
      .filter(
        (r) =>
          (r.sourcePaperId === activeFocusId || r.targetPaperId === activeFocusId) &&
          paperCoords.has(r.sourcePaperId) &&
          paperCoords.has(r.targetPaperId) &&
          r.sourcePaperId !== r.targetPaperId,
      )
      .map((r) => {
        const a = paperCoords.get(r.sourcePaperId)!;
        const b = paperCoords.get(r.targetPaperId)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const lift = Math.min(72, Math.max(24, dist * 0.22));
        const mx = (a.x + b.x) / 2;
        const my = Math.min(a.y, b.y) - lift;
        return {
          id: r.id,
          type: r.relationType,
          color: arcColors[r.relationType] || "#94a3b8",
          d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`,
          isTechnical: r.relationType !== "CITES",
        };
      });
  }, [showArcs, activeFocusId, paperCoords, data.relations]);

  const years = range(
    first,
    last + 1,
    Math.max(
      1,
      Math.ceil(
        (last - first + 1) / Math.max(3, Math.floor((width - labelWidth) / 68)),
      ),
    ),
  );

  const yearCounts = useMemo(() => {
    const map = new Map<number, Set<string>>();
    for (const e of visibleEntries) {
      if (!map.has(e.time.year)) map.set(e.time.year, new Set());
      map.get(e.time.year)!.add(e.paper.id);
    }
    return map;
  }, [visibleEntries]);

  const peak = Math.max(1, ...[...yearCounts.values()].map((s) => s.size));
  const neighbors = useMemo(
    () => relatedPapers(activeFocusId, data.relations),
    [activeFocusId, data.relations],
  );
  const methodNames = useMemo(
    () => new Map(data.methods.map((m) => [m.id, term(m.category || m.name)])),
    [data.methods, term],
  );

  const meta = (e: Entry) =>
    [
      e.time.label,
      venueLabel(e.paper.venue),
      ...e.paper.methodIds.slice(0, 1).map((id) => methodNames.get(id)),
    ]
      .filter(Boolean)
      .join(" · ");

  const changeZoom = (factor: number) => {
    const old = frame.current?.scrollLeft || 0,
      newZoom = Math.min(
        12,
        Math.max(1, Math.round(zoom * factor * 100) / 100),
      );
    setZoom(newZoom);
    requestAnimationFrame(() => {
      if (frame.current)
        frame.current.scrollLeft = Math.max(
          0,
          ((old + viewport / 2) * newZoom) / zoom - viewport / 2,
        );
    });
  };

  const latest = () => {
    const e = visibleEntries.at(-1);
    if (e) {
      onSelect(e.paper.id);
      frame.current?.scrollTo({
        left: x(e.time.value) - viewport / 2,
        behavior: "smooth",
      });
    }
  };

  async function save(format: "svg" | "png") {
    if (!svg.current) return;
    setExportError("");
    setExporting(true);
    try {
      await exportTimeline(svg.current, format);
    } catch {
      setExportError(format);
    } finally {
      setExporting(false);
    }
  }

  const move = (id: string, delta: number) => {
    const ids = lanes.map((l) => l.id),
      i = ids.indexOf(id),
      j = i + delta;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setOrder(ids);
  };

  useEffect(() => {
    setHover(null);
    setCluster([]);
  }, [filters, clock, mode]);

  const activeArcTypes = [...new Set(activeArcs.map((a) => a.type))];

  return (
    <>
      <div className="viz-controlbar">
        <Choice
          label={t("Time basis")}
          value={clock}
          change={(v) => setClock(v as Clock)}
        >
          {Object.entries(clocks).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </Choice>
        <Choice
          label={t("Group by")}
          value={mode}
          change={(v) => setMode(v as LaneMode)}
        >
          <option value="overview">{t("Domain lanes")}</option>
          <option value="direction">{t("Direction lanes")}</option>
          <option value="method">{t("Method families")}</option>
        </Choice>
        {mode === "direction" && (
          <Choice
            label={t("Lane focus")}
            value={direction}
            change={setFocusDirection}
          >
            <option value="">{t("All directions")}</option>
            {data.directions
              .filter((d) => !filters.domain || d.domainId === filters.domain)
              .map((d) => (
                <option value={d.id} key={d.id}>
                  {term(d.name)}
                </option>
              ))}
          </Choice>
        )}
        <button
          className={"viz-tool" + (manage ? " is-active" : "")}
          aria-expanded={manage}
          onClick={() => setManage(!manage)}
        >
          <Layers size={14} /> {t("Lanes")}
        </button>
        <button
          className={"viz-tool" + (showArcs ? " is-active" : "")}
          aria-pressed={showArcs}
          onClick={() => setShowArcs((v) => !v)}
          title={t("Show lineage arcs on hover or selection")}
        >
          <GitBranch size={14} /> {t("Lineage arcs")}
        </button>
        <div className="viz-controls-end">
          <button
            className="viz-tool"
            disabled={!visibleEntries.length}
            onClick={latest}
          >
            <SkipForward size={14} /> {t("Latest")}
          </button>
          {(["svg", "png"] as const).map((format) => (
            <button
              key={format}
              className="viz-tool"
              disabled={!visibleEntries.length || exporting}
              onClick={() => void save(format)}
            >
              <Download size={14} /> {format.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {exportError && (
        <p className="error" role="alert">
          {t("The {format} download could not be created. Try again.", {
            format: exportError.toUpperCase(),
          })}
        </p>
      )}

      {manage && (
        <div className="viz-lane-choices">
          {lanes.map((l, i) => (
            <div key={l.id}>
              <label>
                <input
                  type="checkbox"
                  checked={!hidden.includes(l.id)}
                  onChange={() =>
                    setHidden((v) =>
                      v.includes(l.id)
                        ? v.filter((id) => id !== l.id)
                        : [...v, l.id],
                    )
                  }
                />
                {term(l.name)}
              </label>
              <button
                aria-label={t("Move {name} up", { name: term(l.name) })}
                disabled={i === 0}
                onClick={() => move(l.id, -1)}
              >
                <ArrowUp size={12} />
              </button>
              <button
                aria-label={t("Move {name} down", { name: term(l.name) })}
                disabled={i === lanes.length - 1}
                onClick={() => move(l.id, 1)}
              >
                <ArrowDown size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {!visibleEntries.length ? (
        <Empty>
          {entries.missing
            ? t("{count} papers have no recorded {date}", {
                count: formatNumber(entries.missing),
                date: t(clocks[clock]).toLowerCase(),
              })
            : t("No publications in the visible lanes")}
        </Empty>
      ) : (
        <div className="viz-timeline-wrap">
          <div className="viz-figure-head">
            <div>
              <div className="viz-eyebrow">
                <i /> {t("Publication chronology")}
              </div>
              <strong>
                {first}
                {first !== last ? " — " + last : ""}
              </strong>
            </div>
            <ZoomBar
              plus={() => changeZoom(1.55)}
              minus={() => changeZoom(1 / 1.55)}
              fit={() => {
                setZoom(1);
                frame.current?.scrollTo({ left: 0, behavior: "smooth" });
              }}
            />
          </div>

          {activeArcs.length > 0 && (
            <div className="viz-arc-bar">
              <GitBranch size={13} color="#38bdf8" />
              <span>
                {t("{count} lineage links highlighted", {
                  count: formatNumber(activeArcs.length),
                })}
              </span>
              {activeArcTypes.map((type) => (
                <span key={type} className="viz-arc-pill">
                  <i style={{ background: arcColors[type] || "#94a3b8" }} />
                  {t(pretty(type))}
                </span>
              ))}
            </div>
          )}

          <div
            className="viz-timeline-scroll"
            ref={frame}
            onScroll={(e) =>
              labels.current?.setAttribute(
                "transform",
                "translate(" + e.currentTarget.scrollLeft + " 0)",
              )
            }
            onWheel={(e) => {
              if (e.ctrlKey || e.altKey) {
                e.preventDefault();
                changeZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2);
              }
            }}
            onPointerDown={(e) => {
              if (
                (e.target as Element).closest('[role="button"]') ||
                e.pointerType === "touch"
              )
                return;
              drag.current = {
                start: e.clientX,
                scroll: frame.current!.scrollLeft,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current && frame.current)
                frame.current.scrollLeft =
                  drag.current.scroll - (e.clientX - drag.current.start);
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          >
            <svg
              ref={svg}
              data-testid="timeline-svg"
              aria-label={t("Publication chronology by research lane")}
              width={width}
              height={height}
              style={{ display: "block" }}
              fontFamily="Inter,Arial,Microsoft YaHei,sans-serif"
            >
              <defs>
                {Object.entries(arcColors).map(([type, color]) => (
                  <marker
                    key={type}
                    id={`tl-arrow-${type}`}
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 2 L 8 5 L 1 8 z" fill={color} />
                  </marker>
                ))}
              </defs>
              <title>
                {t("Research Atlas")} · {t(clocks[clock])} · {first}–{last}
              </title>
              <rect width={width} height={height} fill="#080d18" />

              {years.map((year) => (
                <g key={year}>
                  <line
                    x1={x(year)}
                    y1={24}
                    x2={x(year)}
                    y2={height}
                    stroke="#1e2d44"
                    strokeDasharray="2 5"
                  />
                  <text
                    x={x(year)}
                    y={20}
                    textAnchor="middle"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontSize={11}
                    fontWeight={600}
                    fill="#94a3b8"
                  >
                    {year}
                  </text>
                </g>
              ))}

              {[...yearCounts].map(([year, s]) => (
                <rect
                  key={year}
                  x={x(year) - 2}
                  y={55 - (s.size / peak) * 22}
                  width={Math.max(
                    5,
                    Math.min(40, (x(year + 1) - x(year)) * 0.64),
                  )}
                  height={(s.size / peak) * 22}
                  rx={3}
                  fill="#38bdf8"
                  fillOpacity={0.42}
                  stroke="#38bdf8"
                  strokeOpacity={0.35}
                >
                  <title>
                    {year} · {t("{count} papers", { count: formatNumber(s.size) })}
                  </title>
                </rect>
              ))}

              {layout.map(({ lane, marks }, i) => {
                const y = top + i * rowH;
                return (
                  <g key={lane.id} data-lane={lane.id}>
                    <rect
                      x={0}
                      y={y}
                      width={width}
                      height={rowH}
                      fill={i % 2 ? "#0e1a2e" : "#0b1424"}
                      opacity={0.75}
                    />
                    <line x1={0} x2={width} y1={y} y2={y} stroke="#1a263a" />
                    <line
                      x1={labelWidth + 10}
                      x2={width - 10}
                      y1={y + rowH / 2}
                      y2={y + rowH / 2}
                      stroke={lane.color}
                      opacity={0.18}
                      strokeDasharray="3 5"
                    />
                    {marks.map((mark, j) => {
                      const item = mark.items[0],
                        many = mark.items.length > 1,
                        highlight = mark.items.some(
                          (e) => e.paper.id === activeFocusId,
                        ),
                        near = mark.items.some((e) =>
                          neighbors.has(e.paper.id),
                        ),
                        py = y + (mark.row ? 64 : 24),
                        px = mark.x,
                        cites = item.paper.citationCount || 0,
                        isSeminal = !many && cites >= 1000,
                        dotR = many
                          ? 7.2
                          : Math.min(6.4, 3.8 + Math.log10(cites + 10) * 0.62);

                      const activate = () => {
                        if (many) {
                          setCluster(mark.items);
                          setClusterLimit(36);
                          setHover(null);
                        } else {
                          onSelect(item.paper.id);
                          setCluster([]);
                        }
                      };

                      const pillW = Math.min(cardW, width - px + 4);

                      return (
                        <g
                          key={j}
                          className="viz-tl-mark"
                          role="button"
                          tabIndex={0}
                          aria-label={
                            many
                              ? t("{count} publications near {year}", {
                                  count: formatNumber(mark.items.length),
                                  year: item.time.year,
                                })
                              : titleOf(item.paper)
                          }
                          data-testid="timeline-mark"
                          style={{ cursor: "pointer" }}
                          onClick={activate}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              activate();
                            }
                          }}
                          onPointerEnter={(e) => {
                            if (!many && e.pointerType !== "touch")
                              setHover({
                                entry: item,
                                x: e.clientX,
                                y: e.clientY,
                              });
                          }}
                          onPointerLeave={() => setHover(null)}
                          opacity={
                            activeFocusId && !highlight && !near ? 0.36 : 1
                          }
                        >
                          <title>
                            {many
                              ? mark.items
                                  .map((e) => titleOf(e.paper))
                                  .slice(0, 10)
                                  .join("\n")
                              : item.paper.title + " · " + meta(item)}
                          </title>
                          {highlight && (
                            <rect
                              className="viz-pulse-ring"
                              x={px - 10}
                              y={py - 16}
                              width={pillW + 6}
                              height={42}
                              rx={8}
                              fill="none"
                              stroke={lane.color}
                              strokeWidth={1.6}
                              strokeOpacity={0.7}
                            />
                          )}
                          <rect
                            className="viz-tl-card"
                            x={px - 8}
                            y={py - 13}
                            width={pillW}
                            height={36}
                            rx={6}
                            fill={
                              highlight
                                ? lane.color
                                : near
                                  ? lane.color
                                  : "#111c2e"
                            }
                            fillOpacity={highlight ? 0.28 : near ? 0.16 : 0.94}
                            stroke={
                              highlight
                                ? "#ffffff"
                                : near
                                  ? lane.color
                                  : lane.color
                            }
                            strokeWidth={highlight ? 1.4 : 1}
                            strokeOpacity={highlight ? 0.95 : near ? 0.85 : 0.28}
                          />
                          {isSeminal && (
                            <circle
                              cx={px}
                              cy={py}
                              r={dotR + 2.8}
                              fill="none"
                              stroke="#fbbf24"
                              strokeOpacity={0.65}
                              strokeWidth={1.1}
                            />
                          )}
                          <circle
                            cx={px}
                            cy={py}
                            r={dotR}
                            fill={lane.color}
                            fillOpacity={many ? 0.22 : 1}
                            stroke={highlight ? "#fff" : lane.color}
                            strokeWidth={highlight ? 1.8 : 1.3}
                          />
                          {many && (
                            <circle cx={px} cy={py} r={2.5} fill={lane.color} />
                          )}
                          {!many && item.paper.codeUrl && (
                            <circle
                              cx={px - 8 + pillW - 7}
                              cy={py - 5}
                              r={2.4}
                              fill="#2dd4bf"
                            />
                          )}
                          <text
                            x={px + 11}
                            y={py + 3.5}
                            fill={
                              many
                                ? lane.color
                                : highlight
                                  ? "#ffffff"
                                  : "#e2edf7"
                            }
                            fontWeight={600}
                            fontSize={11.2}
                          >
                            {many
                              ? t("{count} papers", {
                                  count: formatNumber(mark.items.length),
                                })
                              : short(
                                  titleOf(item.paper),
                                  Math.min(
                                    18,
                                    Math.max(
                                      6,
                                      Math.floor((pillW - 22) / 6.2),
                                    ),
                                  ),
                                )}
                          </text>
                          <text
                            x={px + 11}
                            y={py + 16.5}
                            fill="#94a3b8"
                            fontSize={9.4}
                          >
                            {many
                              ? t("{year} · grouped", { year: item.time.year })
                              : short(
                                  [
                                    item.time.year,
                                    venueLabel(item.paper.venue),
                                    cites >= 1000
                                      ? `${(cites / 1000).toFixed(1)}k`
                                      : cites > 0
                                        ? String(cites)
                                        : null,
                                  ]
                                    .filter(Boolean)
                                    .join(" · "),
                                  Math.min(
                                    22,
                                    Math.max(
                                      6,
                                      Math.floor((pillW - 20) / 5.2),
                                    ),
                                  ),
                                )}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* Animated technical & citation lineage arcs across lanes */}
              {activeArcs.length > 0 && (
                <g pointerEvents="none">
                  {activeArcs.map((arc) => (
                    <path
                      key={arc.id}
                      d={arc.d}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={arc.isTechnical ? 2.1 : 1.3}
                      strokeOpacity={arc.isTechnical ? 0.92 : 0.52}
                      className={arc.isTechnical ? "viz-arc-flow" : undefined}
                      markerEnd={`url(#tl-arrow-${arc.type})`}
                    />
                  ))}
                </g>
              )}

              {/* Sticky left lane column */}
              <g ref={labels} data-fixed-lane-labels="">
                <rect width={labelWidth} height={top} fill="#0c1424" />
                <line
                  x1={labelWidth}
                  x2={labelWidth}
                  y1={0}
                  y2={height}
                  stroke="#1f2f47"
                />
                <text
                  x={17}
                  y={36}
                  fontSize={9.5}
                  fontWeight={700}
                  fill="#64748b"
                  letterSpacing="1.4"
                >
                  {t("RESEARCH LANES")}
                </text>
                {layout.map(({ lane }, i) => {
                  const y = top + i * rowH,
                    words = wrap(term(lane.name), viewport < 590 ? 15 : 19);
                  return (
                    <g key={lane.id}>
                      <rect
                        x={0}
                        y={y + 1}
                        width={labelWidth}
                        height={rowH - 1}
                        fill="#0c1424"
                      />
                      <rect
                        x={12}
                        y={y + 19}
                        width={3.5}
                        height={Math.min(44, words.length * 14 + 8)}
                        rx={2}
                        fill={lane.color}
                      />
                      <text
                        x={23}
                        y={y + 27}
                        fill="#e2edf7"
                        fontWeight={600}
                        fontSize={11.5}
                      >
                        {words.slice(0, 3).map((line, k) => (
                          <tspan key={k} x={23} dy={k ? 14 : 0}>
                            {line}
                          </tspan>
                        ))}
                      </text>
                      <text
                        x={23}
                        y={
                          y +
                          Math.min(68, 44 + 14 * (Math.min(3, words.length) - 1))
                        }
                        fill="#7c93aa"
                        fontSize={10}
                      >
                        {t("{count} papers", {
                          count: formatNumber(grouped.get(lane.id)?.length || 0),
                        })}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="viz-foot">
            <span>
              <MoveHorizontal size={13} />{" "}
              {t(
                "Drag to pan · Ctrl+Wheel to zoom · Hover or select a paper to trace lineage",
              )}
            </span>
            <span>
              {t("{count} lanes", { count: formatNumber(visible.length) })} ·{" "}
              {Math.round(zoom * 100)}%
              {entries.missing > 0
                ? " · " +
                  t("{count} undated", { count: formatNumber(entries.missing) })
                : ""}
            </span>
          </div>
        </div>
      )}

      {hover && (
        <div
          className="viz-tooltip"
          style={{
            left: Math.max(10, Math.min(hover.x + 14, window.innerWidth - 328)),
            top: Math.max(8, Math.min(hover.y + 18, window.innerHeight - 160)),
          }}
        >
          <strong>{hover.entry.paper.title}</strong>
          <div className="viz-tooltip-meta">
            <span>{meta(hover.entry)}</span>
            {typeof hover.entry.paper.citationCount === "number" && (
              <span>
                · {formatNumber(hover.entry.paper.citationCount)} {t("Citations")}
              </span>
            )}
            {hover.entry.paper.codeUrl && <span>· Code</span>}
          </div>
          {hover.entry.paper.abstract && (
            <div className="viz-tooltip-desc">{hover.entry.paper.abstract}</div>
          )}
        </div>
      )}

      {cluster.length > 0 && (
        <div className="viz-expanded-list">
          <div className="viz-list-title">
            <ListFilter size={15} />
            <strong>
              {t("{count} publications in this group", {
                count: formatNumber(cluster.length),
              })}
            </strong>
            <button
              aria-label={t("Close publication group")}
              onClick={() => setCluster([])}
            >
              <X size={15} />
            </button>
          </div>
          <div>
            {cluster.slice(0, clusterLimit).map((e) => (
              <button key={e.paper.id} onClick={() => onSelect(e.paper.id)}>
                <span>{titleOf(e.paper)}</span>
                <small>{meta(e)}</small>
              </button>
            ))}
            {cluster.length > clusterLimit && (
              <button
                className="viz-text-action"
                onClick={() => setClusterLimit((n) => n + 36)}
              >
                {t("Show more publications")}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
