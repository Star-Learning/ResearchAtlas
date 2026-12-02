"use client";

import { useEffect, useState } from "react";
import type { RefObject, ReactNode } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Code2,
  FileText,
  Minus,
  Plus,
  Quote,
  Scan,
  X,
  Network,
} from "lucide-react";
import { safeLink, titleOf, pretty } from "@/lib/visualization/model";
import type { VPaper, VizData } from "@/lib/visualization/model";
import { EASE_OUT_EXPO } from "@/components/shared/Motion";
import { useLocale } from "@/components/shared/Language";

export function useWidth(ref: RefObject<HTMLElement | null>, fallback = 920) {
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const measure = () => setWidth(Math.max(250, Math.floor(el.clientWidth)));
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    return () => resize.disconnect();
  }, [ref]);
  return width;
}

export function Choice({
  label,
  value,
  change,
  children,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="viz-choice">
      <span>{label}</span>
      <span className="viz-select-wrap">
        <select
          aria-label={label}
          value={value}
          onChange={(e) => change(e.target.value)}
        >
          {children}
        </select>
        <ChevronDown size={13} />
      </span>
    </label>
  );
}

export function ZoomBar({
  plus,
  minus,
  fit,
}: {
  plus: () => void;
  minus: () => void;
  fit: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="viz-zoom">
      <button aria-label={t("Zoom in")} title={t("Zoom in")} onClick={plus}>
        <Plus size={16} />
      </button>
      <button aria-label={t("Zoom out")} title={t("Zoom out")} onClick={minus}>
        <Minus size={16} />
      </button>
      <button aria-label={t("Fit view")} title={t("Fit view")} onClick={fit}>
        <Scan size={15} />
      </button>
    </div>
  );
}

export function PaperDetail({
  paper,
  data,
  close,
  open,
}: {
  paper: VPaper;
  data: VizData;
  close: () => void;
  open?: (id: string) => void;
}) {
  const { t, term, number: formatNumber } = useLocale();
  const external =
    safeLink(paper.url) ||
    (paper.doi ? "https://doi.org/" + encodeURI(paper.doi) : undefined);
  const pdf = safeLink(paper.pdfUrl);
  const code = safeLink(paper.codeUrl);
  const dirs = data.directions.filter((d) => paper.directionIds.includes(d.id));
  const methods = data.methods.filter((d) => paper.methodIds.includes(d.id));
  const rel = data.relations.filter(
    (r) => r.sourcePaperId === paper.id || r.targetPaperId === paper.id,
  );

  return (
    <motion.aside
      key={paper.id}
      className="viz-paper-detail"
      aria-label={t("Selected paper")}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
    >
      <div className="viz-detail-icon">
        <BookOpen size={19} />
      </div>
      <div className="viz-detail-content">
        <div className="viz-eyebrow">
          <i /> {t("Selected publication")}
        </div>
        <h3>{paper.title}</h3>
        <p>{(paper.authors || []).join(", ") || t("Authors unrecorded")}</p>
        <div className="viz-meta-row">
          {[
            paper.publicationDate?.slice(0, 10) || paper.publicationYear,
            paper.venue,
            ...methods.map((m) => term(m.name)),
          ]
            .filter(Boolean)
            .map((v, i) => (
              <span key={i}>{v}</span>
            ))}
          {typeof paper.citationCount === "number" && (
            <span
              className={
                "cite-pill " + (paper.citationCount >= 1000 ? "seminal" : "")
              }
            >
              <Quote size={10} /> {formatNumber(paper.citationCount)}{" "}
              {t("Citations")}
            </span>
          )}
        </div>
        {paper.abstract && (
          <div className="viz-detail-abstract">{paper.abstract}</div>
        )}
        {dirs.length > 0 && (
          <div className="viz-chips">
            {dirs.map((d) => (
              <span key={d.id}>{term(d.name)}</span>
            ))}
          </div>
        )}
        {rel.length > 0 && (
          <details>
            <summary>
              <Network size={13} />{" "}
              {t(
                rel.length === 1
                  ? "{count} connected record"
                  : "{count} connected records",
                { count: formatNumber(rel.length) },
              )}
            </summary>
            <ul>
              {rel.map((r) => (
                <li key={r.id}>
                  {t(pretty(r.relationType))} ·{" "}
                  {titleOf(
                    data.papers.find(
                      (p) =>
                        p.id ===
                        (r.sourcePaperId === paper.id
                          ? r.targetPaperId
                          : r.sourcePaperId),
                    ) || {
                      id: "",
                      title: t("Unlisted paper"),
                      methodIds: [],
                      directionIds: [],
                    },
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
        <div className="viz-detail-actions">
          {open && (
            <button onClick={() => open(paper.id)}>
              {t("Open paper")} <ArrowUpRight size={13} />
            </button>
          )}
          {external && (
            <a href={external} target="_blank" rel="noreferrer">
              {t("View source")} <ArrowUpRight size={13} />
            </a>
          )}
          {pdf && (
            <a href={pdf} target="_blank" rel="noreferrer">
              <FileText size={13} /> PDF
            </a>
          )}
          {code && (
            <a href={code} target="_blank" rel="noreferrer">
              <Code2 size={13} /> {t("Code")}
            </a>
          )}
        </div>
      </div>
      <button
        className="viz-icon-button"
        aria-label={t("Close paper details")}
        onClick={close}
      >
        <X size={16} />
      </button>
    </motion.aside>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="viz-empty">
      <Network size={26} />
      <strong>{children}</strong>
    </div>
  );
}
