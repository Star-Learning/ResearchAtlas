import { exportPapers } from "@/lib/metadata/formats";
import { fail, privateHeaders } from "./http";
export function fileFormat(value: unknown) {
  const format = String(value || "json").toLowerCase();
  if (format === "bib") return "bibtex";
  if (
    format === "json" ||
    format === "csv" ||
    format === "ris" ||
    format === "bibtex"
  )
    return format;
  return fail(400, "Choose JSON, CSV, RIS or BibTeX.");
}
export function exportResponse(
  raw: string,
  papers: Parameters<typeof exportPapers>[1],
) {
  const format = fileFormat(raw),
    ext = format === "bibtex" ? "bib" : format;
  const mime = {
    json: "application/json",
    bibtex: "application/x-bibtex",
    csv: "text/csv",
    ris: "application/x-research-info-systems",
  }[format];
  return new Response(exportPapers(format, papers), {
    headers: {
      ...privateHeaders,
      "Content-Type": mime + "; charset=utf-8",
      "Content-Disposition": 'attachment; filename="atlas.' + ext + '"',
    },
  });
}
