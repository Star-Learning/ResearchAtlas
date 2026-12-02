'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Database,
  Layers3,
  ExternalLink,
  Pencil,
  Globe2,
  Images,
  Tags,
} from 'lucide-react';
import { useWorkspace } from '@/components/layout/context';
import { Searchbox, Empty } from '@/components/shared/UI';
import { StaggerGrid, StaggerItem } from '@/components/shared/Motion';
import { Modal } from '@/components/ui/dialog';
import { safeLink, human } from '@/lib/ui';
import { Dataset, Benchmark } from '@/lib/types';
import { PaperRows } from '@/components/dashboard/Dashboard';
import { useLocale } from '@/components/shared/Language';

export default function Explorer({ kind }: { kind: 'datasets' | 'benchmarks' }) {
  const { t, term, number: formatNumber } = useLocale();
  const { data: d, edit, paper } = useWorkspace();
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState('');
  const isD = kind === 'datasets';
  const records = d[kind];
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
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
  );

  const row = records.find((x) => x.id === selected);
  const ds = row as Dataset | undefined;
  const bm = row as Benchmark | undefined;
  const datasetUsage = new Map(ds?.paperUsage?.map((x) => [x.paperId, x.usage]));
  const associated = d.papers.filter((p) => row?.paperIds?.includes(p.id));
  const publications = associated.filter(
    (p) => datasetUsage.get(p.id)?.toLowerCase() === 'introducing publication',
  );
  const openPaper = (id: string) => {
    setSelected('');
    paper(id);
  };

  return (
    <>
      <div className="tools explorer-tools">
        <div className="segments">
          <Link href="/datasets" aria-current={isD ? 'page' : undefined}>
            {t('Datasets')}
          </Link>
          <Link href="/benchmarks" aria-current={!isD ? 'page' : undefined}>
            {t('Benchmarks')}
          </Link>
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
          return (
            <StaggerItem key={x.id}>
              <button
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
                      {/\d.*m\b/i.test(itemDs.resolution)
                        ? `GSD ${itemDs.resolution}`
                        : itemDs.resolution.length > 18
                          ? itemDs.resolution.slice(0, 17).trimEnd() + '…'
                          : itemDs.resolution}
                    </div>
                  )}
                  {!isD && itemBm.metrics[0] && (
                    <div className="catalog-badge-top">{itemBm.metrics[0]}</div>
                  )}
                  <div className="raster" />
                </div>
                <div className="catalog-copy">
                  <small>
                    {category(x) ? term(category(x)!) : t('Unclassified')}
                  </small>
                  <h2>{x.name}</h2>
                  <p>{x.description || t('Description unrecorded.')}</p>
                  {isD ? (
                    <div className="spec-pills">
                      {itemDs.numberOfImages != null && (
                        <span className="spec-pill">
                          <Images
                            size={10}
                            style={{ display: 'inline', marginRight: 4 }}
                          />
                          {formatNumber(itemDs.numberOfImages)} {t('images')}
                        </span>
                      )}
                      {itemDs.classes.length > 0 && (
                        <span className="spec-pill">
                          <Tags
                            size={10}
                            style={{ display: 'inline', marginRight: 4 }}
                          />
                          {itemDs.classes.length} {t('classes')}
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
                      {itemBm.metrics.map((m) => (
                        <span className="spec-pill" key={m}>
                          {m}
                        </span>
                      ))}
                      {itemBm.datasetIds.map((did) => {
                        const found = d.datasets.find((v) => v.id === did);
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
                        : itemBm.metrics.join(' · ') || t('Metrics unrecorded')}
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
          <p>{row.description}</p>
          <dl className="facts">
            {(isD
              ? [
                  ['Category', ds?.category],
                  ['Image modality', ds?.modality],
                  ['Spatial resolution', ds?.resolution],
                  [
                    'Number of images',
                    ds?.numberOfImages != null
                      ? formatNumber(ds.numberOfImages)
                      : null,
                  ],
                  ['Annotation type', ds?.annotationType],
                  ['Geographic coverage', ds?.geographicCoverage],
                  ['Source verification', t(human(ds?.verificationStatus))],
                ]
              : [
                  ['Task', bm?.task],
                  [
                    'Datasets',
                    bm?.datasetIds
                      .map((id) => d.datasets.find((x) => x.id === id)?.name)
                      .filter(Boolean)
                      .join(', '),
                  ],
                  ['Evaluation protocol', bm?.evaluationProtocol],
                  ['Metrics', bm?.metrics.join(', ')],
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

          {isD && ds && ds.classes.length > 0 && (
            <section style={{ margin: '12px 0' }}>
              <h3>
                {t('Classes')} ({ds.classes.length})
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

          <div className="actions" style={{ marginTop: 14 }}>
            {safeLink(isD ? ds?.officialSource || ds?.url : bm?.officialUrl) && (
              <a
                className="btn"
                href={(isD ? ds?.officialSource || ds?.url : bm?.officialUrl)!}
                target="_blank"
                rel="noreferrer"
              >
                {t('Official source')}
                <ExternalLink size={14} />
              </a>
            )}
            <button
              className="btn"
              onClick={() => {
                setSelected('');
                edit(kind, row.id);
              }}
            >
              <Pencil size={14} />
              {t(isD ? 'Edit dataset' : 'Edit benchmark')}
            </button>
          </div>

          {isD && (
            <>
              <h3>{t('Dataset publication')}</h3>
              {publications.length ? (
                <PaperRows papers={publications} onPaper={openPaper} />
              ) : (
                <p>{t('Unrecorded')}</p>
              )}
            </>
          )}

          <h3>{t('Associated papers')}</h3>
          {isD && associated.length ? (
            <div className="simple-list">
              {associated.map((p) => (
                <div key={p.id} className="record-line">
                  <button
                    className="text-link"
                    onClick={() => openPaper(p.id)}
                  >
                    {p.title}
                  </button>
                  {datasetUsage.get(p.id) && (
                    <p>{term(datasetUsage.get(p.id) ?? '')}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <PaperRows papers={associated} onPaper={openPaper} />
          )}
        </Modal>
      )}
    </>
  );
}
