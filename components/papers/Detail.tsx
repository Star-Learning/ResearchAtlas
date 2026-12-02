'use client';

import { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { FullText } from './FullText';
import { Modal } from '@/components/ui/dialog';
import { AtlasData, Paper } from '@/lib/types';
import { endpoint, human, safeLink } from '@/lib/ui';
import {
  BookOpen,
  Code2,
  Database,
  ExternalLink,
  FileText,
  NotebookPen,
  Pencil,
  Quote,
} from 'lucide-react';
import { CopyButton, Empty, formatApa, formatBibtex } from '@/components/shared/UI';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';
import { WorkspaceContext, useWorkspace } from '@/components/layout/context';
import { useLocale } from '@/components/shared/Language';

function ClassificationReview({ paper }: { paper: Paper }) {
  const { t, term } = useLocale();
  const { data, refresh } = useWorkspace();
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');

  async function confirm(directionId: string) {
    setPending(directionId);
    setError('');
    try {
      await endpoint('/api/workspace', {
        entity: 'papers',
        action: 'classify',
        data: { paperIds: [paper.id], directionIds: [directionId] },
      });
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending('');
    }
  }

  if (!paper.classifications?.length) return null;
  return (
    <section aria-label={t('Direction classifications')}>
      <h3>{t('Direction classifications')}</h3>
      <div className="simple-list">
        {paper.classifications.map((c) => {
          const direction = data.directions.find((d) => d.id === c.directionId);
          if (!direction) return null;
          return (
            <div className="record-line" key={direction.id}>
              <strong>{term(direction.name)}</strong>
              <p>
                {t(human(c.classificationSource))} ·{' '}
                {c.confirmed ? t('Confirmed') : t('Pending review')}
              </p>
              {!c.confirmed && (
                <button
                  className="btn"
                  disabled={!!pending}
                  onClick={() => void confirm(direction.id)}
                >
                  {t('Confirm {name}', { name: term(direction.name) })}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="error">
          {t(error)}
        </p>
      )}
    </section>
  );
}

export default function Detail({
  data: d,
  item: p,
  close,
  edit,
  onPaper,
}: {
  data: AtlasData;
  item: Paper;
  close: () => void;
  edit?: () => void;
  onPaper: (id: string) => void;
}) {
  const { t, term, number: formatNumber } = useLocale();
  const ctx = useContext(WorkspaceContext);
  const [tab, setTab] = useState('Metadata');

  const links = [
    ['Publication', p.url, ExternalLink],
    ['DOI', p.doi ? 'https://doi.org/' + p.doi : null, ExternalLink],
    ['PDF', p.pdfUrl, FileText],
    ['Code', p.codeUrl, Code2],
    ['Metadata source', p.metadataSource, ExternalLink],
  ].filter((x) => safeLink(x[1] as string | null)) as [
    string,
    string,
    typeof ExternalLink,
  ][];

  const edges = d.relations.filter(
    (r) => r.sourcePaperId === p.id || r.targetPaperId === p.id,
  );
  const linkedDatasets = d.datasets.filter((ds) =>
    p.datasetIds?.includes(ds.id),
  );
  const paperNotes = d.notes.filter((n) => n.paperId === p.id);

  return (
    <Modal title={p.shortTitle || t('Paper details')} close={close} drawer>
      <div className="detail">
        <div className="eyeline">
          <BookOpen size={14} />
          {p.publicationYear || t('Year unrecorded')} ·{' '}
          {p.venue || p.paperType || t('Venue unrecorded')}
        </div>
        <h2>{p.title}</h2>
        <p>{p.authors?.join(', ') || t('Authors unrecorded')}</p>

        <div className="detail-impact-strip">
          {typeof p.citationCount === 'number' && (
            <span
              className={
                'cite-pill ' + (p.citationCount >= 1000 ? 'seminal' : '')
              }
            >
              <Quote size={11} />
              {formatNumber(p.citationCount)} {t('Citations')}
            </span>
          )}
          {p.verificationStatus && (
            <span
              className={
                'status ' + (p.verificationStatus === 'VERIFIED' ? 'ok' : '')
              }
            >
              {t(human(p.verificationStatus))}
            </span>
          )}
          {p.arxivId && <span className="tag">arXiv:{p.arxivId}</span>}
        </div>

        <div className="tag-row">
          {p.directionIds.map((id) => (
            <span className="tag" key={id}>
              {term(d.directions.find((x) => x.id === id)?.name || '')}
            </span>
          ))}
          {p.methodIds?.map((id) => {
            const m = d.methods.find((x) => x.id === id);
            return (
              m && (
                <span className="tag tag-method" key={id}>
                  {term(m.name)}
                </span>
              )
            );
          })}
        </div>

        <div className="actions" style={{ marginTop: 14 }}>
          <CopyButton text={formatBibtex(p)} label="Copy BibTeX" />
          <CopyButton text={formatApa(p)} label="Copy citation" />
          {p.doi && <CopyButton text={p.doi} label="Copy DOI" />}
        </div>

        <div className="tabs">
          {(ctx
            ? ['Metadata', 'Relations', 'Notes', 'Full text']
            : ['Metadata', 'Relations']
          ).map((x) => {
            const count =
              x === 'Relations'
                ? edges.length
                : x === 'Notes'
                  ? paperNotes.length
                  : 0;
            return (
              <button
                key={x}
                aria-label={t(x)}
                aria-pressed={tab === x}
                onClick={() => setTab(x)}
              >
                {t(x)}
                {count > 0 && (
                  <span
                    aria-hidden="true"
                    style={{
                      marginLeft: 5,
                      fontSize: 10,
                      opacity: 0.72,
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
        >
          {tab === 'Metadata' ? (
            <>
              <div className="abstract-box">
                <strong>{t('Abstract')}</strong>
                <p>{p.abstract || t('No abstract recorded.')}</p>
              </div>

              {linkedDatasets.length > 0 && (
                <section style={{ margin: '14px 0' }}>
                  <h3>{t('Linked datasets')}</h3>
                  <div className="tag-row" style={{ marginTop: 8 }}>
                    {linkedDatasets.map((ds) => (
                      <span className="tag" key={ds.id}>
                        <Database size={12} /> {ds.name}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {p.keywords && p.keywords.length > 0 && (
                <section style={{ margin: '14px 0' }}>
                  <h3>{t('Keywords')}</h3>
                  <div className="tag-row" style={{ marginTop: 8 }}>
                    {p.keywords.map((kw) => (
                      <span className="tag" key={kw}>
                        {kw}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              <dl className="facts">
                {[
                  ['Source', p.metadataSource],
                  [
                    'Verification',
                    p.verificationStatus && t(human(p.verificationStatus)),
                  ],
                  ['Verified on', p.metadataVerifiedAt?.slice(0, 10)],
                  ['Official date', p.publicationDate?.slice(0, 10)],
                  ['Preprint date', p.preprintDate?.slice(0, 10)],
                  [
                    'Citations',
                    typeof p.citationCount === 'number'
                      ? formatNumber(p.citationCount)
                      : null,
                  ],
                  [
                    'Methods',
                    p.methodIds
                      ?.map((id) =>
                        term(d.methods.find((m) => m.id === id)?.name || ''),
                      )
                      .filter(Boolean)
                      .join(', ') || null,
                  ],
                  ['OpenAlex ID', p.openAlexId],
                ].map(([k, v]) => (
                  <div key={String(k)}>
                    <dt>{t(String(k))}</dt>
                    <dd>{v ?? t('Unrecorded')}</dd>
                  </div>
                ))}
              </dl>

              {ctx && <ClassificationReview paper={p} />}

              <div className="actions" style={{ marginTop: 14 }}>
                {links.map(([k, u, Icon]) => (
                  <a
                    key={k}
                    className="btn"
                    href={u}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Icon size={13} />
                    {t(k)}
                  </a>
                ))}
              </div>
            </>
          ) : tab === 'Relations' ? (
            <div className="simple-list">
              {edges.length ? (
                edges.map((r) => {
                  const isSource = r.sourcePaperId === p.id;
                  const target = d.papers.find(
                    (a) => a.id === (isSource ? r.targetPaperId : r.sourcePaperId),
                  );
                  return (
                    target && (
                      <div className="record-line" key={r.id}>
                        <small>
                          {isSource ? '→ ' : '← '}
                          {t(human(r.relationType))} ·{' '}
                          {t(human(r.verificationStatus))}
                        </small>
                        <button
                          className="text-link"
                          onClick={() => onPaper(target.id)}
                        >
                          {target.shortTitle
                            ? `${target.shortTitle} · ${target.title}`
                            : target.title}
                        </button>
                        {r.evidence && <p>{r.evidence}</p>}
                        {safeLink(r.evidenceSource) && (
                          <a
                            className="text-link"
                            href={safeLink(r.evidenceSource)!}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t('Evidence source')} ↗
                          </a>
                        )}
                      </div>
                    )
                  );
                })
              ) : (
                <Empty title={t('No associated relations')} />
              )}
            </div>
          ) : tab === 'Full text' && ctx ? (
            <FullText key={p.id} paperId={p.id} />
          ) : (
            <>
              {paperNotes.length ? (
                paperNotes.map((n) => (
                  <div className="record-line" key={n.id}>
                    <span className="status">{t(human(n.kind))}</span>
                    <button
                      className="text-link"
                      style={{ marginTop: 6 }}
                      onClick={() => ctx?.edit('notes', n.id)}
                    >
                      {n.title}
                    </button>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{n.body}</p>
                  </div>
                ))
              ) : (
                <Empty title={t('No notes yet')} />
              )}
              <button
                className="btn"
                style={{ marginTop: 12 }}
                onClick={() => ctx?.edit('notes', undefined, { paperId: p.id })}
              >
                <NotebookPen size={14} />
                {t('Add reading note')}
              </button>
            </>
          )}
        </motion.div>

        {edit && (
          <footer className="form-foot">
            <button className="btn primary" onClick={edit}>
              <Pencil size={14} />
              {t('Edit paper')}
            </button>
          </footer>
        )}
      </div>
    </Modal>
  );
}
