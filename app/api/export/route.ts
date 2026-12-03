import { getOpenAtlas } from '@/lib/open-atlas';
import { directionBranch } from '@/lib/ui';
import { exportOpenPapers } from '@/lib/open-export';
import { fail, handle } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const p = new URL(req.url).searchParams;
  const atlas = await getOpenAtlas(p.get('domain'));
  const format = (p.get('format') || 'bibtex').toLowerCase();
  if (!['bibtex', 'ris', 'csv', 'json'].includes(format)) {
    fail(400, 'Unsupported export format.');
  }
  const q = (p.get('q') || '').trim().toLowerCase();
  const directionId = p.get('directionId') || '';
  const methodId = p.get('methodId') || '';
  const venue = p.get('venue') || '';
  const tier = p.get('tier') || '';
  const idsParam = p.get('ids');
  const idSet = idsParam ? new Set(idsParam.split(',').filter(Boolean)) : null;
  const allowedDirs = directionId ? directionBranch(directionId, atlas.directions) : null;

  const matched = atlas.papers.filter((paper) => {
    if (idSet && !idSet.has(paper.id)) return false;
    if (allowedDirs && !paper.directionIds.some((id) => allowedDirs.has(id))) return false;
    if (methodId && !paper.methodIds.includes(methodId)) return false;
    if (venue && paper.venueAcronym !== venue && paper.venue !== venue) return false;
    if (tier === 'ccf-a' && !paper.isCcfA) return false;
    if (tier === 'cas-q1' && !paper.isCasQ1) return false;
    if (q) {
      const hay = [paper.title, paper.shortTitle, paper.venue, paper.doi, ...paper.authors]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const payload = exportOpenPapers(format as 'bibtex' | 'ris' | 'csv' | 'json', matched);
  const ext = format === 'bibtex' ? 'bib' : format;
  const mime =
    format === 'json'
      ? 'application/json; charset=utf-8'
      : format === 'csv'
        ? 'text/csv; charset=utf-8'
        : 'text/plain; charset=utf-8';

  return new Response(payload, {
    headers: {
      'Content-Type': mime,
      'Content-Disposition': `attachment; filename="research-atlas-${atlas.meta.domainSlug}.${ext}"`,
    },
  });
});
