'use client';

import { useState, useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '@/components/layout/context';
import { Panel, Empty } from '@/components/shared/UI';
import { Trend, Bars, PaperRows } from '@/components/dashboard/Dashboard';
import { groups, counts, annual } from '@/lib/ui';
import { Modal } from '@/components/ui/dialog';
import { Paper } from '@/lib/types';
import { useLocale } from '@/components/shared/Language';

const dimensions = [
  [
    'Domain transfer',
    'In-domain',
    'in[- ]domain|within[- ]domain|urban scene|land[- ]cover mapping',
    'Cross-domain',
    'cross[- ]domain|domain adaptation|domain generalization|unseen cit|cross[- ]city|cross[- ]dataset',
  ],
  [
    'Supervision',
    'Supervised',
    'supervised|pixel[- ]level|annotated|ground truth',
    'Unsupervised',
    'unsupervised|self[- ]supervised|masked autoencoder|masked image modeling|training[- ]free|zero[- ]shot',
  ],
  [
    'Input sources',
    'Single-modal',
    'optical rgb|aerial rgb|satellite rgb|single[- ]modal|unimodal',
    'Multimodal',
    'multimodal|multi[- ]modal|multi[- ]source|multi[- ]sensor|optical and sar|lidar|hyperspectral',
  ],
  [
    'Vocabulary',
    'Closed-set',
    'closed[- ]set|land[- ]cover|building extraction|semantic labeling',
    'Open-vocabulary',
    'open[- ]vocabulary|open[- ]set|referring|vision[- ]language|text[- ]guided|zero[- ]shot',
  ],
  [
    'Sensor',
    'Optical',
    'optical|multispectral|hyperspectral|rgb|aerial|satellite',
    'SAR',
    '\\bsar\\b|synthetic aperture radar',
  ],
  [
    'Labels',
    'Dense annotation',
    'dense|pixel[- ]level|pixel[- ]wise|semantic mask|manually delineated',
    'Sparse annotation',
    'sparse annotation|sparse label|point annotation|promptable|training[- ]free|weakly',
  ],
  [
    'Environment',
    'Earth',
    'land cover|urban|agricultur|aerial|satellite|earth observation',
    'Planetary',
    'planetary|martian|mars',
  ],
  [
    'Geography',
    'Single region',
    'single[- ]region|poland|texas|christchurch',
    'Cross-region',
    'cross[- ]region|cross[- ]city|cross[- ]geographic|global|continents|generalize to any city',
  ],
] as const;

const matrixCols = [
  { key: 'cnn', label: 'CNN / Enc-Dec', re: /cnn|convolutional|encoder|atrous|pyramid|siamese/i },
  { key: 'vit', label: 'Transformer', re: /transformer|attention|swin|vit/i },
  { key: 'fm', label: 'Foundation / MIM', re: /foundation|masked image|sam|promptable|pre[- ]train/i },
  { key: 'vlm', label: 'Open-Vocab / VLM', re: /open[- ]vocabulary|vision[- ]language|referring|zero[- ]shot/i },
  { key: 'mm', label: 'SAR / HSI / Multi', re: /\bsar\b|lidar|hyperspectral|multispectral|multimodal/i },
  { key: 'dg', label: 'Cross-Domain', re: /domain adaptation|domain generalization|cross[- ]region|cross[- ]sensor|cross[- ]dataset/i },
] as const;

function paradigmOf(text: string): 'cnn' | 'transformer' | 'foundation' | 'vlm' {
  if (/open[- ]vocabulary|vision[- ]language|referring/i.test(text)) return 'vlm';
  if (/foundation|masked image|promptable|segment anything|satmae|spectralgpt|ringmo|scale-mae|crossearth/i.test(text))
    return 'foundation';
  if (/transformer|masked attention|setr|segformer|unetformer|bit/i.test(text))
    return 'transformer';
  return 'cnn';
}

export default function Insights() {
  const { t, term, number: formatNumber } = useLocale();
  const { data: d, paper, edit } = useWorkspace();
  const [detail, setDetail] = useState(-1);
  const [allMethods, setAllMethods] = useState(false);
  const [cellModal, setCellModal] = useState<{
    title: string;
    papers: Paper[];
  } | null>(null);

  const graph = useMemo(() => groups(d), [d]);
  const years = annual(d.papers),
    latest = years.at(-1)?.year || 0;

  const methods = counts(d.papers, (p) =>
    p.methodIds.map((id) => d.methods.find((x) => x.id === id)?.category || ''),
  );
  const datasets = counts(d.papers, (p) =>
    p.datasetIds.map((id) => d.datasets.find((x) => x.id === id)?.name || ''),
  );
  const venues = counts(d.papers, (p) => [p.venue || '']);

  const evidence = useMemo(
    () =>
      d.papers.map((p) => ({
        p,
        text: [
          p.title,
          p.shortTitle,
          p.abstract,
          ...p.keywords,
          ...p.directionIds.map(
            (id) => d.directions.find((x) => x.id === id)?.name,
          ),
          ...p.methodIds.map((id) => d.methods.find((x) => x.id === id)?.name),
          ...p.datasetIds.map(
            (id) => d.datasets.find((x) => x.id === id)?.modality,
          ),
        ]
          .filter(Boolean)
          .join(' '),
      })),
    [d],
  );

  // Method Paradigm Evolution over Time (stacked area chart)
  const paradigmSeries = useMemo(() => {
    if (!years.length) return [];
    const byYear = new Map<
      number,
      { year: number; cnn: number; transformer: number; foundation: number; vlm: number }
    >();
    for (const y of years) {
      byYear.set(y.year, { year: y.year, cnn: 0, transformer: 0, foundation: 0, vlm: 0 });
    }
    for (const item of evidence) {
      const yr = item.p.publicationYear;
      if (!yr || !byYear.has(yr)) continue;
      const bucket = paradigmOf(item.text);
      byYear.get(yr)![bucket]++;
    }
    return [...byYear.values()];
  }, [years, evidence]);

  // Direction × Dimension Coverage Heatmap Matrix
  const heatmap = useMemo(() => {
    const textMap = new Map(evidence.map((e) => [e.p.id, e.text]));
    let maxVal = 1;
    const rows = graph.map((g) => {
      const cells = matrixCols.map((col) => {
        const matched = g.papers.filter((p) =>
          col.re.test(textMap.get(p.id) || ''),
        );
        if (matched.length > maxVal) maxVal = matched.length;
        return { col, matched };
      });
      return { direction: g, cells };
    });
    return { rows, maxVal };
  }, [graph, evidence]);

  const pairs = dimensions.map(([name, a, ra, b, rb]) => ({
    name,
    a,
    b,
    ra,
    rb,
    left: evidence.filter((x) => new RegExp(ra, 'i').test(x.text)),
    right: evidence.filter((x) => new RegExp(rb, 'i').test(x.text)),
  }));

  const selected = pairs[detail];
  const topic = graph.map((g) => ({
    ...g,
    recent: g.papers.filter((p) => (p.publicationYear || 0) >= latest - 2)
      .length,
    prior: g.papers.filter(
      (p) =>
        (p.publicationYear || 0) >= latest - 5 &&
        (p.publicationYear || 0) < latest - 2,
    ).length,
  }));

  return (
    <div className="insights-stack">
      <div className="dashboard-grid">
        <Panel
          title={t('Method paradigm evolution')}
          sub={t('Annual shift from CNNs to Transformers, Foundation Models and VLMs')}
        >
          {!paradigmSeries.length ? (
            <Empty title={t('No dated papers')} />
          ) : (
            <div className="trend">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={paradigmSeries}
                  margin={{ left: -24, right: 12, top: 14, bottom: 0 }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(148,163,184,0.12)"
                    strokeDasharray="3 5"
                  />
                  <XAxis
                    dataKey="year"
                    axisLine={false}
                    tickLine={false}
                    tickMargin={10}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(13, 21, 36, 0.94)',
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                      borderRadius: 8,
                      color: '#f1f5f9',
                    }}
                  />
                  <Area
                    stackId="1"
                    type="monotone"
                    dataKey="cnn"
                    name={t('CNN / Enc-Dec')}
                    stroke="#60a5fa"
                    fill="#60a5fa"
                    fillOpacity={0.28}
                    animationDuration={420}
                  />
                  <Area
                    stackId="1"
                    type="monotone"
                    dataKey="transformer"
                    name={t('Transformer')}
                    stroke="#a78bfa"
                    fill="#a78bfa"
                    fillOpacity={0.34}
                    animationDuration={420}
                  />
                  <Area
                    stackId="1"
                    type="monotone"
                    dataKey="foundation"
                    name={t('Foundation Model')}
                    stroke="#2dd4bf"
                    fill="#2dd4bf"
                    fillOpacity={0.38}
                    animationDuration={420}
                  />
                  <Area
                    stackId="1"
                    type="monotone"
                    dataKey="vlm"
                    name={t('Open-Vocab / VLM')}
                    stroke="#f472b6"
                    fill="#f472b6"
                    fillOpacity={0.44}
                    animationDuration={420}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="tag-row" style={{ padding: '0 20px 16px', gap: 10 }}>
            {[
              ['#60a5fa', 'CNN / Enc-Dec'],
              ['#a78bfa', 'Transformer'],
              ['#2dd4bf', 'Foundation Model'],
              ['#f472b6', 'Open-Vocab / VLM'],
            ].map(([color, label]) => (
              <span
                key={label}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  color: '#94a3b8',
                }}
              >
                <i
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: color,
                    display: 'inline-block',
                  }}
                />
                {t(label)}
              </span>
            ))}
          </div>
        </Panel>

        <Panel
          title={t('Method families')}
          sub={t('Unique papers linked to each category')}
          action={
            methods.length > 7 && (
              <button
                className="text-link"
                onClick={() => setAllMethods((v) => !v)}
              >
                {allMethods ? t('Show less') : t('Show all')} ({methods.length})
              </button>
            )
          }
        >
          <Bars rows={allMethods ? methods : methods.slice(0, 7)} />
        </Panel>
      </div>

      <Panel
        title={t('Direction × technical capability matrix')}
        sub={t('Sparse or zero cells highlight candidate under-explored intersections. Click any populated cell to inspect papers.')}
      >
        <div className="heatmap-wrap">
          <table className="heatmap-table">
            <thead>
              <tr>
                <th>{t('Direction')}</th>
                {matrixCols.map((c) => (
                  <th key={c.key}>{t(c.label)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmap.rows.map(({ direction, cells }) => (
                <tr key={direction.id}>
                  <td>{term(direction.name)}</td>
                  {cells.map(({ col, matched }) => {
                    const intensity = matched.length / heatmap.maxVal;
                    const bg =
                      matched.length === 0
                        ? 'rgba(15, 23, 42, 0.5)'
                        : `rgba(56, 189, 248, ${0.14 + intensity * 0.55})`;
                    const color =
                      matched.length === 0
                        ? '#475569'
                        : intensity > 0.55
                          ? '#ffffff'
                          : '#bae6fd';
                    return (
                      <td key={col.key}>
                        <button
                          type="button"
                          className="heatmap-cell"
                          disabled={matched.length === 0}
                          style={{ background: bg, color }}
                          onClick={() =>
                            setCellModal({
                              title: `${term(direction.name)} × ${t(col.label)}`,
                              papers: matched,
                            })
                          }
                        >
                          {matched.length}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="dashboard-grid">
        <Trend papers={d.papers} />
        <Panel
          title={t('Topic evolution')}
          sub={
            latest
              ? t('Papers in {earlier} and {recent}', {
                  earlier: `${latest - 5}–${latest - 3}`,
                  recent: `${latest - 2}–${latest}`,
                })
              : t('No dated papers')
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{t('Direction')}</th>
                  <th>{t('Earlier')}</th>
                  <th>{t('Recent')}</th>
                </tr>
              </thead>
              <tbody>
                {topic.map((item) => (
                  <tr key={item.id}>
                    <td>{term(item.name)}</td>
                    <td className="mono">{item.prior}</td>
                    <td className="mono" style={{ color: item.recent > item.prior ? '#2dd4bf' : undefined }}>
                      {item.recent}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title={t('Emerging topics')}
          sub={t('Directions with a larger count in the recent three-year window')}
        >
          <Bars
            rows={topic
              .filter((x) => x.recent > x.prior)
              .map((x) => ({ ...x, count: x.recent - x.prior }))}
          />
        </Panel>

        <Panel title={t('Dataset usage')}>
          <Bars rows={datasets} />
        </Panel>

        <Panel title={t('Publication venues')} className="full">
          <Bars rows={venues.slice(0, 8)} />
        </Panel>
      </div>

      <Panel
        title={t('Research gap candidates')}
        sub={t(
          'Scope: {count} indexed papers · title, abstract, keywords, linked methods and directions. Select a dimension to inspect the matches.',
          { count: formatNumber(d.papers.length) },
        )}
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t('Analysis dimension')}</th>
                <th>{t('First group')}</th>
                <th>{t('Balance')}</th>
                <th>{t('Comparison group')}</th>
                <th>{t('Review')}</th>
              </tr>
            </thead>
            <tbody>
              {pairs.map((v, i) => {
                const denom = Math.max(1, v.left.length + v.right.length);
                const leftPct = (v.left.length / denom) * 100;
                const rightPct = (v.right.length / denom) * 100;
                const reviewed = d.notes.some(
                  (n) =>
                    n.kind === 'GAP_REVIEW' && n.title === 'Review · ' + v.name,
                );
                return (
                  <tr key={v.name}>
                    <td>
                      <button
                        className="paper-title"
                        onClick={() => setDetail(i)}
                      >
                        {t(v.name)}
                      </button>
                    </td>
                    <td>
                      {t(v.a)} <b className="mono">{v.left.length}</b>
                    </td>
                    <td>
                      <div className="gap-split">
                        <div className="gap-track">
                          <div
                            className="gap-left"
                            style={{ width: leftPct + '%' }}
                          />
                          <div
                            className="gap-right"
                            style={{ width: rightPct + '%' }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      {t(v.b)} <b className="mono">{v.right.length}</b>
                    </td>
                    <td>
                      <span className={'status ' + (reviewed ? 'ok' : '')}>
                        {reviewed ? t('Review recorded') : t('Awaiting review')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {selected && (
        <Modal
          title={t('{name} · candidate evidence', { name: t(selected.name) })}
          close={() => setDetail(-1)}
          wide
        >
          <p>
            {t(
              'Counts reflect term matches in this atlas. Papers can match both groups. Unmatched papers have unknown status for this dimension. A low count calls for broader retrieval before a field-wide conclusion.',
            )}
          </p>
          {(['left', 'right'] as const).map((k, i) => (
            <section key={k}>
              <h3>
                {t(i ? selected.b : selected.a)} · {selected[k].length}
              </h3>
              <small>
                {t('Match expression:')} {i ? selected.rb : selected.ra}
              </small>
              <PaperRows
                papers={selected[k].map((x) => x.p)}
                onPaper={(id) => {
                  setDetail(-1);
                  paper(id);
                }}
              />
            </section>
          ))}
          <div className="form-foot">
            <button
              className="btn primary"
              onClick={() => {
                setDetail(-1);
                edit('notes', undefined, {
                  title: 'Review · ' + selected.name,
                  kind: 'GAP_REVIEW',
                  body:
                    'Scope: ' +
                    d.papers.length +
                    ' papers.\n' +
                    selected.a +
                    ' matches: ' +
                    selected.left.length +
                    '\n' +
                    selected.b +
                    ' matches: ' +
                    selected.right.length +
                    '\n\nReviewer conclusion: ',
                });
              }}
            >
              {t('Record private assessment')}
            </button>
          </div>
        </Modal>
      )}

      {cellModal && (
        <Modal
          title={cellModal.title}
          close={() => setCellModal(null)}
          wide
        >
          <p>
            {t('{count} papers matching this intersection in the current atlas.', {
              count: formatNumber(cellModal.papers.length),
            })}
          </p>
          <PaperRows
            papers={cellModal.papers}
            onPaper={(id) => {
              setCellModal(null);
              paper(id);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
