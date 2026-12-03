'use client';

import { useEffect, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import {
  Activity,
  Database,
  ExternalLink,
  Globe2,
  Images,
  Layers3,
  Tags,
} from 'lucide-react';
import { useOpenAtlas } from '@/components/layout/open-context';
import { DomainInlineSwitch } from '@/components/viz/DomainSelector';
import { DEFAULT_DOMAIN_SLUG, getDomainEntry } from '@/lib/domains';
import { Empty, Searchbox } from '@/components/shared/UI';
import { PaperRows } from '@/components/shared/PaperRows';
import { StaggerGrid, StaggerItem } from '@/components/shared/Motion';
import { Modal } from '@/components/ui/dialog';
import { safeLink } from '@/lib/ui';
import type { Benchmark, Dataset } from '@/lib/types';
import { useLocale } from '@/components/shared/Language';

export default function OpenExplorer({
  kind,
}: {
  kind: 'datasets' | 'benchmarks';
}) {
  const { t, term, number: formatNumber } = useLocale();
  const { data, domainSlug, setDomainSlug, setSection, openPaper } = useOpenAtlas();
  const domainEntry = getDomainEntry(domainSlug);
  const domainQuery =
    domainSlug === DEFAULT_DOMAIN_SLUG
      ? ''
      : `?domain=${encodeURIComponent(domainSlug)}`;
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState('');

  useEffect(() => {
    setQ('');
    setSelected('');
    setFilter('');
  }, [domainSlug, kind]);

  const isD = kind === 'datasets';
  const datasets = Array.isArray(data.datasets) ? data.datasets : [];
  const benchmarks = Array.isArray(data.benchmarks) ? data.benchmarks : [];
  const papers = Array.isArray(data.papers) ? data.papers : [];
  const records: (Dataset | Benchmark)[] = isD ? datasets : benchmarks;
  const category = (x: Dataset | Benchmark) =>
    isD ? (x as Dataset).category : (x as Benchmark).task;

  const filtered = records.filter(
    (x) =>
      (!filter || category(x) === filter) &&
      [
        x.name,
        x.description,
        category(x),
        (x as Dataset).modality,
        (x as Dataset).geographicCoverage,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
  );

  const row = records.find((x) => x.id === selected);
  const ds = row as Dataset | undefined;
  const bm = row as Benchmark | undefined;
  const datasetUsage = new Map(
    (Array.isArray(ds?.paperUsage) ? ds.paperUsage : []).map((x) => [
      x.paperId,
      x.usage,
    ]),
  );
  const rowPaperIds = Array.isArray(row?.paperIds) ? row.paperIds : [];
  const associated = papers
    .filter((p) => rowPaperIds.includes(p.id))
    .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0));
  const publications = associated.filter(
    (p) => datasetUsage.get(p.id)?.toLowerCase() === 'introducing publication',
  );

  const jumpPaper = (id: string) => {
    setSelected('');
    openPaper(id);
  };

  const handleSegmentClick = (
    e: ReactMouseEvent<HTMLAnchorElement>,
    next: 'datasets' | 'benchmarks',
  ) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setSection(next);
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>{isD ? t('Dataset Explorer') : t('Benchmark Explorer')}</h1>
          <p>
            {isD
              ? t(domainEntry.explorerDatasetDesc)
              : t(domainEntry.explorerBenchmarkDesc)}
          </p>
          <DomainInlineSwitch
            activeSlug={domainSlug}
            onSelectDomain={setDomainSlug}
            domainSummaries={data.meta?.domainSummaries}
          />
        </div>
      </header>

      <div className="tools explorer-tools">
        <div className="segments">
          <a
            href={'/datasets' + domainQuery}
            aria-current={isD ? 'page' : undefined}
            onClick={(e) => handleSegmentClick(e, 'datasets')}
          >
            {t('Datasets')} ({datasets.length})
          </a>
          <a
            href={'/benchmarks' + domainQuery}
            aria-current={!isD ? 'page' : undefined}
            onClick={(e) => handleSegmentClick(e, 'benchmarks')}
          >
            {t('Benchmarks')} ({benchmarks.length})
          </a>
        </div>
        <Searchbox value={q} onChange={setQ} placeholder={t(`Find ${kind}`)} />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label={t('Filter by task')}
        >
          <option value="">{t('All tasks')}</option>
          {[
            ...new Set(
              records
                .map(category)
                .filter((value): value is string => Boolean(value)),
            ),
          ].map((x) => (
            <option key={x} value={x}>
              {term(x)}
            </option>
          ))}
        </select>
      </div>

      <StaggerGrid className="catalog">
        {filtered.map((x, i) => {
          const itemDs = x as Dataset;
          const itemBm = x as Benchmark;
          const dsClasses = Array.isArray(itemDs.classes) ? itemDs.classes : [];
          const bmMetrics = Array.isArray(itemBm.metrics) ? itemBm.metrics : [];
          const bmDatasetIds = Array.isArray(itemBm.datasetIds)
            ? itemBm.datasetIds
            : [];
          return (
            <StaggerItem key={x.id}>
              <button
                type="button"
                className="catalog-card"
                style={{ width: '100%', height: '100%' }}
                onClick={() => setSelected(x.id)}
              >
                <div
                  className="catalog-art"
                  style={
                    {
                      '--hue': String([172, 204, 258, 36, 192][i % 5]),
                    } as React.CSSProperties
                  }
                >
                  <span>
                    {isD ? <Database size={24} /> : <Layers3 size={24} />}
                  </span>
                  {isD && itemDs.resolution && (
                    <div className="catalog-badge-top">
                      {domainSlug === 'remote-sensing-image-segmentation' &&
                      /\d.*m\b/i.test(itemDs.resolution)
                        ? `GSD ${itemDs.resolution}`
                        : itemDs.resolution.length > 18
                          ? itemDs.resolution.slice(0, 17).trimEnd() + '…'
                          : itemDs.resolution}
                    </div>
                  )}
                  {!isD && bmMetrics[0] && (
                    <div className="catalog-badge-top">{bmMetrics[0]}</div>
                  )}
                  <div className="raster" />
                </div>
                <div className="catalog-copy">
                  <small>
                    {category(x) ? term(category(x)!) : t('Unclassified')}
                  </small>
                  <h2>{x.name}</h2>
                  <p>{x.description ? term(x.description) : t('Description unrecorded.')}</p>
                  {isD ? (
                    <div className="spec-pills">
                      {itemDs.numberOfImages != null && (
                        <span className="spec-pill">
                          {domainSlug === 'time-series-forecasting' ? (
                            <Activity
                              size={10}
                              style={{ display: 'inline', marginRight: 4 }}
                            />
                          ) : (
                            <Images
                              size={10}
                              style={{ display: 'inline', marginRight: 4 }}
                            />
                          )}
                          {formatNumber(itemDs.numberOfImages)} {t(domainEntry.datasetUnit)}
                        </span>
                      )}
                      {dsClasses.length > 0 && (
                        <span className="spec-pill">
                          <Tags
                            size={10}
                            style={{ display: 'inline', marginRight: 4 }}
                          />
                          {dsClasses.length} {t('classes')}
                        </span>
                      )}
                      {itemDs.geographicCoverage && (
                        <span className="spec-pill">
                          <Globe2
                            size={10}
                            style={{ display: 'inline', marginRight: 4 }}
                          />
                          {itemDs.geographicCoverage.length > 26
                            ? itemDs.geographicCoverage.slice(0, 25) + '…'
                            : itemDs.geographicCoverage}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="spec-pills">
                      {bmMetrics.map((m) => (
                        <span className="spec-pill" key={m}>
                          {m}
                        </span>
                      ))}
                      {bmDatasetIds.map((did) => {
                        const found = datasets.find((v) => v.id === did);
                        return (
                          found && (
                            <span
                              className="spec-pill"
                              key={did}
                              style={{
                                borderColor: 'rgba(56,189,248,0.3)',
                                color: '#7dd3fc',
                              }}
                            >
                              {found.name}
                            </span>
                          )
                        );
                      })}
                    </div>
                  )}
                  <footer>
                    <span>
                      {isD
                        ? itemDs.modality
                          ? term(itemDs.modality)
                          : t('Modality unrecorded')
                        : bmMetrics.join(' · ') || t('Metrics unrecorded')}
                    </span>
                    <span>
                      {t('{count} papers', {
                        count: formatNumber(x.paperIds?.length || 0),
                      })}
                    </span>
                  </footer>
                </div>
              </button>
            </StaggerItem>
          );
        })}
      </StaggerGrid>

      {!filtered.length && <Empty title={t(`No matching ${kind}`)} />}

      {row && (
        <Modal title={row.name} close={() => setSelected('')} wide>
          <p>{row.description ? term(row.description) : ''}</p>
          <dl className="facts">
            {(isD
              ? [
                  ['Category', ds?.category],
                  [domainEntry.datasetModalityLabel, ds?.modality],
                  [domainEntry.datasetResolutionLabel, ds?.resolution],
                  [
                    domainEntry.datasetCountLabel,
                    ds?.numberOfImages != null
                      ? formatNumber(ds.numberOfImages)
                      : null,
                  ],
                  ['Annotation type', ds?.annotationType],
                  ['Geographic coverage', ds?.geographicCoverage],
                ]
              : [
                  ['Task', bm?.task],
                  [
                    'Datasets',
                    (Array.isArray(bm?.datasetIds) ? bm.datasetIds : [])
                      .map((id) => datasets.find((x) => x.id === id)?.name)
                      .filter(Boolean)
                      .join(', '),
                  ],
                  ['Evaluation protocol', bm?.evaluationProtocol],
                  [
                    'Metrics',
                    (Array.isArray(bm?.metrics) ? bm.metrics : []).join(', '),
                  ],
                ]
            ).map(([k, v]) => (
              <div key={String(k)}>
                <dt>{t(String(k))}</dt>
                <dd>
                  {typeof v === 'string'
                    ? term(v) || t('Unrecorded')
                    : v || t('Unrecorded')}
                </dd>
              </div>
            ))}
          </dl>

          {isD && ds && Array.isArray(ds.classes) && ds.classes.length > 0 && (
            <section style={{ margin: '12px 0' }}>
              <h3>
                {t(domainEntry.datasetClassesLabel)} ({ds.classes.length})
              </h3>
              <div className="tag-row" style={{ marginTop: 8 }}>
                {ds.classes.map((cls) => (
                  <span className="tag" key={cls}>
                    {cls}
                  </span>
                ))}
              </div>
            </section>
          )}

          {safeLink(isD ? ds?.officialSource || ds?.url : bm?.officialUrl) && (
            <div className="actions" style={{ marginTop: 14 }}>
              <a
                className="btn primary"
                href={(isD ? ds?.officialSource || ds?.url : bm?.officialUrl)!}
                target="_blank"
                rel="noreferrer"
              >
                {t('Official source')}
                <ExternalLink size={14} />
              </a>
            </div>
          )}

          {isD && publications.length > 0 && (
            <>
              <h3>{t('Dataset publication')}</h3>
              <PaperRows papers={publications} onPaper={jumpPaper} />
            </>
          )}

          <h3>
            {t('Associated papers')} ({formatNumber(associated.length)})
          </h3>
          <PaperRows papers={associated.slice(0, 20)} onPaper={jumpPaper} />
        </Modal>
      )}
    </div>
  );
}
