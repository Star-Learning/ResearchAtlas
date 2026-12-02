"use client";
import { useState } from "react";
import { Check, Link2, Trash2, X } from "lucide-react";
import type { VPaper, VRelation } from "@/lib/visualization/model";
import { relationTypes, pretty, titleOf } from "@/lib/visualization/model";
import { Choice } from "./shared";
import { useLocale } from "@/components/shared/Language";
export default function EdgeEditor({
  papers,
  edge,
  close,
  saved,
}: {
  papers: VPaper[];
  edge?: VRelation;
  close: () => void;
  saved: () => void;
}) {const { t } = useLocale();
  const [source, setSource] = useState(
      edge?.sourcePaperId || papers[0]?.id || "",
    ),
    [target, setTarget] = useState(edge?.targetPaperId || papers[1]?.id || "");
  const [kind, setKind] = useState(edge?.relationType || "CITES"),
    [evidence, setEvidence] = useState(edge?.evidence || ""),
    [origin, setOrigin] = useState(edge?.evidenceSource || "");
  const [confidence, setConfidence] = useState(String(edge?.confidence ?? "")),
    [status, setStatus] = useState(edge?.verificationStatus || "PENDING");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [deleting, setDeleting] = useState(false);
  const submit = async (del = false) => {
    if (
      !del &&
      (!source ||
        !target ||
        source === target ||
        !evidence.trim() ||
        !origin.trim())
    ) {
      setError(
        "Select two different papers and include the supporting evidence and its source.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "relations",
          action: del ? "delete" : edge ? "update" : "create",
          id: edge?.id,
          data: {
            sourcePaperId: source,
            targetPaperId: target,
            relationType: kind,
            evidence: evidence.trim(),
            evidenceSource: origin.trim(),
            confidence: confidence === "" ? null : Number(confidence),
            verificationStatus: status,
          },
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: unknown };
        throw new Error(
          typeof body.error === "string"
            ? body.error
            : "Could not save this relationship.",
        );
      }
      window.dispatchEvent(new Event("atlas:refresh"));
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="viz-edge-editor"
      aria-label={t("Relationship editor")}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="viz-list-title">
        <Link2 size={16} />
        <h3>{edge ? t("Edit relationship") : t("Add relationship")}</h3>
        <button
          type="button"
          aria-label={t("Close relationship editor")}
          onClick={close}
        >
          <X size={16} />
        </button>
      </div>
      <div className="viz-editor-grid">
        <Choice label={t("Source paper")} value={source} change={setSource}>
          {papers.map((p) => (
            <option value={p.id} key={p.id}>
              {titleOf(p)}
            </option>
          ))}
        </Choice>
        <Choice label={t("Target paper")} value={target} change={setTarget}>
          {papers.map((p) => (
            <option value={p.id} key={p.id}>
              {titleOf(p)}
            </option>
          ))}
        </Choice>
        <Choice label={t("Relation type")} value={kind} change={setKind}>
          {relationTypes.map((type) => (
            <option key={type} value={type}>
              {t(pretty(type))}
            </option>
          ))}
        </Choice>
        <Choice label={t("Verification")} value={status} change={setStatus}>
          <option value="PENDING">{t("Pending review")}</option>
          <option value="VERIFIED">{t("Verified")}</option>
          <option value="REJECTED">{t("Rejected")}</option>
        </Choice>
        <label className="viz-choice">
          <span>{t("Evidence source")}</span>
          <input
            required
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder={t("Source URL or bibliographic locator")}
          />
        </label>
        <label className="viz-choice">
          <span>{t("Confidence")}</span>
          <input
            placeholder={t("Unrecorded")}
            type="number"
            min="0"
            max="1"
            step=".01"
            value={confidence}
            onChange={(e) => setConfidence(e.target.value)}
          />
        </label>
        <label className="viz-choice viz-full">
          <span>{t("Supporting evidence")}</span>
          <textarea
            required
            rows={3}
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            placeholder={t("Describe the passage, table or reference supporting this relationship.")}
          />
        </label>
      </div>
      {error && <p role="alert">{t(error)}</p>}
      <div className="viz-editor-actions">
        {edge && (
          <button
            type="button"
            className="viz-danger"
            disabled={busy}
            onClick={() => (deleting ? void submit(true) : setDeleting(true))}
          >
            <Trash2 size={14} />
            {deleting ? t("Confirm deletion") : t("Delete relationship")}
          </button>
        )}
        <button
          type="button"
          className="viz-tool"
          disabled={busy}
          onClick={close}
        >
          {t("Cancel")}
        </button>
        <button className="viz-primary" disabled={busy}>
          <Check size={14} />
          {busy ? t("Saving…") : t("Save relationship")}
        </button>
      </div>
    </form>
  );
}
