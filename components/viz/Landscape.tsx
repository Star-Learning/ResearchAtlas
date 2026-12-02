"use client";

import { matchesTerm } from "@/lib/i18n/messages";
import { useEffect, useMemo, useRef, useState } from "react";
import { drag, select, zoom, zoomIdentity, zoomTransform } from "d3";
import type { ZoomBehavior } from "d3";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  GitBranch,
  Move,
  Plus,
  Quote,
} from "lucide-react";
import {
  colorAt,
  paperDirections,
  short,
  titleOf,
} from "@/lib/visualization/model";
import type {
  Hierarchy,
  VDirection,
  VPaper,
  VizData,
  VizFilters,
} from "@/lib/visualization/model";
import { EASE_OUT_EXPO } from "@/components/shared/Motion";
import { Empty, useWidth, ZoomBar } from "./shared";
import { useLocale } from "@/components/shared/Language";

type Props = {
  data: VizData;
  papers: VPaper[];
  tree: Hierarchy;
  filters: VizFilters;
  onSelect: (id: string) => void;
};

type Point = { x: number; y: number };

function labelLines(text: string, limit = 21) {
  if (/\p{Script=Han}/u.test(text)) {
    const width = Math.floor(limit * 0.58);
    const chars = Array.from(text);
    return Array.from({ length: Math.ceil(chars.length / width) }, (_, i) =>
      chars.slice(i * width, (i + 1) * width).join(""),
    );
  }
  const lines = [""];
  for (const w of text.split(" ")) {
    const i = lines.length - 1;
    if (lines[i] && (lines[i] + " " + w).length > limit) lines.push(w);
    else lines[i] = (lines[i] + " " + w).trim();
  }
  return lines;
}

export default function Landscape({
  data,
  papers,
  tree,
  filters,
  onSelect,
}: Props) {
  const { t, term, number: formatNumber } = useLocale();
  const box = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null),
    layer = useRef<SVGGElement>(null),
    behavior = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const realWidth = useWidth(box),
    compact = realWidth < 590,
    w = Math.max(realWidth, 300),
    h = compact ? 550 : 490,
    cx = w / 2,
    cy = compact ? 48 : h / 2 - 4;

  const [focus, setFocus] = useState(""),
    [chosen, setChosen] = useState(""),
    [page, setPage] = useState(0),
    [offsets, setOffsets] = useState<Record<string, Point>>({}),
    [paperLimit, setPaperLimit] = useState(12),
    [sortBy, setSortBy] = useState<"citations" | "year">("citations"),
    [tip, setTip] = useState<{
      title: string;
      meta: string;
      desc?: string;
      x: number;
      y: number;
    } | null>(null);

  useEffect(() => {
    setFocus(filters.direction);
    setChosen(filters.direction);
    setPage(0);
    setOffsets({});
  }, [filters.direction, filters.domain]);

  useEffect(() => {
    setPaperLimit(12);
  }, [chosen]);

  useEffect(() => {
    if (!svg.current || !layer.current) return;
    const chart = select(svg.current),
      g = select(layer.current);
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.45, 5])
      .filter(
        (e) =>
          !e.button &&
          (e.type === "wheel" ||
            !(e.target as Element).closest(".viz-map-node, .viz-sat-node")),
      )
      .on("zoom", (e) => g.attr("transform", e.transform.toString()));
    chart.call(z).on("dblclick.zoom", null);
    behavior.current = z;
    return () => {
      chart.on(".zoom", null);
      behavior.current = null;
    };
  }, []);

  const domain = data.domains.find((d) => d.id === filters.domain);
  const domainTree = useMemo(
    () =>
      data.directions.filter(
        (d) => !filters.domain || d.domainId === filters.domain,
      ),
    [data.directions, filters.domain],
  );

  const matches = useMemo(() => {
    const map = new Map<string, VPaper[]>();
    for (const p of papers) {
      for (const id of paperDirections(p, tree)) {
        if (!map.has(id)) map.set(id, []);
        map.get(id)!.push(p);
      }
    }
    return map;
  }, [papers, tree]);

  const query = filters.query.trim().toLowerCase(),
    activeFilter = Boolean(
      query || filters.venue || filters.method || filters.from || filters.to,
    );

  const local = focus
    ? tree.children.get(focus) || []
    : domainTree.filter((d) => !d.parentId || !tree.byId.has(d.parentId));

  const candidates = local.filter(
    (d) =>
      !activeFilter ||
      matches.has(d.id) ||
      (matchesTerm(d.name, query) && !!query) ||
      domainTree.some(
        (n) =>
          query &&
          matchesTerm(n.name, query) &&
          tree.parents.get(n.id)?.includes(d.id),
      ),
  );

  const limit = 8,
    pages = Math.ceil(candidates.length / limit),
    safePage = Math.max(0, Math.min(page, pages - 1)),
    shown = candidates.slice(safePage * limit, (safePage + 1) * limit);

  const current = tree.byId.get(focus),
    selected = tree.byId.get(chosen),
    title = term(current?.name || domain?.name || t("Research domains"));

  const open = (id: string) => {
    setFocus(id);
    setChosen(id);
    setPage(0);
    setOffsets({});
    setTip(null);
    if (svg.current && behavior.current)
      select(svg.current)
        .transition()
        .duration(360)
        .call(behavior.current.transform, zoomIdentity);
  };

  const places = shown.map((d, i) => {
    const a =
        (2 * Math.PI * i) / shown.length +
        (shown.length === 1 ? -Math.PI / 2 : Math.PI / 6),
      off = offsets[d.id] || { x: 0, y: 0 };
    return {
      d,
      a: compact ? (i % 2 ? 0 : Math.PI) : a,
      x:
        (compact
          ? w * (i % 2 ? 0.74 : 0.26)
          : cx + Math.cos(a) * Math.min(w * 0.33, 360)) + off.x,
      y:
        (compact
          ? 152 +
            Math.floor(i / 2) *
              Math.min(125, 345 / Math.max(1, Math.ceil(shown.length / 2) - 1))
          : cy + Math.sin(a) * 148) + off.y,
      color: colorAt(i, d.color),
    };
  });

  useEffect(() => {
    if (!svg.current || !layer.current) return;
    const el = svg.current;
    const selection = select(layer.current).selectAll<SVGGElement, unknown>(
      ".viz-map-node[data-id]",
    );
    selection.call(
      drag<SVGGElement, unknown>()
        .clickDistance(4)
        .on("drag", function (e) {
          const id = this.getAttribute("data-id");
          if (!id) return;
          const k = zoomTransform(el).k;
          setOffsets((o) => ({
            ...o,
            [id]: {
              x: (o[id]?.x || 0) + e.dx / k,
              y: (o[id]?.y || 0) + e.dy / k,
            },
          }));
        })
        .container(() => el),
    );
    return () => {
      selection.on(".drag", null);
    };
  }, [shown.map((d) => d.id).join("|")]);

  const rawMembers = selected ? matches.get(selected.id) || [] : papers;
  const members = useMemo(
    () =>
      [...rawMembers].sort((a, b) =>
        sortBy === "citations"
          ? (b.citationCount || 0) - (a.citationCount || 0) ||
            (b.publicationYear || 0) - (a.publicationYear || 0)
          : (b.publicationYear || 0) - (a.publicationYear || 0) ||
            (b.citationCount || 0) - (a.citationCount || 0),
      ),
    [rawMembers, sortBy],
  );

  const sharedPairs = useMemo(() => {
    const ids = new Set(shown.map((d) => d.id)),
      counts = new Map<string, number>();
    for (const p of papers) {
      const roots = [...paperDirections(p, tree)]
        .filter((id) => ids.has(id))
        .sort();
      for (let i = 0; i < roots.length; i++)
        for (let j = i + 1; j < roots.length; j++) {
          const key = JSON.stringify([roots[i], roots[j]]);
          counts.set(key, (counts.get(key) || 0) + 1);
        }
    }
    return [...counts].map(([k, count]) => ({
      ids: JSON.parse(k) as string[],
      count,
    }));
  }, [papers, tree, shown.map((d) => d.id).join("|")]);

  const zoomBy = (f: number) => {
    if (svg.current && behavior.current)
      select(svg.current)
        .transition()
        .duration(260)
        .call(behavior.current.scaleBy, f);
  };

  const reset = () => {
    setOffsets({});
    if (svg.current && behavior.current)
      select(svg.current)
        .transition()
        .duration(340)
        .call(behavior.current.transform, zoomIdentity);
  };

  const showLeaves = Boolean(current && !local.length),
    leafPage = members.slice(0, paperLimit);

  return (
    <>
      <div className="viz-frame" ref={box}>
        <div className="viz-figure-head">
          <div>
            <div className="viz-eyebrow">
              <i /> {t("Research taxonomy")}
            </div>
            <strong>
              {current ? term(current.name) : t("Direction map")}
            </strong>
          </div>
          <div className="viz-figure-controls">
            {focus && (
              <button
                className="viz-tool"
                onClick={() => open(current?.parentId || "")}
              >
                <ArrowLeft size={14} />
                {t("Up one level")}
              </button>
            )}
            <ZoomBar
              plus={() => zoomBy(1.35)}
              minus={() => zoomBy(1 / 1.35)}
              fit={reset}
            />
          </div>
        </div>

        <div className="viz-map-area">
          <svg
            ref={svg}
            viewBox={`0 0 ${w} ${h}`}
            style={compact ? { height: h } : undefined}
            className="viz-map-svg"
            data-testid="landscape-svg"
            aria-label={t("Interactive research direction map")}
          >
            <defs>
              <pattern
                id="atlas-map-dots"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1.2" cy="1.2" r="0.95" fill="#233b54" />
              </pattern>
            </defs>
            <rect
              width={w}
              height={h}
              fill="url(#atlas-map-dots)"
              opacity=".82"
            />
            <g ref={layer}>
              {/* Concentric observatory radar rings */}
              {!compact && (
                <g pointerEvents="none" opacity="0.32">
                  <ellipse
                    cx={cx}
                    cy={cy}
                    rx={Math.min(w * 0.21, 220)}
                    ry={92}
                    fill="none"
                    stroke="#284664"
                    strokeDasharray="3 6"
                  />
                  <ellipse
                    cx={cx}
                    cy={cy}
                    rx={Math.min(w * 0.33, 360)}
                    ry={148}
                    fill="none"
                    stroke="#284664"
                    strokeDasharray="4 8"
                  />
                </g>
              )}

              {/* Interdisciplinary cross-links with midpoint shared count pill */}
              {sharedPairs.map((pair) => {
                const a = places.find((p) => p.d.id === pair.ids[0]),
                  b = places.find((p) => p.d.id === pair.ids[1]);
                if (!a || !b) return null;
                const qx = (a.x + b.x) / 2 + 24,
                  qy = (a.y + b.y) / 2 - 22;
                const mx = 0.25 * a.x + 0.5 * qx + 0.25 * b.x;
                const my = 0.25 * a.y + 0.5 * qy + 0.25 * b.y;
                const activeLink =
                  !chosen ||
                  chosen === focus ||
                  chosen === a.d.id ||
                  chosen === b.d.id;
                return (
                  <g
                    key={pair.ids.join("-")}
                    opacity={activeLink ? 0.85 : 0.16}
                  >
                    <path
                      className="viz-cross-flow"
                      d={`M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`}
                      fill="none"
                      stroke="#60a5fa"
                      strokeWidth={Math.min(2.4, 1 + pair.count * 0.2)}
                      strokeDasharray="4 7"
                      strokeOpacity="0.62"
                    >
                      <title>
                        {t("{count} papers classified in both directions", {
                          count: formatNumber(pair.count),
                        })}
                      </title>
                    </path>
                    <g pointerEvents="none">
                      <circle
                        cx={mx}
                        cy={my}
                        r={8.5}
                        fill="#0c182c"
                        stroke="#38bdf8"
                        strokeOpacity="0.55"
                      />
                      <text
                        x={mx}
                        y={my + 3.2}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="650"
                        fill="#93c5fd"
                      >
                        {pair.count}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Primary direction branches and clickable child satellites */}
              {places.map(({ d, a, x, y, color }) => {
                const children = tree.children.get(d.id) || [],
                  dirPapers = matches.get(d.id) || [],
                  count = dirPapers.length,
                  lines = labelLines(term(d.name), compact ? 19 : 22),
                  highlight =
                    !chosen ||
                    chosen === focus ||
                    chosen === d.id ||
                    children.some((c) => c.id === chosen);
                const radius =
                  (compact ? 12 : 15) + Math.min(13, Math.sqrt(count) * 2.2);
                const topPaper = [...dirPapers].sort(
                  (p1, p2) => (p2.citationCount || 0) - (p1.citationCount || 0),
                )[0];

                return (
                  <g key={d.id} opacity={highlight ? 1 : 0.38}>
                    <path
                      d={`M${cx},${cy} Q${(cx + x) / 2 - Math.sin(a) * 24},${(cy + y) / 2 + Math.cos(a) * 24} ${x},${y}`}
                      fill="none"
                      stroke={color}
                      strokeOpacity=".65"
                      strokeWidth={chosen === d.id ? "2.4" : "1.6"}
                    />
                    {children.slice(0, 8).map((child, j) => {
                      const spread =
                          children.length > 1
                            ? j / (Math.min(8, children.length) - 1) - 0.5
                            : 0,
                        angle = a + spread * 1.82,
                        dist = compact ? 28 + (j % 2) * 6 : 48 + (j % 2) * 12,
                        sx = x + Math.cos(angle) * dist,
                        sy = y + Math.sin(angle) * dist,
                        childCount = matches.get(child.id)?.length || 0,
                        childSelected = chosen === child.id;
                      return (
                        <g
                          key={child.id}
                          className="viz-sat-node"
                          role="button"
                          tabIndex={0}
                          aria-label={term(child.name)}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setChosen(child.id);
                          }}
                          onDoubleClick={(ev) => {
                            ev.stopPropagation();
                            open(child.id);
                          }}
                          onKeyDown={(ev) => {
                            if (ev.key === "Enter") setChosen(child.id);
                          }}
                          onPointerEnter={(ev) => {
                            if (ev.pointerType !== "touch")
                              setTip({
                                title: term(child.name),
                                meta: t("{count} papers", {
                                  count: formatNumber(childCount),
                                }),
                                desc:
                                  child.description ||
                                  t("Click to inspect · Double-click to open"),
                                x: ev.clientX,
                                y: ev.clientY,
                              });
                          }}
                          onPointerLeave={() => setTip(null)}
                        >
                          <line
                            x1={x}
                            x2={sx}
                            y1={y}
                            y2={sy}
                            stroke={color}
                            strokeOpacity={childSelected ? "0.9" : "0.42"}
                          />
                          <circle
                            cx={sx}
                            cy={sy}
                            r={
                              childSelected
                                ? 6.2
                                : childCount > 0
                                  ? 4.6
                                  : 2.8
                            }
                            fill={color}
                            fillOpacity={childCount > 0 ? 0.92 : 0.45}
                            stroke={childSelected ? "#ffffff" : "none"}
                            strokeWidth={1.6}
                          />
                        </g>
                      );
                    })}

                    <g
                      className="viz-map-node"
                      data-id={d.id}
                      data-testid="landscape-direction"
                      role="button"
                      tabIndex={0}
                      aria-label={t("Inspect {name}", { name: term(d.name) })}
                      onClick={() => setChosen(d.id)}
                      onDoubleClick={() => open(d.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setChosen(d.id);
                      }}
                      onPointerEnter={(ev) => {
                        if (ev.pointerType !== "touch")
                          setTip({
                            title: term(d.name),
                            meta: `${t("{count} papers", { count: formatNumber(count) })} · ${t("{count} child directions", { count: formatNumber(children.length) })}`,
                            desc:
                              d.description ||
                              (topPaper
                                ? `${t("Milestone work")}: ${titleOf(topPaper)} (${topPaper.publicationYear})`
                                : undefined),
                            x: ev.clientX,
                            y: ev.clientY,
                          });
                      }}
                      onPointerLeave={() => setTip(null)}
                      style={{ cursor: "grab" }}
                    >
                      <title>
                        {term(d.name)} ·{" "}
                        {t("{count} papers", { count: formatNumber(count) })} ·{" "}
                        {t("{count} child directions", {
                          count: formatNumber(children.length),
                        })}
                      </title>
                      {chosen === d.id && (
                        <circle
                          className="viz-pulse-ring"
                          cx={x}
                          cy={y}
                          r={radius + 10}
                          fill="none"
                          stroke={color}
                          strokeWidth="1.6"
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={radius + 5}
                        fill={color}
                        fillOpacity=".08"
                        stroke={color}
                        strokeOpacity={chosen === d.id ? 0.95 : 0.3}
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r={radius}
                        fill="#0c182c"
                        stroke={color}
                        strokeWidth="1.7"
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r={radius - 2}
                        fill={color}
                        fillOpacity=".18"
                      />
                      <text
                        x={x}
                        y={y + 4.5}
                        textAnchor="middle"
                        fill={color}
                        fontSize="13.5"
                        fontWeight="700"
                      >
                        {count}
                      </text>
                      <text
                        x={x}
                        y={y + radius + 17}
                        textAnchor="middle"
                        fill="#e2edf7"
                        fontSize="12"
                        fontWeight="600"
                        stroke="#080d18"
                        strokeWidth="4.5"
                        paintOrder="stroke"
                      >
                        {lines.slice(0, 3).map((s, k) => (
                          <tspan key={k} x={x} dy={k ? 15 : 0}>
                            {s}
                          </tspan>
                        ))}
                      </text>
                    </g>
                  </g>
                );
              })}

              {showLeaves &&
                leafPage.slice(0, 12).map((p, i, group) => {
                  const a = (i * 2 * Math.PI) / group.length,
                    x = compact
                      ? w * (i % 2 ? 0.75 : 0.25)
                      : cx + Math.cos(a) * Math.min(w * 0.32, 340),
                    y = compact
                      ? 150 + Math.floor(i / 2) * 65
                      : cy + Math.sin(a) * 148;
                  return (
                    <g
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelect(p.id)}
                      onKeyDown={(e) => e.key === "Enter" && onSelect(p.id)}
                      style={{ cursor: "pointer" }}
                    >
                      <line
                        x1={cx}
                        y1={cy}
                        x2={x}
                        y2={y}
                        stroke="#38bdf8"
                        strokeOpacity="0.38"
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r="8"
                        fill="#10253c"
                        stroke="#38bdf8"
                        strokeWidth="1.8"
                      />
                      <circle cx={x} cy={y} r="3.2" fill="#38bdf8" />
                      <text
                        x={x}
                        y={y + 22}
                        textAnchor="middle"
                        fill="#e2edf7"
                        fontSize="11"
                        fontWeight="550"
                        stroke="#080d18"
                        strokeWidth="3.5"
                        paintOrder="stroke"
                      >
                        {short(titleOf(p), 22)}
                      </text>
                      <title>{p.title}</title>
                    </g>
                  );
                })}

              {/* Central Domain / Focused Direction Hub */}
              <g>
                <circle
                  className="viz-pulse-ring"
                  cx={cx}
                  cy={cy}
                  r="42"
                  fill="none"
                  stroke="#38bdf8"
                  strokeOpacity="0.32"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r="36"
                  fill="#0b1d33"
                  stroke="#38bdf8"
                  strokeOpacity="0.55"
                  strokeDasharray="3 5"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r="28"
                  fill="#122c46"
                  stroke="#2dd4bf"
                  strokeWidth="1.5"
                />
                <svg
                  x={cx - 13}
                  y={cy - 13}
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#7dd3fc"
                  strokeWidth="1.5"
                >
                  <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" />
                </svg>
                <text
                  x={cx}
                  y={cy + 53}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontWeight="650"
                  stroke="#080d18"
                  strokeWidth="5"
                  paintOrder="stroke"
                  fontSize="13"
                >
                  {labelLines(title, 23)
                    .slice(0, 3)
                    .map((s, k) => (
                      <tspan key={k} x={cx} dy={k ? 16 : 0}>
                        {s}
                      </tspan>
                    ))}
                </text>
              </g>
            </g>
          </svg>

          {pages > 1 && (
            <div className="viz-map-page">
              <button
                aria-label={t("Previous direction group")}
                disabled={!safePage}
                onClick={() => setPage(safePage - 1)}
              >
                <ChevronLeft size={14} />
              </button>
              {safePage + 1}/{pages}
              <button
                aria-label={t("Next direction group")}
                disabled={safePage >= pages - 1}
                onClick={() => setPage(safePage + 1)}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        <div className="viz-foot">
          <span>
            <Move size={13} />{" "}
            {t("Drag nodes or canvas · Click satellites to inspect · Double-click to expand")}
          </span>
          <span>
            {t("{count} cross-links", { count: formatNumber(sharedPairs.length) })} ·{" "}
            {t("{count} branches", { count: formatNumber(shown.length) })}
          </span>
        </div>
      </div>

      {tip && (
        <div
          className="viz-tooltip"
          style={{
            left: Math.max(10, Math.min(tip.x + 14, window.innerWidth - 328)),
            top: Math.max(8, Math.min(tip.y + 18, window.innerHeight - 150)),
          }}
        >
          <strong>{tip.title}</strong>
          <div className="viz-tooltip-meta">
            <span>{tip.meta}</span>
          </div>
          {tip.desc && <div className="viz-tooltip-desc">{tip.desc}</div>}
        </div>
      )}

      <motion.div
        key={selected?.id || "root"}
        className="viz-inspector"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
      >
        <div className="viz-inspector-title">
          <div>
            <div className="viz-eyebrow">
              <GitBranch size={12} />{" "}
              {selected ? t("Direction inspector") : t("Explore directions")}
            </div>
            <h3>
              {selected ? term(selected.name) : t("Research directions")}
            </h3>
          </div>
          {selected && selected.id !== focus && (
            <button className="viz-tool" onClick={() => open(selected.id)}>
              <Plus size={14} /> {t("Expand direction")}
            </button>
          )}
        </div>
        {selected?.description && <p>{term(selected.description)}</p>}

        {!selected ? (
          <div className="viz-dir-grid">
            {shown.map((d, i) => (
              <button key={d.id} onClick={() => setChosen(d.id)}>
                <i style={{ background: colorAt(i, d.color) }} />
                <span>{term(d.name)}</span>
                <b>{matches.get(d.id)?.length || 0}</b>
                <ChevronRight size={13} />
              </button>
            ))}
            {!shown.length && <p>{t("No matching directions.")}</p>}
          </div>
        ) : (
          <>
            <div className="viz-inspector-sub">
              <span>
                {t("{count} associated publications", {
                  count: formatNumber(members.length),
                })}
              </span>
              <div className="viz-figure-controls">
                <div className="segments">
                  <button
                    aria-pressed={sortBy === "citations"}
                    onClick={() => setSortBy("citations")}
                  >
                    {t("Most cited")}
                  </button>
                  <button
                    aria-pressed={sortBy === "year"}
                    onClick={() => setSortBy("year")}
                  >
                    {t("Newest")}
                  </button>
                </div>
                <button
                  onClick={() => {
                    setChosen("");
                    if (focus) open("");
                  }}
                >
                  {t("All directions")} <ArrowRight size={13} />
                </button>
              </div>
            </div>
            <div className="viz-paper-links">
              {members.slice(0, paperLimit).map((p) => (
                <button key={p.id} onClick={() => onSelect(p.id)}>
                  <CircleDot size={13} />
                  <span>{titleOf(p)}</span>
                  <small>
                    {p.publicationYear}
                    {typeof p.citationCount === "number" && p.citationCount > 0
                      ? ` · ${formatNumber(p.citationCount)}`
                      : ""}
                  </small>
                </button>
              ))}
            </div>
            {members.length > paperLimit && (
              <button
                className="viz-text-action"
                onClick={() => setPaperLimit((v) => v + 24)}
              >
                {t("Show more papers")}
              </button>
            )}
          </>
        )}
      </motion.div>
    </>
  );
}
