/**
 * Lightweight, zero-dependency ESM bibliography exporter compatible with
 * Cloudflare Workers (workerd) and Node.js.
 */
import type { EnrichedPaper } from '@/lib/open-atlas';

const FIELDS = [
  'title',
  'shortTitle',
  'authors',
  'publicationYear',
  'venue',
  'doi',
  'url',
  'abstract',
  'keywords',
  'paperType',
  'metadataSource',
  'publicationDate',
  'preprintDate',
  'arxivId',
  'openAlexId',
  'citationCount',
  'pdfUrl',
  'codeUrl',
] as const;

const single = (v: unknown) =>
  String(v ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function exportOpenPapers(
  format: 'bibtex' | 'ris' | 'csv' | 'json',
  papers: EnrichedPaper[],
): string {
  if (format === 'json') {
    const records = papers.map((p) =>
      Object.fromEntries(FIELDS.map((k) => [k, p[k] ?? null])),
    );
    return JSON.stringify(records, null, 2);
  }

  if (format === 'csv') {
    const header = FIELDS.join(',');
    const rows = papers.map((p) =>
      FIELDS.map((k) => {
        if (k === 'authors') return escapeCsvCell((p.authors || []).join(' | '));
        if (k === 'keywords') return escapeCsvCell((p.keywords || []).join(' | '));
        return escapeCsvCell(p[k] ?? '');
      }).join(','),
    );
    return [header, ...rows].join('\n');
  }

  if (format === 'ris') {
    return papers
      .map((p) => {
        const lines: string[] = [
          'TY  - ' + (/conf|proc/i.test(p.paperType || '') ? 'CONF' : 'JOUR'),
          'TI  - ' + single(p.title),
          ...(p.authors || []).map((a) => 'AU  - ' + single(a)),
          ...(p.publicationYear ? ['PY  - ' + p.publicationYear] : []),
          ...(p.venue ? ['JO  - ' + single(p.venue)] : []),
          ...(p.doi ? ['DO  - ' + single(p.doi)] : []),
          ...(p.url ? ['UR  - ' + single(p.url)] : []),
          ...(p.abstract ? ['AB  - ' + single(p.abstract)] : []),
          ...(p.keywords || []).map((k) => 'KW  - ' + single(k)),
          'ER  - ',
        ];
        return lines.join('\n');
      })
      .join('\n\n');
  }

  // BibTeX
  return papers
    .map((p, i) => {
      const firstAuthor = (p.authors?.[0] || 'paper')
        .split(/\s+/)
        .pop()!
        .replace(/[^a-z0-9]/gi, '')
        .toLowerCase();
      const key = `${firstAuthor || 'paper'}${p.publicationYear || ''}_${i + 1}`;
      const isConf = /conf|proc|cvpr|iccv|eccv|neurips|aaai|ijcai|icml|acm mm/i.test(
        `${p.paperType || ''} ${p.venue || ''}`,
      );
      const entryType = isConf ? 'inproceedings' : 'article';
      const venueKey = isConf ? 'booktitle' : 'journal';
      const fields: [string, string][] = [
        ['title', `{${single(p.title)}}`],
        ['author', `{${(p.authors || []).map(single).join(' and ')}}`],
        ...(p.publicationYear ? ([['year', `{${p.publicationYear}}`]] as [string, string][]) : []),
        ...(p.venue ? ([[venueKey, `{${single(p.venue)}}`]] as [string, string][]) : []),
        ...(p.doi ? ([['doi', `{${single(p.doi)}}`]] as [string, string][]) : []),
        ...(p.url ? ([['url', `{${single(p.url)}}`]] as [string, string][]) : []),
      ];
      return `@${entryType}{${key},\n${fields
        .map(([k, v]) => `  ${k} = ${v}`)
        .join(',\n')}\n}`;
    })
    .join('\n\n');
}
