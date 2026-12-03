import { getOpenAtlas } from '@/lib/open-atlas';
import { directionBranch } from '@/lib/ui';
import { handle, json } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const p = new URL(req.url).searchParams;
  const atlas = await getOpenAtlas(p.get('domain'));
  const q = (p.get('q') || '').trim().toLowerCase();
  const directionId = p.get('directionId') || '';
  const methodId = p.get('methodId') || '';
  const venue = p.get('venue') || '';
  const tier = p.get('tier') || '';
  const hasCode = p.get('hasCode') === '1';
  const sort = p.get('sort') || 'citations';
  const page = Math.max(1, Number(p.get('page') || 1));
  const pageSize = Math.min(100, Math.max(1, Number(p.get('pageSize') || 20)));

  const allowedDirs = directionId ? directionBranch(directionId, atlas.directions) : null;

  const filtered = atlas.papers.filter((paper) => {
    if (allowedDirs && !paper.directionIds.some((id) => allowedDirs.has(id))) return false;
    if (methodId && !paper.methodIds.includes(methodId)) return false;
    if (venue && paper.venueAcronym !== venue && paper.venue !== venue) return false;
    if (tier === 'ccf-a' && !paper.isCcfA) return false;
    if (tier === 'cas-q1' && !paper.isCasQ1) return false;
    if (hasCode && !paper.codeUrl) return false;
    if (q) {
      const hay = [
        paper.title,
        paper.shortTitle,
        paper.abstract,
        paper.venue,
        paper.venueAcronym,
        paper.doi,
        ...paper.authors,
        ...(paper.keywords || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sort === 'newest') {
      return (b.publicationYear || 0) - (a.publicationYear || 0) || (b.citationCount || 0) - (a.citationCount || 0);
    }
    if (sort === 'oldest') {
      return (a.publicationYear || 9999) - (b.publicationYear || 9999) || (b.citationCount || 0) - (a.citationCount || 0);
    }
    if (sort === 'title') {
      return a.title.localeCompare(b.title);
    }
    return (b.citationCount || 0) - (a.citationCount || 0) || (b.publicationYear || 0) - (a.publicationYear || 0);
  });

  const start = (page - 1) * pageSize;
  return json({
    total: filtered.length,
    page,
    pageSize,
    papers: filtered.slice(start, start + pageSize),
  });
});
