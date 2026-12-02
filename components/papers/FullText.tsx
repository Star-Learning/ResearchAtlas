"use client";

import { useEffect, useState } from "react";
import { endpoint } from "@/lib/ui";
import { useLocale } from "@/components/shared/Language";

export function FullText({ paperId }: { paperId: string }) {const { t } = useLocale();
  const path = `/api/papers/${encodeURIComponent(paperId)}/text`;
  const [content, setContent] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    endpoint(path).then(
      (result) => { if (active) setContent(result.content); },
      (reason: Error) => { if (active) setError(reason.message); },
    );
    return () => { active = false; };
  }, [path]);

  async function save() {
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      await endpoint(path, { content });
      setSaved(true);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return <section aria-label={t("Paper full text")}>
    <p>{t("Paste plain text to index it in the private paper library, up to 200,000 characters. Clear the field and save to remove the indexed text.")}</p>
    {content !== null && <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <label>{t("Full text")}<textarea rows={6} maxLength={200_000} value={content} disabled={saving} onChange={(event) => { setContent(event.target.value); setSaved(false); }}/></label>
      <div className="actions"><button className="btn primary" disabled={saving}>{t("Save full text")}</button>{saved && <span role="status">{t("Full text saved.")}</span>}</div>
    </form>}
    {content === null && !error && <p role="status">{t("Loading full text…")}</p>}
    {error && <p role="alert" className="error">{t(error)}</p>}
  </section>;
}
