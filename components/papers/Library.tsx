'use client';

import { useState, useEffect } from 'react';
import { useWorkspace } from '@/components/layout/context';
import {
  CopyButton,
  Empty,
  Searchbox,
  formatBibtex,
} from '@/components/shared/UI';
import { endpoint, human, safeLink } from '@/lib/ui';
import { Paper } from '@/lib/types';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  ExternalLink,
  FileText,
  Quote,
} from 'lucide-react';
import { Modal } from '@/components/ui/dialog';
import { useLocale } from '@/components/shared/Language';

export default function Library() {
  const { t, term, number: formatNumber } = useLocale();
  const { data: d, paper, refresh, message } = useWorkspace();

  const [q, setQ] = useState('');
  const [dir, setDir] = useState('');
  const [method, setMethod] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Paper[]>([]);
  const [total, setTotal] = useState(0);
  const [ids, setIds] = useState<string[]>([]);
  const [fmt, setFmt] = useState('bibtex');
  const [bulk, setBulk] = useState('');
  const [target, setTarget] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(true);
  const size = 15;

  useEffect(() => {
    let stale = false;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q,
          directionId: dir,
          methodId: method,
          sort,
          page: String(page),
          pageSize: String(size),
          domainId: d.domainId,
        });
        const j = await endpoint('/api/papers?' + params);
        if (!stale) {
          setRows(j.papers);
          setTotal(j.total);
          setErr('');
          if (page > 1 && !j.papers.length) setPage(1);
        }
      } catch (e) {
        if (!stale) setErr((e as Error).message);
      } finally {
        if (!stale) setBusy(false);
      }
    }, 160);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q, dir, method, sort, page, d]);

  const select = (id: string) =>
    setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);

  const exportHref =
    '/api/export?' +
    new URLSearchParams({
      format: fmt,
      domainId: d.domainId,
      ...(ids.length
        ? { ids: ids.join(',') }
        : { q, directionId: dir, methodId: method }),
    });

  return (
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
        <select
          aria-label={t('Filter by direction')}
          value={dir}
          onChange={(e) => {
            setDir(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{t('All directions')}</option>
          {d.directions.map((x) => (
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
          {d.methods.map((x) => (
            <option key={x.id} value={x.id}>
              {term(x.name)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('Sort papers')}
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="newest">{t('Newest')}</option>
          <option value="citations">{t('Most cited')}</option>
          <option value="oldest">{t('Oldest')}</option>
          <option value="title">{t('Title A–Z')}</option>
        </select>
        <div className="push" />
        <select
          aria-label={t('Export format')}
          value={fmt}
          onChange={(e) => setFmt(e.target.value)}
        >
          {['bibtex', 'ris', 'csv', 'json'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <a className="btn" href={exportHref} download>
          <Download size={15} />
          {t('Export')}
        </a>
      </div>

      {ids.length > 0 && (
        <div className="bulk">
          <b>{t('{count} selected', { count: formatNumber(ids.length) })}</b>
          {['classify', 'tag'].map((x) => (
            <button
              className="btn"
              key={x}
              onClick={() => {
                setTarget('');
                setBulk(x);
              }}
            >
              {x === 'tag' ? t('Add tags') : t('Classify')}
            </button>
          ))}
          <button onClick={() => setIds([])}>{t('Clear')}</button>
        </div>
      )}

      {err && (
        <p role="alert" className="error">
          {t(err)}
        </p>
      )}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label={t('Select page')}
                  checked={!!rows.length && rows.every((p) => ids.includes(p.id))}
                  onChange={(e) =>
                    setIds(
                      e.target.checked
                        ? [...new Set([...ids, ...rows.map((p) => p.id)])]
                        : ids.filter((id) => !rows.some((p) => p.id === id)),
                    )
                  }
                />
              </th>
              <th>{t('Publication')}</th>
              <th>{t('Year')}</th>
              <th>{t('Citations')}</th>
              <th>{t('Direction')}</th>
              <th>{t('Verification')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const pDirs = p.directionIds
                .map((id) => d.directions.find((x) => x.id === id))
                .filter(Boolean);
              const pMethod = p.methodIds
                .map((id) => d.methods.find((m) => m.id === id))
                .find(Boolean);
              const pdfHref = safeLink(p.pdfUrl);
              const codeHref = safeLink(p.codeUrl);
              const doiHref = p.doi ? 'https://doi.org/' + p.doi : safeLink(p.url);

              return (
                <tr key={p.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={t('Select {name}', { name: p.title })}
                      checked={ids.includes(p.id)}
                      onChange={() => select(p.id)}
                    />
                  </td>
                  <td>
                    <button
                      className="paper-title"
                      onClick={() => paper(p.id)}
                    >
                      {p.title}
                    </button>
                    <small>
                      {p.authors.slice(0, 3).join(', ')}
                      {p.authors.length > 3 ? ' et al.' : ''} ·{' '}
                      {p.venue || t('Venue unrecorded')}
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
                          title={t('Open source')}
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
                          title="PDF"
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
                          title={t('Code repository')}
                        >
                          <Code2 size={12} /> {t('Code')}
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="mono">{p.publicationYear || '—'}</td>
                  <td className="mono">
                    {typeof p.citationCount === 'number' ? (
                      <span
                        className={
                          'cite-pill ' +
                          (p.citationCount >= 1000 ? 'seminal' : '')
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
                      {pDirs.length ? (
                        pDirs.slice(0, 2).map((dirItem) => (
                          <span className="tag" key={dirItem!.id}>
                            {term(dirItem!.name)}
                          </span>
                        ))
                      ) : (
                        <span className="tag">{t('Unassigned')}</span>
                      )}
                      {pDirs.length > 2 && (
                        <span className="tag">+{pDirs.length - 2}</span>
                      )}
                      {pMethod && (
                        <span className="tag tag-method">
                          {term(pMethod.name)}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span
                      className={
                        'status ' +
                        (p.verificationStatus === 'VERIFIED' ? 'ok' : '')
                      }
                    >
                      {t(human(p.verificationStatus))}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!rows.length && (
        <Empty
          title={busy ? t('Loading papers…') : t('No matching papers')}
        />
      )}

      <footer className="pagination">
        <span>
          {t('{count} papers · Page {page} of {total}', {
            count: formatNumber(total),
            page,
            total: Math.max(1, Math.ceil(total / size)),
          })}
        </span>
        <button
          aria-label={t('Previous page')}
          className="icon-btn"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          aria-label={t('Next page')}
          className="icon-btn"
          disabled={page * size >= total}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </footer>

      {bulk && (
        <Modal
          title={
            bulk === 'tag'
              ? t('Tag selected papers')
              : t('Classify selected papers')
          }
          close={() => setBulk('')}
        >
          <label>
            {bulk === 'tag' ? t('Tag') : t('Direction')}
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">{t('Choose…')}</option>
              {(bulk === 'tag' ? d.tags : d.directions).map((x) => (
                <option value={x.id} key={x.id}>
                  {term(x.name)}
                </option>
              ))}
            </select>
          </label>
          <footer className="form-foot">
            <button
              className="btn primary"
              disabled={!target}
              onClick={async () => {
                try {
                  await endpoint('/api/workspace', {
                    entity: 'papers',
                    action: bulk,
                    data: {
                      paperIds: ids,
                      [bulk === 'tag' ? 'tagIds' : 'directionIds']: [target],
                    },
                  });
                  await refresh();
                  setIds([]);
                  setBulk('');
                  message('Selected papers updated.');
                } catch (e) {
                  setErr((e as Error).message);
                  setBulk('');
                }
              }}
            >
              {t('Apply to {count} papers', {
                count: formatNumber(ids.length),
              })}
            </button>
          </footer>
        </Modal>
      )}
    </div>
  );
}
