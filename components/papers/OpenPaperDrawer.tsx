'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Code2,
  Database,
  ExternalLink,
  FileText,
  Quote,
} from 'lucide-react';
import type { EnrichedPaper, OpenAtlasData } from '@/lib/open-atlas';
import { getDomainEntry } from '@/lib/domains';
import { useOpenAtlas } from '@/components/layout/open-context';
import { Modal } from '@/components/ui/dialog';
import { CopyButton, Empty, formatApa, formatBibtex } from '@/components/shared/UI';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';
import { human, safeLink } from '@/lib/ui';
import { useLocale } from '@/components/shared/Language';

export default function OpenPaperDrawer({
  data,
  paper,
  close,
  onPaper,
}: {
  data: OpenAtlasData;
  paper: EnrichedPaper;
  close: () => void;
  onPaper: (id: string) => void;
}) {
  const { locale, t, term, number: formatNumber } = useLocale();
  const isZh = locale === 'zh-CN';
  const { setDomainSlug } = useOpenAtlas();
  const [tab, setTab] = useState<'overview' | 'lineage'>('overview');

  const papers = Array.isArray(data.papers) ? data.papers : [];
  const relations = Array.isArray(data.relations) ? data.relations : [];
  const datasets = Array.isArray(data.datasets) ? data.datasets : [];
  const directions = Array.isArray(data.directions) ? data.directions : [];
  const methods = Array.isArray(data.methods) ? data.methods : [];
  const authors = Array.isArray(paper.authors) ? paper.authors : [];
  const datasetIds = Array.isArray(paper.datasetIds) ? paper.datasetIds : [];
  const directionIds = Array.isArray(paper.directionIds) ? paper.directionIds : [];
  const methodIds = Array.isArray(paper.methodIds) ? paper.methodIds : [];
  const institutions = Array.isArray(paper.institutions) ? paper.institutions : [];
  const keywords = Array.isArray(paper.keywords) ? paper.keywords : [];

  const paperMap = new Map(papers.map((p) => [p.id, p]));
  const outgoing = relations
    .filter((r) => r.sourcePaperId === paper.id)
    .map((r) => ({ rel: r, target: paperMap.get(r.targetPaperId) }))
    .filter((x): x is { rel: typeof x.rel; target: EnrichedPaper } => Boolean(x.target))
    .sort(
      (a, b) =>
        (a.rel.relationType !== 'CITES' ? -1 : 1) -
          (b.rel.relationType !== 'CITES' ? -1 : 1) ||
        (b.target.citationCount || 0) - (a.target.citationCount || 0),
    );

  const incoming = relations
    .filter((r) => r.targetPaperId === paper.id)
    .map((r) => ({ rel: r, source: paperMap.get(r.sourcePaperId) }))
    .filter((x): x is { rel: typeof x.rel; source: EnrichedPaper } => Boolean(x.source))
    .sort(
      (a, b) =>
        (a.rel.relationType !== 'CITES' ? -1 : 1) -
          (b.rel.relationType !== 'CITES' ? -1 : 1) ||
        (b.source.citationCount || 0) - (a.source.citationCount || 0),
    );

  const linkedDatasets = datasets.filter((ds) => datasetIds.includes(ds.id));

  const links = [
    ['DOI / Source', paper.doi ? 'https://doi.org/' + paper.doi : paper.url, ExternalLink],
    ['PDF', paper.pdfUrl, FileText],
    ['Code', paper.codeUrl, Code2],
  ].filter((x) => safeLink(x[1] as string | null)) as [
    string,
    string,
    typeof ExternalLink,
  ][];

  const totalLineage = outgoing.length + incoming.length;

  return (
    <Modal title={paper.shortTitle || t('Paper details')} close={close} drawer>
      <div className="detail">
        <div className="eyeline">
          <BookOpen size={14} />
          {paper.publicationYear || t('Year unrecorded')} ·{' '}
          {paper.venue || t('Venue unrecorded')}
        </div>
        <h2>{paper.title}</h2>
        <p>{authors.join(', ') || t('Authors unrecorded')}</p>

        <div className="detail-impact-strip">
          {paper.venueTier && (
            <span
              className={
                'tier-badge ' +
                (paper.isCcfA && paper.isCasQ1
                  ? 'tier-dual'
                  : paper.isCcfA
                    ? 'tier-ccfa'
                    : paper.isCasQ1
                      ? 'tier-cas'
                      : '')
              }
            >
              {t(paper.venueTier)}
            </span>
          )}
          {typeof paper.citationCount === 'number' && (
            <span
              className={
                'cite-pill ' + (paper.citationCount >= 500 ? 'seminal' : '')
              }
            >
              <Quote size={11} />
              {formatNumber(paper.citationCount)} {t('Citations')}
              {typeof paper.citationVelocity === 'number' && paper.citationVelocity > 0
                ? ` · ${paper.citationVelocity}/yr`
                : ''}
            </span>
          )}
          {paper.paperRole && (
            <span className="tag">
              {paper.paperRole === 'foundation'
                ? isZh
                  ? '⬡ 奠基底座'
                  : '⬡ Foundation'
                : paper.paperRole === 'dataset'
                  ? isZh
                    ? '◆ 数据集 / 基准'
                    : '◆ Dataset / Bench'
                  : paper.paperRole === 'survey'
                    ? isZh
                      ? '▣ 权威综述'
                      : '▣ Survey'
                    : isZh
                      ? '● 方法创新'
                      : '● Method'}
            </span>
          )}
          {paper.isRisingStar && (
            <span className="tier-badge tier-dual">
              ★ {isZh ? '高增速新星' : 'Rising Star'}
            </span>
          )}
          {paper.methodFamily && (
            <span className="tag tag-method">{paper.methodFamily}</span>
          )}
          {paper.arxivId && <span className="tag">arXiv:{paper.arxivId}</span>}
        </div>

        {paper.crossDomains && paper.crossDomains.length > 0 && (
          <div className="tag-row" style={{ marginTop: 8 }}>
            <span style={{ fontSize: 11, color: '#7dd3fc', alignSelf: 'center' }}>
              {t('Cross-domain hub')}:
            </span>
            {paper.crossDomains.map((slug) => {
              const dom = getDomainEntry(slug);
              return (
                <button
                  key={slug}
                  type="button"
                  className="tag"
                  style={{ cursor: 'pointer', borderColor: 'rgba(56,189,248,0.45)', color: '#bae6fd' }}
                  onClick={() => {
                    close();
                    setDomainSlug(slug);
                  }}
                >
                  ↗ {isZh ? dom.nameZh : dom.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="tag-row">
          {directionIds.map((id) => {
            const d = directions.find((x) => x.id === id);
            return (
              d && (
                <span className="tag" key={id}>
                  {term(d.name)}
                </span>
              )
            );
          })}
          {methodIds.map((id) => {
            const m = methods.find((x) => x.id === id);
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
          <CopyButton text={formatBibtex(paper)} label="Copy BibTeX" />
          <CopyButton text={formatApa(paper)} label="Copy citation" />
          {paper.doi && <CopyButton text={paper.doi} label="Copy DOI" />}
          {links.map(([label, href, Icon]) => (
            <a
              key={label}
              className="btn"
              href={href}
              target="_blank"
              rel="noreferrer"
            >
              <Icon size={13} />
              {t(label)}
            </a>
          ))}
        </div>

        <div className="tabs">
          <button
            aria-pressed={tab === 'overview'}
            onClick={() => setTab('overview')}
          >
            {t('Abstract & metadata')}
          </button>
          <button
            aria-pressed={tab === 'lineage'}
            onClick={() => setTab('lineage')}
          >
            {t('Lineage & citations')} ({formatNumber(totalLineage)})
          </button>
        </div>

        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
        >
          {tab === 'overview' ? (
            <>
              <div className="abstract-box">
                <strong>{t('Abstract')}</strong>
                <p>{paper.abstract || t('No abstract recorded.')}</p>
              </div>

              {institutions.length > 0 && (
                <section style={{ margin: '14px 0' }}>
                  <h3>{t('Affiliated institutions')}</h3>
                  <div className="tag-row" style={{ marginTop: 8 }}>
                    {institutions.map((inst) => (
                      <span className="tag" key={inst.name}>
                        {term(inst.name)}
                        {inst.country ? ` · ${inst.country}` : ''}
                      </span>
                    ))}
                  </div>
                </section>
              )}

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

              {keywords.length > 0 && (
                <section style={{ margin: '14px 0' }}>
                  <h3>{t('Keywords')}</h3>
                  <div className="tag-row" style={{ marginTop: 8 }}>
                    {keywords.map((kw) => (
                      <span className="tag" key={kw}>
                        {kw}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              <dl className="facts">
                {[
                  ['Venue', paper.venue],
                  ['Official date', paper.publicationDate?.slice(0, 10) || String(paper.publicationYear || '')],
                  ['Preprint date', paper.preprintDate?.slice(0, 10)],
                  ['DOI', paper.doi],
                  ['OpenAlex ID', paper.openAlexId],
                  ['Source', paper.metadataSource],
                ].map(([k, v]) => (
                  <div key={String(k)}>
                    <dt>{t(String(k))}</dt>
                    <dd>{v || t('Unrecorded')}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              <section>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                  <ArrowLeft size={14} color="#38bdf8" />
                  {t('Upstream foundations & references')} ({formatNumber(outgoing.length)})
                </h3>
                {outgoing.length ? (
                  <div className="simple-list">
                    {outgoing.slice(0, 24).map(({ rel, target }) => (
                      <div className="record-line" key={rel.id}>
                        <small>
                          {t(human(rel.relationType))}
                          {(isZh ? rel.deltaTagZh || rel.deltaTag : rel.deltaTag)
                            ? ` · ${isZh ? rel.deltaTagZh || rel.deltaTag : rel.deltaTag}`
                            : ''}
                          {' · '}
                          {target.publicationYear} · {target.venueAcronym}
                          {target.citationCount ? ` · ${formatNumber(target.citationCount)} cit.` : ''}
                        </small>
                        <button
                          className="text-link"
                          onClick={() => onPaper(target.id)}
                        >
                          {target.shortTitle ? `${target.shortTitle} · ` : ''}
                          {target.title}
                        </button>
                        {rel.evidence && <p>{rel.evidence}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <Empty title={t('No upstream links recorded in corpus')} />
                )}
              </section>

              <section>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                  <ArrowRight size={14} color="#2dd4bf" />
                  {t('Downstream extensions & citations')} ({formatNumber(incoming.length)})
                </h3>
                {incoming.length ? (
                  <div className="simple-list">
                    {incoming.slice(0, 24).map(({ rel, source }) => (
                      <div className="record-line" key={rel.id}>
                        <small>
                          {t(human(rel.relationType))}
                          {(isZh ? rel.deltaTagZh || rel.deltaTag : rel.deltaTag)
                            ? ` · ${isZh ? rel.deltaTagZh || rel.deltaTag : rel.deltaTag}`
                            : ''}
                          {' · '}
                          {source.publicationYear} · {source.venueAcronym}
                          {source.citationCount ? ` · ${formatNumber(source.citationCount)} cit.` : ''}
                        </small>
                        <button
                          className="text-link"
                          onClick={() => onPaper(source.id)}
                        >
                          {source.shortTitle ? `${source.shortTitle} · ` : ''}
                          {source.title}
                        </button>
                        {rel.evidence && <p>{rel.evidence}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <Empty title={t('No downstream citations recorded in corpus')} />
                )}
              </section>
            </div>
          )}
        </motion.div>
      </div>
    </Modal>
  );
}
