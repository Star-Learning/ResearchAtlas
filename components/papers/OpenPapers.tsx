'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  ExternalLink,
  FileText,
  Quote,
  RotateCcw,
} from 'lucide-react';
import { useOpenAtlas } from '@/components/layout/open-context';
import { DomainInlineSwitch } from '@/components/viz/DomainSelector';
import {
  CopyButton,
  Empty,
  Searchbox,
  formatBibtex,
} from '@/components/shared/UI';
import { directionBranch, safeLink } from '@/lib/ui';
import { useLocale } from '@/components/shared/Language';

type TierKey = 'all' | 'ccf-a' | 'cas-q1' | 'code';

export default function OpenPapers() {
  const { t, term, number: formatNumber } = useLocale();
  const { data, domainSlug, setDomainSlug, openPaper } = useOpenAtlas();

  const [q, setQ] = useState('');
  const [tier, setTier] = useState<TierKey>('all');
  const [dir, setDir] = useState('');
  const [method, setMethod] = useState('');
  const [venue, setVenue] = useState('');
  const [sort, setSort] = useState<'citations' | 'newest' | 'oldest' | 'title'>(
    'citations',
  );
  const [fmt, setFmt] = useState('bibtex');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    setQ('');
    setTier('all');
    setDir('');
    setMethod('');
    setVenue('');
    setPage(1);
  }, [domainSlug]);

  const papers = useMemo(
    () => (Array.isArray(data.papers) ? data.papers : []),
    [data.papers],
  );
  const directions = useMemo(
    () => (Array.isArray(data.directions) ? data.directions : []),
    [data.directions],
  );
  const methods = useMemo(
    () => (Array.isArray(data.methods) ? data.methods : []),
    [data.methods],
  );

  const venueOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of papers) {
      if (!p.venueAcronym) continue;
      map.set(p.venueAcronym, (map.get(p.venueAcronym) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [papers]);

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    const allowedDirs = dir ? directionBranch(dir, directions) : null;
    const list = papers.filter((p) => {
      const pDirectionIds = Array.isArray(p.directionIds) ? p.directionIds : [];
      const pMethodIds = Array.isArray(p.methodIds) ? p.methodIds : [];
      if (tier === 'ccf-a' && !p.isCcfA) return false;
      if (tier === 'cas-q1' && !p.isCasQ1) return false;
      if (tier === 'code' && !p.codeUrl) return false;
      if (allowedDirs && !pDirectionIds.some((id) => allowedDirs.has(id)))
        return false;
      if (method && !pMethodIds.includes(method)) return false;
      if (venue && p.venueAcronym !== venue) return false;
      if (qLower) {
        const hay = [
          p.title,
          p.shortTitle,
          p.abstract,
          p.venue,
          p.venueAcronym,
          p.doi,
          ...(Array.isArray(p.authors) ? p.authors : []),
          ...(Array.isArray(p.institutions) ? p.institutions : []).flatMap((i) =>
            i?.name ? [i.name, term(i.name)] : [],
          ),
          ...(Array.isArray(p.keywords) ? p.keywords : []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sort === 'newest') {
        return (
          (b.publicationYear || 0) - (a.publicationYear || 0) ||
          (b.citationCount || 0) - (a.citationCount || 0)
        );
      }
      if (sort === 'oldest') {
        return (
          (a.publicationYear || 9999) - (b.publicationYear || 9999) ||
          (b.citationCount || 0) - (a.citationCount || 0)
        );
      }
      if (sort === 'title') return (a.title || '').localeCompare(b.title || '');
      return (
        (b.citationCount || 0) - (a.citationCount || 0) ||
        (b.publicationYear || 0) - (a.publicationYear || 0)
      );
    });
    return list;
  }, [papers, directions, q, tier, dir, method, venue, sort, term]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportHref =
    '/api/export?' +
    new URLSearchParams({
      domain: domainSlug,
      format: fmt,
      ...(q ? { q } : {}),
      ...(dir ? { directionId: dir } : {}),
      ...(method ? { methodId: method } : {}),
      ...(venue ? { venue } : {}),
      ...(tier === 'ccf-a' || tier === 'cas-q1' ? { tier } : {}),
    });

  const hasFilters = Boolean(q || tier !== 'all' || dir || method || venue);

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>{t('Paper Library')}</h1>
          <p>
            {t(
              'Browse {count} verified papers indexed across CCF-A conferences and CAS Q1 journals.',
              { count: formatNumber(papers.length) },
            )}
          </p>
          <DomainInlineSwitch
            activeSlug={domainSlug}
            onSelectDomain={setDomainSlug}
            domainSummaries={data.meta?.domainSummaries}
          />
        </div>
        <div className="actions">
          <select
            aria-label={t('Export format')}
            value={fmt}
            onChange={(e) => setFmt(e.target.value)}
          >
            {['bibtex', 'ris', 'csv', 'json'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <a className="btn primary" href={exportHref} download>
            <Download size={15} />
            {t('Export')} ({formatNumber(filtered.length)})
          </a>
        </div>
      </header>

      <div className="panel library">
        <div className="tools">
          <Searchbox
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(1);
            }}
            placeholder={t('Search title, author, keyword or DOI')}
          />

          <div className="tier-pills" role="group">
            {(
              [
                ['all', 'All'],
                ['ccf-a', 'CCF-A'],
                ['cas-q1', 'CAS Q1'],
                ['code', 'Has code'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={'tier-pill ' + (tier === k ? 'active' : '')}
                aria-pressed={tier === k}
                onClick={() => {
                  setTier(k);
                  setPage(1);
                }}
              >
                {t(label)}
              </button>
            ))}
          </div>

          <select
            aria-label={t('Venue')}
            value={venue}
            onChange={(e) => {
              setVenue(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('All venues')}</option>
            {venueOptions.map(([acr, cnt]) => (
              <option key={acr} value={acr}>
                {acr} ({cnt})
              </option>
            ))}
          </select>

          <select
            aria-label={t('Filter by direction')}
            value={dir}
            onChange={(e) => {
              setDir(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('All directions')}</option>
            {directions.map((x) => (
              <option key={x.id} value={x.id}>
                {x.parentId ? '· ' : ''}
                {term(x.name)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('Filter by method')}
            value={method}
            onChange={(e) => {
              setMethod(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('All methods')}</option>
            {methods.map((x) => (
              <option key={x.id} value={x.id}>
                {term(x.name)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('Sort papers')}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as typeof sort);
              setPage(1);
            }}
          >
            <option value="citations">{t('Most cited')}</option>
            <option value="newest">{t('Newest')}</option>
            <option value="oldest">{t('Oldest')}</option>
            <option value="title">{t('Title A–Z')}</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setQ('');
                setTier('all');
                setDir('');
                setMethod('');
                setVenue('');
                setPage(1);
              }}
            >
              <RotateCcw size={13} />
              {t('Reset')}
            </button>
          )}
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t('Publication')}</th>
                <th>{t('Venue & Tier')}</th>
                <th>{t('Year')}</th>
                <th>{t('Citations')}</th>
                <th>{t('Direction')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const pDirectionIds = Array.isArray(p.directionIds) ? p.directionIds : [];
                const pMethodIds = Array.isArray(p.methodIds) ? p.methodIds : [];
                const pAuthors = Array.isArray(p.authors) ? p.authors : [];
                const pInstitutions = Array.isArray(p.institutions) ? p.institutions : [];
                const pDirs = pDirectionIds
                  .map((id) => directions.find((x) => x.id === id))
                  .filter(Boolean);
                const pMethod = pMethodIds
                  .map((id) => methods.find((m) => m.id === id))
                  .find(Boolean);
                const pdfHref = safeLink(p.pdfUrl);
                const codeHref = safeLink(p.codeUrl);
                const doiHref = p.doi
                  ? 'https://doi.org/' + p.doi
                  : safeLink(p.url);

                return (
                  <tr key={p.id}>
                    <td>
                      <button
                        type="button"
                        className="paper-title"
                        onClick={() => openPaper(p.id)}
                      >
                        {p.title}
                      </button>
                      <small className="paper-authors-row">
                        <span>
                          {pAuthors.slice(0, 3).join(', ')}
                          {pAuthors.length > 3 ? ' et al.' : ''}
                        </span>
                        {pInstitutions[0]?.name && (
                          <button
                            type="button"
                            className="paper-inst-pill"
                            title={t('Filter papers from this institution')}
                            onClick={(e) => {
                              e.stopPropagation();
                              setQ(pInstitutions[0].name);
                              setPage(1);
                            }}
                          >
                            <Building2 size={10} />
                            <span>{term(pInstitutions[0].name)}</span>
                          </button>
                        )}
                      </small>
                      {p.abstract && (
                        <div className="paper-snippet">{p.abstract}</div>
                      )}
                      <div className="paper-res-bar">
                        <CopyButton
                          compact
                          text={formatBibtex(p)}
                          label="Copy BibTeX"
                        />
                        {doiHref && (
                          <a
                            className="res-btn"
                            href={doiHref}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink size={12} /> DOI
                          </a>
                        )}
                        {pdfHref && (
                          <a
                            className="res-btn"
                            href={pdfHref}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <FileText size={12} /> PDF
                          </a>
                        )}
                        {codeHref && (
                          <a
                            className="res-btn"
                            href={codeHref}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Code2 size={12} /> {t('Code')}
                          </a>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <strong style={{ fontSize: 12.5, color: '#e2e8f0' }}>
                          {p.venueAcronym || t('Venue unrecorded')}
                        </strong>
                        {p.venueTier && (
                          <span
                            className={
                              'tier-badge ' +
                              (p.isCcfA && p.isCasQ1
                                ? 'tier-dual'
                                : p.isCcfA
                                  ? 'tier-ccfa'
                                  : p.isCasQ1
                                    ? 'tier-cas'
                                    : '')
                            }
                          >
                            {t(p.venueTier)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="mono">{p.publicationYear || '—'}</td>
                    <td className="mono">
                      {typeof p.citationCount === 'number' ? (
                        <span
                          className={
                            'cite-pill ' +
                            (p.citationCount >= 500 ? 'seminal' : '')
                          }
                        >
                          <Quote size={10} />
                          {formatNumber(p.citationCount)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <div className="tag-row" style={{ gap: 5 }}>
                        {pDirs.slice(0, 2).map((dItem) => (
                          <span className="tag" key={dItem!.id}>
                            {term(dItem!.name)}
                          </span>
                        ))}
                        {pMethod && (
                          <span className="tag tag-method">
                            {term(pMethod.name)}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!rows.length && <Empty title={t('No matching papers')} />}

        <footer className="pagination">
          <span>
            {t('{count} papers · Page {page} of {total}', {
              count: formatNumber(filtered.length),
              page: safePage,
              total: totalPages,
            })}
          </span>
          <button
            aria-label={t('Previous page')}
            className="icon-btn"
            disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            aria-label={t('Next page')}
            className="icon-btn"
            disabled={safePage >= totalPages}
            onClick={() => setPage(safePage + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </footer>
      </div>
    </div>
  );
}
