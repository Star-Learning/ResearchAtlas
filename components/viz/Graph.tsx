"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import cytoscape from "cytoscape";
import type { Core, ElementDefinition } from "cytoscape";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Link2,
  Plus,
  Route,
  X,
} from "lucide-react";
import {
  colorAt,
  pretty,
  relationTypes,
  safeLink,
  short,
  titleOf,
  venueLabel,
} from "@/lib/visualization/model";
import { groupFor, shortestPath } from "@/lib/visualization/network";
import type {
  Hierarchy,
  VPaper,
  VRelation,
  VizData,
} from "@/lib/visualization/model";
import { EASE_OUT_EXPO } from "@/components/shared/Motion";
import { Choice, Empty, ZoomBar } from "./shared";
import EdgeEditor from "./EdgeEditor";
import { useLocale } from "@/components/shared/Language";

type Props = {
  data: VizData;
  papers: VPaper[];
  tree: Hierarchy;
  selected: string;
  publicMode: boolean;
  onSelect: (id: string) => void;
};

const edgeColors: Record<string, string> = {
  CITES: "#64748b",
  EXTENDS: "#38bdf8",
  IMPROVES: "#34d399",
  CHALLENGES: "#f43f5e",
  ADAPTS_FROM: "#fb923c",
  INSPIRED_BY: "#a78bfa",
  OUTPERFORMS: "#fbbf24",
  BENCHMARKS: "#22d3ee",
  COMPARES_WITH: "#eab308",
  SAME_FAMILY: "#2dd4bf",
  RELATED_TO: "#f472b6",
};

const lineStyles: Record<string, "solid" | "dashed" | "dotted"> = {
  CITES: "solid",
  EXTENDS: "solid",
  IMPROVES: "solid",
  CHALLENGES: "dashed",
  ADAPTS_FROM: "solid",
  INSPIRED_BY: "dashed",
  OUTPERFORMS: "solid",
  BENCHMARKS: "dashed",
  COMPARES_WITH: "dashed",
  SAME_FAMILY: "solid",
  RELATED_TO: "dotted",
};

const DIRECTED_RELATIONS = new Set([
  "CITES",
  "EXTENDS",
  "IMPROVES",
  "CHALLENGES",
  "ADAPTS_FROM",
  "INSPIRED_BY",
  "OUTPERFORMS",
  "BENCHMARKS",
]);

const pageSize = 120;

function routedPositions(
  papers: VPaper[],
  tree: Hierarchy,
  weight: Map<string, number>,
  w: number,
  h: number,
) {
  const families = new Map<string, VPaper[]>();
  for (const p of papers) {
    const id = groupFor(p, tree),
      group = families.get(id) || [];
    group.push(p);
    families.set(id, group);
  }
  const result = new Map<string, { x: number; y: number }>();
  [...families].forEach(([, group], i) => {
    group.sort(
      (a, b) =>
        (weight.get(b.id) || 0) - (weight.get(a.id) || 0) ||
        titleOf(a).localeCompare(titleOf(b)),
    );
    const theta = (2 * Math.PI * i) / families.size - Math.PI / 2;
    const centerX =
        w / 2 + (families.size === 1 ? 0 : Math.cos(theta) * w * 0.34),
      centerY = h / 2 + (families.size === 1 ? 0 : Math.sin(theta) * h * 0.31);
    const radius = Math.max(70, Math.sqrt(group.length) * 50);
    group.forEach((p, j) => {
      const angle = j * 2.399963 + theta,
        r = group.length === 1 ? 0 : Math.sqrt(j / group.length) * radius;
      result.set(p.id, {
        x: centerX + Math.cos(angle) * r * 1.25,
        y: centerY + Math.sin(angle) * r,
      });
    });
  });

  const points = [...result.entries()];
  if (points.length > 1) {
    const xs = points.map(([, p]) => p.x),
      ys = points.map(([, p]) => p.y);
    const lowX = Math.min(...xs),
      lowY = Math.min(...ys),
      spanX = Math.max(1, Math.max(...xs) - lowX),
      spanY = Math.max(1, Math.max(...ys) - lowY);
    for (const [, p] of points) {
      p.x = 70 + ((p.x - lowX) / spanX) * (w - 140);
      p.y = 45 + ((p.y - lowY) / spanY) * (h - 90);
    }
    const sizes = new Map(
      papers.map((p) => [
        p.id,
        Math.min(144, short(titleOf(p), 27).length * 6.5) + 18,
      ]),
    );
    for (let pass = 0; pass < 10; pass++)
      for (let i = 0; i < points.length; i++)
        for (let j = i + 1; j < points.length; j++) {
          const [id, a] = points[i],
            [other, b] = points[j],
            dx = b.x - a.x,
            dy = b.y - a.y;
          const xOverlap =
              (sizes.get(id)! + sizes.get(other)!) / 2 - Math.abs(dx),
            yOverlap = 60 - Math.abs(dy);
          if (xOverlap <= 0 || yOverlap <= 0) continue;
          if (xOverlap < yOverlap) {
            const n = (dx >= 0 ? 1 : -1) * xOverlap * 0.5;
            a.x -= n;
            b.x += n;
          } else {
            const n = (dy >= 0 ? 1 : -1) * yOverlap * 0.5;
            a.y -= n;
            b.y += n;
          }
        }
  }
  return result;
}

export default function Graph({
  data,
  papers,
  tree,
  selected,
  onSelect,
  publicMode,
}: Props) {
  const { t, term, number: formatNumber } = useLocale();
  const canvas = useRef<HTMLDivElement>(null),
    cy = useRef<Core | null>(null),
    callbacks = useRef({ onSelect });
  callbacks.current = { onSelect };

  const [layout, setLayout] = useState("cluster"),
    [relation, setRelation] = useState(""),
    [edgeId, setEdgeId] = useState(""),
    [edit, setEdit] = useState<string | null>(null);
  const [pathPanel, setPathPanel] = useState(false),
    [source, setSource] = useState(""),
    [target, setTarget] = useState("");
  const [path, setPath] = useState<ReturnType<typeof shortestPath>>(null),
    [pathAttempt, setPathAttempt] = useState(false);
  const [clusterId, setClusterId] = useState(""),
    [page, setPage] = useState(0),
    [edgeLimit, setEdgeLimit] = useState(8);
  const [hoverTip, setHoverTip] = useState<{
    title: string;
    meta: string;
    desc?: string;
    x: number;
    y: number;
  } | null>(null);

  const paperMap = useMemo(
    () => new Map(papers.map((p) => [p.id, p])),
    [papers],
  );
  const allScopeEdges = useMemo(
    () =>
      data.relations.filter(
        (r) => paperMap.has(r.sourcePaperId) && paperMap.has(r.targetPaperId),
      ),
    [paperMap, data.relations],
  );
  const edges = useMemo(
    () =>
      allScopeEdges.filter((r) => !relation || r.relationType === relation),
    [allScopeEdges, relation],
  );

  const groups = useMemo(() => {
    const map = new Map<string, VPaper[]>();
    for (const p of papers) {
      const id = groupFor(p, tree);
      if (!map.has(id)) map.set(id, []);
      map.get(id)!.push(p);
    }
    return map;
  }, [papers, tree]);

  const [narrow, setNarrow] = useState(false),
    [showFull, setShowFull] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 590px)");
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const aggregate =
    (papers.length > pageSize || (narrow && papers.length > 18 && !showFull)) &&
    !clusterId &&
    !path;
  const filtered = clusterId ? groups.get(clusterId) || [] : papers;
  const pageCount = Math.ceil(filtered.length / pageSize),
    safePage = Math.min(page, Math.max(0, pageCount - 1));

  const visible = useMemo(() => {
    if (aggregate) return [];
    const slice = filtered.slice(
      safePage * pageSize,
      (safePage + 1) * pageSize,
    );
    if (path) {
      const ids = new Set(slice.map((p) => p.id));
      for (const id of path.nodes) {
        if (!ids.has(id) && paperMap.has(id)) slice.push(paperMap.get(id)!);
      }
    }
    return slice;
  }, [aggregate, filtered, safePage, path, paperMap]);

  const shownEdges = useMemo(() => {
    const ids = new Set(visible.map((p) => p.id));
    return edges.filter(
      (r) => ids.has(r.sourcePaperId) && ids.has(r.targetPaperId),
    );
  }, [visible, edges]);

  const relationIndex = aggregate ? edges : shownEdges;
  const edge = edges.find((r) => r.id === edgeId);

  useEffect(() => {
    setPage(0);
    setClusterId("");
    setPath(null);
    setPathAttempt(false);
    setEdgeId("");
  }, [papers, relation]);

  // Build Cytoscape instance once per data/slice change; run layout transitions separately
  useEffect(() => {
    if (!canvas.current || !papers.length) return;
    const el = canvas.current,
      w = Math.max(630, el.clientWidth),
      h = 440;
    const elements: ElementDefinition[] = [];
    const directionColor = (id: string) =>
      colorAt(
        data.directions.findIndex((d) => d.id === id),
        tree.byId.get(id)?.color,
      );

    const degree = new Map<string, number>();
    for (const r of shownEdges) {
      for (const id of [r.sourcePaperId, r.targetPaperId])
        degree.set(id, (degree.get(id) || 0) + 1);
    }

    if (aggregate) {
      const keys = [...groups.keys()],
        pairs = new Map<string, number>();
      keys.forEach((id, i) => {
        const theta = (2 * Math.PI * i) / keys.length - Math.PI / 2;
        const count = groups.get(id)!.length;
        elements.push({
          data: {
            id: "g:" + id,
            groupId: id,
            label: "",
            color: directionColor(id),
            size: 34 + Math.min(38, Math.sqrt(count) * 4),
          },
          position: {
            x: w / 2 + Math.cos(theta) * w * 0.3,
            y: h / 2 + Math.sin(theta) * h * 0.32,
          },
        });
      });
      for (const r of edges) {
        const a = groupFor(paperMap.get(r.sourcePaperId)!, tree),
          b = groupFor(paperMap.get(r.targetPaperId)!, tree);
        if (a === b) continue;
        const k = JSON.stringify([a, b].sort());
        pairs.set(k, (pairs.get(k) || 0) + 1);
      }
      for (const [k, count] of pairs) {
        const [a, b] = JSON.parse(k) as string[];
        elements.push({
          data: {
            id: "ge:" + k,
            source: "g:" + a,
            target: "g:" + b,
            width: Math.min(5, 1 + Math.log2(count + 1)),
            color: "#38bdf8",
            line: "solid",
            arrow: "none",
          },
        });
      }
    } else {
      const positions = routedPositions(visible, tree, degree, w, h);
      visible.forEach((p) => {
        const n = degree.get(p.id) || 0,
          cites = p.citationCount || 0,
          group = groupFor(p, tree);
        const impactBoost = Math.log10(cites + 10) * 3.1;
        elements.push({
          data: {
            id: "p:" + p.id,
            paperId: p.id,
            label: short(titleOf(p), 26),
            color: directionColor(group),
            size: 16 + Math.min(26, Math.sqrt(n) * 4.2 + impactBoost),
            degree: n,
          },
          position: positions.get(p.id),
        });
      });
      for (const r of shownEdges)
        elements.push({
          data: {
            id: "e:" + r.id,
            edgeId: r.id,
            relationType: r.relationType,
            source: "p:" + r.sourcePaperId,
            target: "p:" + r.targetPaperId,
            color: edgeColors[r.relationType] || "#8da1b9",
            line: lineStyles[r.relationType] || "solid",
            width:
              r.relationType === "EXTENDS" ||
              r.relationType === "IMPROVES" ||
              r.relationType === "CHALLENGES" ||
              r.relationType === "ADAPTS_FROM"
                ? 2.8
                : r.relationType === "SAME_FAMILY" ||
                    r.relationType === "INSPIRED_BY" ||
                    r.relationType === "OUTPERFORMS"
                  ? 2.2
                  : 1.35,
            arrow: DIRECTED_RELATIONS.has(r.relationType)
              ? "triangle"
              : "none",
          },
        });
    }

    const graph = cytoscape({
      container: el,
      elements,
      minZoom: 0.1,
      maxZoom: 5,
      pixelRatio: Math.min(2, window.devicePixelRatio || 1),
      hideEdgesOnViewport: elements.length > 300,
      wheelSensitivity: 0.24,
      style: [
        {
          selector: "node",
          style: {
            width: "data(size)",
            height: "data(size)",
            "background-color": "data(color)",
            "background-opacity": 0.85,
            "border-width": 1.8,
            "border-color": "#e2f2ff",
            "border-opacity": 0.45,
            "underlay-color": "data(color)",
            "underlay-opacity": 0.12,
            "underlay-padding": 5,
            "underlay-shape": "ellipse",
            label: "data(label)",
            color: "#e2edf7",
            "font-family": "Inter, Arial, Microsoft YaHei, sans-serif",
            "font-size": 12.5,
            "font-weight": 600,
            "text-valign": "bottom",
            "text-margin-y": 8,
            "text-wrap": "wrap",
            "text-max-width": "136px",
            "text-outline-color": "#080d18",
            "text-outline-width": 2.4,
            "min-zoomed-font-size": 5,
          },
        },
        {
          selector: "edge",
          style: {
            width: "data(width)",
            "line-color": "data(color)",
            "line-style": (e) => e.data("line"),
            "target-arrow-shape": (e) => e.data("arrow"),
            "target-arrow-color": "data(color)",
            "arrow-scale": 0.9,
            "curve-style": elements.length > 350 ? "straight" : "bezier",
            opacity: 0.72,
          },
        },
        { selector: ".dim", style: { opacity: 0.14 } },
        {
          selector: "node.focus",
          style: {
            "border-color": "#ffffff",
            "border-opacity": 1,
            "border-width": 3,
            "underlay-opacity": 0.3,
            "underlay-padding": 9,
          },
        },
        {
          selector: "edge.focus",
          style: {
            width: 3.4,
            opacity: 1,
            "line-color": "#2dd4bf",
            "target-arrow-color": "#2dd4bf",
          },
        },
      ],
      layout: { name: "preset", fit: false },
    });
    cy.current = graph;

    const fit = () => {
      if (!graph.destroyed() && graph.elements().length)
        graph.fit(graph.elements(), 42);
    };
    fit();

    graph.on("tap", "node", (e) => {
      const group = e.target.data("groupId");
      if (group) {
        setClusterId(group);
        setPage(0);
        return;
      }
      setPath(null);
      setPathAttempt(false);
      setEdgeId("");
      callbacks.current.onSelect(e.target.data("paperId"));
    });

    graph.on("tap", "edge", (e) => {
      const id = e.target.data("edgeId");
      if (id) {
        setEdgeId(id);
        setPath(null);
        setPathAttempt(false);
        callbacks.current.onSelect("");
      }
    });

    graph.on("tap", (e) => {
      if (e.target === graph) {
        setEdgeId("");
        callbacks.current.onSelect("");
        setPath(null);
        setPathAttempt(false);
      }
    });

    graph.on("mouseover", "node", (e) => {
      const pid = e.target.data("paperId") as string | undefined;
      if (!pid) return;
      const p = paperMap.get(pid);
      if (!p) return;
      const ev = e.originalEvent as MouseEvent | undefined;
      if (!ev) return;
      setHoverTip({
        title: p.title,
        meta: [
          p.publicationYear,
          venueLabel(p.venue),
          typeof p.citationCount === "number"
            ? `${formatNumber(p.citationCount)} ${t("Citations")}`
            : null,
          `${e.target.data("degree") || 0} ${t("links")}`,
        ]
          .filter(Boolean)
          .join(" · "),
        desc: p.abstract || undefined,
        x: ev.clientX,
        y: ev.clientY,
      });
    });

    graph.on("mouseover", "edge", (e) => {
      const eid = e.target.data("edgeId") as string | undefined;
      if (!eid) return;
      const rel = edges.find((r) => r.id === eid);
      if (!rel) return;
      const ev = e.originalEvent as MouseEvent | undefined;
      if (!ev) return;
      const src = paperMap.get(rel.sourcePaperId);
      const dst = paperMap.get(rel.targetPaperId);
      const delta = rel.deltaTagZh || rel.deltaTag;
      setHoverTip({
        title: `${src ? titleOf(src) : "?"} → ${dst ? titleOf(dst) : "?"}`,
        meta: delta ? `${t(pretty(rel.relationType))} · ${delta}` : t(pretty(rel.relationType)),
        desc: rel.evidence || undefined,
        x: ev.clientX,
        y: ev.clientY,
      });
    });

    graph.on("mouseout", "node, edge", () => setHoverTip(null));

    let measuredWidth = el.clientWidth;
    const resize = new ResizeObserver(() => {
      if (graph.destroyed()) return;
      graph.resize();
      if (Math.abs(el.clientWidth - measuredWidth) > 32) {
        fit();
        measuredWidth = el.clientWidth;
      }
    });
    resize.observe(el);

    return () => {
      setHoverTip(null);
      resize.disconnect();
      graph.destroy();
      cy.current = null;
    };
  }, [
    visible,
    shownEdges,
    aggregate,
    groups,
    tree,
    data.directions,
    edges,
    paperMap,
    papers.length,
    formatNumber,
    t,
  ]);

  // Animated layout morphing when user switches layout mode!
  useEffect(() => {
    const graph = cy.current;
    const el = canvas.current;
    if (!graph || !el || graph.destroyed() || aggregate || !visible.length)
      return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const w = Math.max(630, el.clientWidth),
      h = 440;
    const degree = new Map<string, number>();
    for (const r of shownEdges) {
      for (const id of [r.sourcePaperId, r.targetPaperId])
        degree.set(id, (degree.get(id) || 0) + 1);
    }

    if (layout === "force") {
      graph
        .layout({
          name: "cose",
          animate: !reduced,
          animationDuration: reduced ? 0 : 520,
          animationEasing: "ease-out-cubic",
          randomize: false,
          nodeRepulsion: () => 9500,
          idealEdgeLength: () => 126,
          componentSpacing: 84,
          numIter: 220,
          padding: 42,
        })
        .run();
    } else if (layout === "hierarchy") {
      graph
        .layout({
          name: "breadthfirst",
          directed: true,
          animate: !reduced,
          animationDuration: reduced ? 0 : 480,
          animationEasing: "ease-out-cubic",
          spacingFactor: 1.1,
          padding: 40,
          avoidOverlap: true,
        })
        .run();
    } else {
      const positions = routedPositions(visible, tree, degree, w, h);
      const posMap: Record<string, { x: number; y: number }> = {};
      for (const [id, pos] of positions) posMap["p:" + id] = pos;
      graph
        .layout({
          name: "preset",
          positions: posMap,
          animate: !reduced,
          animationDuration: reduced ? 0 : 460,
          animationEasing: "ease-out-cubic",
          fit: true,
          padding: 42,
        })
        .run();
    }
  }, [layout, visible, shownEdges, aggregate, tree]);

  useEffect(() => {
    const graph = cy.current;
    if (!aggregate || !graph) return;
    graph.batch(() => {
      graph.nodes().forEach((node) => {
        const id = node.data("groupId") as string;
        const label = term(tree.byId.get(id)?.name || "Unassigned");
        const count = formatNumber(groups.get(id)?.length ?? 0);
        node.data("label", label + "\n" + t("{count} papers", { count }));
      });
    });
  }, [
    aggregate,
    groups,
    tree,
    visible,
    shownEdges,
    edges,
    paperMap,
    data.directions,
    papers.length,
    term,
    formatNumber,
    t,
  ]);

  useEffect(() => {
    const graph = cy.current;
    if (!graph) return;
    graph.batch(() => {
      const all = graph.elements();
      all.removeClass("focus dim");
      if (path) {
        all.addClass("dim");
        for (const id of path.nodes)
          graph
            .getElementById("p:" + id)
            .removeClass("dim")
            .addClass("focus");
        for (const id of path.edges)
          graph
            .getElementById("e:" + id)
            .removeClass("dim")
            .addClass("focus");
      } else if (edgeId) {
        const x = graph.getElementById("e:" + edgeId);
        if (x.length) {
          all.addClass("dim");
          x.connectedNodes().union(x).removeClass("dim").addClass("focus");
        }
      } else if (selected) {
        const n = graph.getElementById("p:" + selected);
        if (n.length) {
          all.addClass("dim");
          n.closedNeighborhood().removeClass("dim");
          n.addClass("focus");
        }
      }
    });
  }, [selected, edgeId, path, visible, edges]);

  const focusPaper = (id: string) => {
    setPath(null);
    setEdgeId("");
    setPathAttempt(false);
    onSelect(id);
    const graph = cy.current,
      node = graph?.getElementById("p:" + id);
    if (graph && node?.length) {
      graph.animate(
        { fit: { eles: node.closedNeighborhood(), padding: 54 } },
        { duration: 420, easing: "ease-out-cubic" },
      );
    }
  };

  const findPath = () => {
    const result = shortestPath(source, target, edges, { weighted: true });
    setPath(result);
    setPathAttempt(true);
    setEdgeId("");
    onSelect("");
  };

  // Auto-fit Cytoscape AFTER path nodes exit aggregate mode and mount into cy.current
  useEffect(() => {
    if (!path || !cy.current || cy.current.destroyed()) return;
    const nodeSet = new Set(path.nodes);
    const eles = cy.current
      .nodes()
      .filter((n) => nodeSet.has(n.data("paperId")));
    if (eles.length) {
      cy.current.animate(
        { fit: { eles, padding: 64 } },
        { duration: 440, easing: "ease-out-cubic" },
      );
    }
  }, [path, visible]);

  const zoomBy = (f: number) => {
    const g = cy.current;
    if (g)
      g.animate(
        {
          zoom: {
            level: g.zoom() * f,
            renderedPosition: { x: g.width() / 2, y: g.height() / 2 },
          },
        },
        { duration: 220, easing: "ease-out-cubic" },
      );
  };

  const paperOptions = useMemo(
    () =>
      pathPanel
        ? [...papers].sort((a, b) => titleOf(a).localeCompare(titleOf(b)))
        : [],
    [papers, pathPanel],
  );

  const legendTypes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of allScopeEdges)
      counts.set(r.relationType, (counts.get(r.relationType) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [allScopeEdges]);

  return (
    <>
      <div className="viz-controlbar">
        <Choice label={t("Graph layout")} value={layout} change={setLayout}>
          <option value="cluster">{t("Direction clusters")}</option>
          <option value="force">{t("Force-directed")}</option>
          <option value="hierarchy">{t("Hierarchical")}</option>
        </Choice>
        <Choice
          label={t("Relationship")}
          value={relation}
          change={setRelation}
        >
          <option value="">{t("All relationships")}</option>
          {relationTypes.map((type) => (
            <option key={type} value={type}>
              {t(pretty(type))}
            </option>
          ))}
        </Choice>
        <button
          className={"viz-tool" + (pathPanel ? " is-active" : "")}
          aria-expanded={pathPanel}
          onClick={() => setPathPanel((v) => !v)}
        >
          <Route size={15} /> {t("Find path")}
        </button>
        {!publicMode && (
          <button
            className="viz-tool viz-controls-end"
            disabled={data.papers.length < 2}
            onClick={() => setEdit("new")}
          >
            <Plus size={15} /> {t("Add relationship")}
          </button>
        )}
      </div>

      {edit !== null && !publicMode && (
        <EdgeEditor
          key={edit}
          papers={data.papers}
          edge={data.relations.find((r) => r.id === edit)}
          close={() => setEdit(null)}
          saved={() => {
            setEdit(null);
            setEdgeId("");
          }}
        />
      )}

      {pathPanel && (
        <div className="viz-path-panel">
          <Choice label={t("Path start")} value={source} change={setSource}>
            <option value="">{t("Select a paper")}</option>
            {paperOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {titleOf(p)}
              </option>
            ))}
          </Choice>
          <ArrowRight size={15} />
          <Choice label={t("Path end")} value={target} change={setTarget}>
            <option value="">{t("Select a paper")}</option>
            {paperOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {titleOf(p)}
              </option>
            ))}
          </Choice>
          <button
            className="viz-primary"
            disabled={!paperMap.has(source) || !paperMap.has(target)}
            onClick={findPath}
          >
            {t("Trace path")}
          </button>
          {pathAttempt && (
            <div style={{ width: "100%" }}>
              <p role="status">
                {path
                  ? t("{count} connections · {path}", {
                      count: formatNumber(path.edges.length),
                      path: path.nodes
                        .map((id) => titleOf(paperMap.get(id)!))
                        .join(" → "),
                    })
                  : t("No connecting path in the filtered network.")}
              </p>
              {path && (
                <div className="viz-path-chain">
                  {path.nodes.map((nid, idx) => {
                    const nextEdge = path.edges[idx]
                      ? edges.find((r) => r.id === path.edges[idx])
                      : null;
                    return (
                      <span
                        key={nid}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <button
                          type="button"
                          className="viz-path-step"
                          onClick={() => focusPaper(nid)}
                        >
                          {titleOf(paperMap.get(nid)!)}
                        </button>
                        {nextEdge && (
                          <span className="viz-path-rel">
                            {nextEdge.sourcePaperId === nid
                              ? `— ${t(pretty(nextEdge.relationType))} →`
                              : `← ${t(pretty(nextEdge.relationType))} —`}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!papers.length ? (
        <Empty>{t("No papers match the graph filters")}</Empty>
      ) : (
        <div className="viz-frame">
          <div className="viz-figure-head">
            <div>
              <div className="viz-eyebrow">
                <i /> {t("Paper relationships")}
              </div>
              <strong>
                {aggregate
                  ? t("Direction clusters")
                  : clusterId
                    ? term(
                        tree.byId.get(clusterId)?.name || t("Unassigned papers"),
                      )
                    : t("Relationship network")}
              </strong>
            </div>
            <div className="viz-figure-controls">
              {aggregate ? (
                <Choice
                  label={t("Explore cluster")}
                  value=""
                  change={(id) => {
                    setClusterId(id);
                    setPage(0);
                  }}
                >
                  <option value="">{t("Choose a direction")}</option>
                  {[...groups].map(([id, group]) => (
                    <option key={id} value={id}>
                      {term(tree.byId.get(id)?.name || "Unassigned")} (
                      {formatNumber(group.length)})
                    </option>
                  ))}
                </Choice>
              ) : (
                <Choice
                  label={t("Focus paper")}
                  value={visible.some((p) => p.id === selected) ? selected : ""}
                  change={focusPaper}
                >
                  <option value="">{t("Select a node")}</option>
                  {visible.map((p) => (
                    <option key={p.id} value={p.id}>
                      {titleOf(p)}
                    </option>
                  ))}
                </Choice>
              )}
              {aggregate && papers.length <= pageSize && (
                <button className="viz-tool" onClick={() => setShowFull(true)}>
                  {t("Show all papers")}
                </button>
              )}
              {narrow && showFull && !clusterId && papers.length > 18 && (
                <button className="viz-tool" onClick={() => setShowFull(false)}>
                  {t("Group by direction")}
                </button>
              )}
              {clusterId && (
                <button
                  className="viz-tool"
                  onClick={() => {
                    setClusterId("");
                    setPage(0);
                  }}
                >
                  <ArrowLeft size={13} /> {t("All clusters")}
                </button>
              )}
              <ZoomBar
                plus={() => zoomBy(1.35)}
                minus={() => zoomBy(1 / 1.35)}
                fit={() =>
                  cy.current?.animate(
                    { fit: { eles: cy.current.elements(), padding: 40 } },
                    { duration: 320, easing: "ease-out-cubic" },
                  )
                }
              />
            </div>
          </div>

          <div
            ref={canvas}
            data-testid="graph-canvas"
            aria-label={t("Interactive paper relationship network")}
            className="viz-cy"
          />

          <div className="viz-graph-legend">
            {legendTypes.map(([type, count]) => (
              <button
                key={type}
                type="button"
                className={
                  "viz-legend-chip " + (relation === type ? "active" : "")
                }
                onClick={() => setRelation(relation === type ? "" : type)}
              >
                <i
                  style={{
                    borderColor: edgeColors[type],
                    borderTopStyle: lineStyles[type],
                  }}
                />
                {t(pretty(type))} ({formatNumber(count)})
              </button>
            ))}
          </div>

          <div className="viz-foot">
            <span>
              <GitBranch size={13} />
              {aggregate
                ? t("Select a direction cluster to explore its papers")
                : t(
                    "Hover nodes or edges to preview · Click a node for neighbors or an edge for evidence",
                  )}
            </span>
            <span>
              {aggregate
                ? t("{nodes} clusters · {edges} edges", {
                    nodes: formatNumber(groups.size),
                    edges: formatNumber(edges.length),
                  })
                : t("{nodes} nodes · {edges} edges", {
                    nodes: formatNumber(visible.length),
                    edges: formatNumber(shownEdges.length),
                  })}
            </span>
          </div>

          {clusterId && pageCount > 1 && (
            <div className="viz-pagination">
              <button
                aria-label={t("Previous graph page")}
                disabled={!safePage}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft size={14} />
              </button>
              {t("{page} of {total}", { page: safePage + 1, total: pageCount })}
              <button
                aria-label={t("Next graph page")}
                disabled={safePage === pageCount - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {hoverTip && (
        <div
          className="viz-tooltip"
          style={{
            left: Math.max(
              10,
              Math.min(hoverTip.x + 14, window.innerWidth - 328),
            ),
            top: Math.max(
              8,
              Math.min(hoverTip.y + 18, window.innerHeight - 160),
            ),
          }}
        >
          <strong>{hoverTip.title}</strong>
          <div className="viz-tooltip-meta">
            <span>{hoverTip.meta}</span>
          </div>
          {hoverTip.desc && (
            <div className="viz-tooltip-desc">{hoverTip.desc}</div>
          )}
        </div>
      )}

      {edge && (
        <motion.div
          key={edge.id}
          className="viz-inspector"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
        >
          <div className="viz-inspector-title">
            <div>
              <div className="viz-eyebrow">
                <Link2 size={12} /> {t("Relationship evidence")}
              </div>
              <h3>{t(pretty(edge.relationType))}</h3>
            </div>
            <button
              aria-label={t("Close evidence")}
              className="viz-tool"
              onClick={() => setEdgeId("")}
            >
              <X size={14} />
            </button>
          </div>
          <p>
            {titleOf(paperMap.get(edge.sourcePaperId)!)} →{" "}
            {titleOf(paperMap.get(edge.targetPaperId)!)}
          </p>
          <div className="viz-evidence">
            {edge.evidence || t("Evidence text is unavailable in this view.")}
          </div>
          <div className="viz-evidence-meta">
            <span>
              <CheckCircle2 size={13} />
              {t(pretty(edge.verificationStatus || "unrecorded"))}
            </span>
            {typeof edge.confidence === "number" && (
              <span>
                {t("{count}% confidence", {
                  count: Math.round(edge.confidence * 100),
                })}
              </span>
            )}
            {safeLink(edge.evidenceSource) ? (
              <a
                href={safeLink(edge.evidenceSource)}
                target="_blank"
                rel="noreferrer"
              >
                {t("Evidence source ↗")}
              </a>
            ) : (
              edge.evidenceSource && <span>{edge.evidenceSource}</span>
            )}
            {!publicMode && (
              <button
                className="viz-text-action"
                onClick={() => setEdit(edge.id)}
              >
                {t("Edit relationship")}
              </button>
            )}
          </div>
        </motion.div>
      )}

      <div className="viz-inspector">
        <div className="viz-list-title">
          <div>
            <div className="viz-eyebrow">
              <Link2 size={12} /> {t("Evidence index")}
            </div>
            <h3>{t("Recorded relationships")}</h3>
          </div>
          <span className="viz-count">{formatNumber(relationIndex.length)}</span>
        </div>
        {!relationIndex.length ? (
          <p>{t("No relationships have been recorded for these papers.")}</p>
        ) : (
          <div className="viz-relation-list">
            {relationIndex.slice(0, edgeLimit).map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  setEdgeId(r.id);
                  setPath(null);
                  setPathAttempt(false);
                  onSelect("");
                }}
              >
                <span>{titleOf(paperMap.get(r.sourcePaperId)!)}</span>
                <small style={{ color: edgeColors[r.relationType] }}>
                  {t(pretty(r.relationType))} <ArrowRight size={11} />
                </small>
                <span>{titleOf(paperMap.get(r.targetPaperId)!)}</span>
                <ChevronRight size={13} />
              </button>
            ))}
            {relationIndex.length > edgeLimit && (
              <button
                className="viz-text-action"
                onClick={() => setEdgeLimit((n) => n + 14)}
              >
                {t("Show more relationships")} <ChevronDown size={13} />
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
