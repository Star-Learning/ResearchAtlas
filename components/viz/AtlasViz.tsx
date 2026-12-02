"use client";
import { matchesTerm } from "@/lib/i18n/messages";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Filter, Search, X } from "lucide-react";
import {
  defaultFilters,
  filterPapers,
  hierarchy,
  indexPapers,
} from "@/lib/visualization/model";
import type { Clock, VizData, VizFilters } from "@/lib/visualization/model";
import { Choice, PaperDetail } from "./shared";
import { VisualizationLoading } from "@/components/shared/UI";
import "./viz.css";
import { useLocale } from "@/components/shared/Language";

const pending = () => <VisualizationLoading className="viz-loading"/>;
const Timeline = dynamic(() => import("./Timeline"), {
  ssr: false,
  loading: pending,
});
const Landscape = dynamic(() => import("./Landscape"), {
  ssr: false,
  loading: pending,
});
const Graph = dynamic(() => import("./Graph"), {
  ssr: false,
  loading: pending,
});

export default function AtlasViz({
  kind,
  data,
  onPaper,
  onDomainChange,
  publicMode = false,
}: {
  kind: "timeline" | "landscape" | "graph";
  data: VizData;
  onPaper?: (id: string) => void;
  onDomainChange?: (id: string) => void;
  publicMode?: boolean;
}) {const { t, term, number: formatNumber } = useLocale();
  const [filters, setFilters] = useState<VizFilters>({
    ...defaultFilters,
    domain: data.domainId || "",
  });
  const [showFilters, setShowFilters] = useState(false),
    [text, setText] = useState(""),
    [clock, setClock] = useState<Clock>("publication");
  const [selected, setSelected] = useState("");
  useEffect(() => {
    const timer = setTimeout(
      () => setFilters((f) => ({ ...f, query: text })),
      160,
    );
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(() => {
    setFilters((f) => ({
      ...f,
      domain: data.domainId || "",
      direction: "",
      method: "",
      venue: "",
    }));
    setSelected("");
  }, [data.domainId]);
  const change = (key: keyof VizFilters, v: string) =>
    setFilters((f) => ({
      ...f,
      [key]: v,
      ...(key === "domain" ? { direction: "" } : {}),
    }));
  const tree = useMemo(() => hierarchy(data.directions), [data.directions]);
  const index = useMemo(
    () => indexPapers(data.papers, tree),
    [data.papers, tree],
  );
  const query = filters.query.trim().toLowerCase();
  const scope = useMemo(
    () =>
      filterPapers(
        index,
        { ...filters, query: "" },
        kind === "timeline" ? clock : "publication",
      ),
    [index, filters, clock, kind],
  );
  const papers = useMemo(() => {
    if (!query) return scope;
    const directionMatches = new Set(
      data.directions
        .filter((d) => matchesTerm(d.name, query))
        .map((d) => d.id),
    );
    const ids = new Set(
      index
        .filter(
          (i) =>
            i.search.includes(query) ||
            [...i.directions].some((id) => directionMatches.has(id)),
        )
        .map((i) => i.paper.id),
    );
    return scope.filter((p) => ids.has(p.id));
  }, [scope, query, data.directions, index]);
  const dirs = useMemo(
    () =>
      data.directions.filter(
        (d) => !filters.domain || d.domainId === filters.domain,
      ),
    [data.directions, filters.domain],
  );
  const domains = data.domains,
    methods = data.methods;
  const venues = useMemo(
    () =>
      [
        ...new Set(
          data.papers.map((p) => p.venue).filter((x): x is string => !!x),
        ),
      ].sort(),
    [data.papers],
  );
  const paper = papers.find((p) => p.id === selected);
  const yearError = filters.from && filters.to && +filters.to < +filters.from;
  const active = [
    filters.direction,
    filters.venue,
    filters.method,
    filters.from,
    filters.to,
  ].filter(Boolean).length;
  const reset = () => {
    setFilters({ ...defaultFilters, domain: data.domainId || "" });
    setText("");
    setSelected("");
  };
  return (
    <section
      className={"atlas-viz viz-" + kind}
      aria-label={t({timeline:"Timeline explorer",landscape:"Landscape explorer",graph:"Graph explorer"}[kind])}
    >
      <div className="viz-querybar">
        <label className="viz-search">
          <Search size={15} />
          <input
            aria-label={t("Search visualization")}
            placeholder={
              kind === "landscape"
                ? t("Search directions or papers…")
                : t("Search papers, authors or DOI…")
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {text && (
            <button aria-label={t("Clear search")} onClick={() => setText("")}>
              <X size={14} />
            </button>
          )}
        </label>
        <button
          className={`viz-tool ${showFilters || active ? "is-active" : ""}`}
          onClick={() => setShowFilters(!showFilters)}
          aria-expanded={showFilters}
        >
          <Filter size={14} />{" "}{t("Filters")}{" "}{active > 0 && <b>{active}</b>}
        </button>
        <span className="viz-match">
          <i />
          {t(papers.length === 1 ? "{count} paper in view" : "{count} papers in view", {count:formatNumber(papers.length)})}
        </span>
      </div>
      {showFilters && (
        <div className="viz-filter-panel">
          <Choice
            label={t("Domain")}
            value={filters.domain}
            change={(v) => {
              if (onDomainChange && v && v !== data.domainId) onDomainChange(v);
              else change("domain", v);
            }}
          >
            {!data.domainId && <option value="">{t("All domains")}</option>}
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {term(d.name)}
              </option>
            ))}
          </Choice>
          <Choice
            label={t("Direction")}
            value={filters.direction}
            change={(v) => change("direction", v)}
          >
            <option value="">{t("All directions")}</option>
            {dirs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.parentId ? "· " : ""}
                {term(d.name)}
              </option>
            ))}
          </Choice>
          <Choice
            label={t("Venue")}
            value={filters.venue}
            change={(v) => change("venue", v)}
          >
            <option value="">{t("All venues")}</option>
            {venues.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Choice>
          <Choice
            label={t("Method")}
            value={filters.method}
            change={(v) => change("method", v)}
          >
            <option value="">{t("All methods")}</option>
            {methods.map((m) => (
              <option key={m.id} value={m.id}>
                {term(m.name)}
              </option>
            ))}
          </Choice>
          <label className="viz-choice">
            <span>{t("Year from")}</span>
            <input
              aria-label={t("Year from")}
              type="number"
              min="1000"
              max="9999"
              placeholder={t("Earliest")}
              value={filters.from}
              onChange={(e) => change("from", e.target.value)}
            />
          </label>
          <label className="viz-choice">
            <span>{t("Year through")}</span>
            <input
              aria-label={t("Year through")}
              type="number"
              min="1000"
              max="9999"
              placeholder={t("Latest")}
              value={filters.to}
              onChange={(e) => change("to", e.target.value)}
            />
          </label>
          <button className="viz-text-action" onClick={reset}>
            {t("Clear filters")}
          </button>
          {yearError && (
            <p role="alert">{t("End year must be at least the start year.")}</p>
          )}
        </div>
      )}
      {kind === "timeline" && (
        <Timeline
          {...{ data, papers, tree, filters, clock, setClock, selected }}
          onSelect={setSelected}
        />
      )}
      {kind === "landscape" && (
        <Landscape
          {...{ data, papers, tree, filters }}
          onSelect={setSelected}
        />
      )}
      {kind === "graph" && (
        <Graph
          {...{ data, papers, tree, selected, publicMode }}
          onSelect={setSelected}
        />
      )}
      {paper && (
        <PaperDetail
          paper={paper}
          data={data}
          close={() => setSelected("")}
          open={onPaper}
        />
      )}
    </section>
  );
}
