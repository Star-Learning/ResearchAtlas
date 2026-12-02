'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Building2,
  Crosshair,
  Download,
  Globe2,
  Layers,
  Quote,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { EnrichedPaper } from '@/lib/open-atlas';
import { useLocale } from '@/components/shared/Language';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';

interface InstitutionAnalyticsProps {
  domainSlug?: string;
  papers: EnrichedPaper[];
  focusedInstitution: string;
  onFocusInstitution: (name: string) => void;
  onOpenPaper: (paperId: string) => void;
}

type RegionFilter = 'all' | 'cn' | 'intl';
type MetricMode = 'count' | 'quality' | 'citations';
type SortMode = 'papers' | 'avgCitations' | 'citations' | 'ccfA';

interface InstitutionRow {
  name: string;
  country: string | null;
  totalPapers: number;
  ccfACount: number;
  casQ1Count: number;
  topTierCount: number;
  seminalCount: number;
  totalCitations: number;
  avgCitations: number;
  recentPapers: number;
  subUnitCount: number;
  byYear: Record<number, { count: number; top: number; citations: number }>;
  papers: EnrichedPaper[];
}

const YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const SERIES_COLORS = [
  '#38bdf8',
  '#2dd4bf',
  '#a78bfa',
  '#fbbf24',
  '#f472b6',
  '#34d399',
];

/**
 * Verified sub-unit -> parent institution rollups used ONLY when "Parent Rollup"
 * mode is enabled so labs like LIESMARS (WHU) and AIRCAS (CAS) are not double-counted
 * as separate top-level institutions in university rankings.
 */
const PARENT_ROLLUP: Record<string, string> = {
  'State Key Laboratory of Information Engineering in Surveying Mapping and Remote Sensing':
    'Wuhan University',
  'Aerospace Information Research Institute': 'Chinese Academy of Sciences',
  'University of Chinese Academy of Sciences': 'Chinese Academy of Sciences',
  'Institute of Remote Sensing and Digital Earth': 'Chinese Academy of Sciences',
  'Institute of Geographic Sciences and Natural Resources Research':
    'Chinese Academy of Sciences',
  'Institute of Automation': 'Chinese Academy of Sciences',
  'Shanghai Institute of Technical Physics': 'Chinese Academy of Sciences',
};

function shortInstLabel(name: string, isZh: boolean, term: (s: string) => string): string {
  const translated = isZh ? term(name) : name;
  if (translated.includes('(TUM)')) return 'TUM';
  if (translated.includes('(DLR)')) return 'DLR';
  if (translated.includes('(ETH')) return 'ETH Zurich';
  if (translated.includes('(LIESMARS)')) return 'LIESMARS';
  if (translated.includes('(AIRCAS)')) return 'AIRCAS';
  return translated.length > 14 ? translated.slice(0, 13) + '…' : translated;
}

export function InstitutionAnalytics({
  domainSlug = 'remote-sensing-image-segmentation',
  papers,
  focusedInstitution,
  onFocusInstitution,
  onOpenPaper,
}: InstitutionAnalyticsProps) {
  const { locale, t, term, number: formatNumber } = useLocale();
  const isZh = locale === 'zh-CN';

  const [region, setRegion] = useState<RegionFilter>('all');
  const [metric, setMetric] = useState<MetricMode>('count');
  const [sortBy, setSortBy] = useState<SortMode>('papers');
  const [rollupParents, setRollupParents] = useState(true);
  const [search, setSearch] = useState('');
  const [pinnedNames, setPinnedNames] = useState<string[] | null>(null);
  const [inspectInst, setInspectInst] = useState<string>('');

  // Aggregate real verified institution output & quality metrics
  const allRows = useMemo<InstitutionRow[]>(() => {
    const map = new Map<string, InstitutionRow>();

    for (const p of papers) {
      if (!p.institutions?.length) continue;
      const seenInPaper = new Set<string>();
      const subMatchedInPaper = new Set<string>();

      for (const inst of p.institutions) {
        if (!inst.name) continue;
        const mappedName = rollupParents
          ? PARENT_ROLLUP[inst.name] || inst.name
          : inst.name;
        if (rollupParents && PARENT_ROLLUP[inst.name]) {
          subMatchedInPaper.add(mappedName);
        }
        if (seenInPaper.has(mappedName)) continue;
        seenInPaper.add(mappedName);

        let row = map.get(mappedName);
        if (!row) {
          const byYear: Record<number, { count: number; top: number; citations: number }> = {};
          for (const y of YEARS) byYear[y] = { count: 0, top: 0, citations: 0 };
          row = {
            name: mappedName,
            country: inst.country,
            totalPapers: 0,
            ccfACount: 0,
            casQ1Count: 0,
            topTierCount: 0,
            seminalCount: 0,
            totalCitations: 0,
            avgCitations: 0,
            recentPapers: 0,
            subUnitCount: 0,
            byYear,
            papers: [],
          };
          map.set(mappedName, row);
        }
        if (!row.country && inst.country) row.country = inst.country;
        const cites = p.citationCount || 0;
        row.totalPapers++;
        if (p.isCcfA) row.ccfACount++;
        if (p.isCasQ1) row.casQ1Count++;
        if (p.isCcfA || p.isCasQ1) row.topTierCount++;
        if (cites >= 200) row.seminalCount++;
        row.totalCitations += cites;
        if ((p.publicationYear || 0) >= 2024) row.recentPapers++;
        if (p.publicationYear && row.byYear[p.publicationYear]) {
          row.byYear[p.publicationYear].count++;
          if (p.isCcfA || p.isCasQ1) row.byYear[p.publicationYear].top++;
          row.byYear[p.publicationYear].citations += cites;
        }
        row.papers.push(p);
      }

      for (const parent of subMatchedInPaper) {
        const row = map.get(parent);
        if (row) row.subUnitCount++;
      }
    }

    const list = [...map.values()];
    for (const r of list) {
      r.avgCitations = r.totalPapers ? Math.round(r.totalCitations / r.totalPapers) : 0;
      r.papers.sort(
        (a, b) =>
          (b.citationCount || 0) - (a.citationCount || 0) ||
          (b.publicationYear || 0) - (a.publicationYear || 0),
      );
    }
    return list;
  }, [papers, rollupParents]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows
      .filter((r) => {
        if (region === 'cn' && r.country !== 'CN') return false;
        if (region === 'intl' && r.country === 'CN') return false;
        if (q) {
          const zh = term(r.name).toLowerCase();
          if (!r.name.toLowerCase().includes(q) && !zh.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'avgCitations') {
          const qualA = a.totalPapers >= 3 ? a.avgCitations : -1;
          const qualB = b.totalPapers >= 3 ? b.avgCitations : -1;
          return qualB - qualA || b.totalPapers - a.totalPapers;
        }
        if (sortBy === 'citations') return b.totalCitations - a.totalCitations;
        if (sortBy === 'ccfA') return b.ccfACount - a.ccfACount || b.totalPapers - a.totalPapers;
        return b.totalPapers - a.totalPapers || b.totalCitations - a.totalCitations;
      });
  }, [allRows, region, search, sortBy, term]);

  const activeSeriesNames = useMemo(() => {
    const validSet = new Set(filteredRows.map((r) => r.name));
    if (pinnedNames && pinnedNames.some((n) => validSet.has(n))) {
      return pinnedNames.filter((n) => validSet.has(n)).slice(0, 6);
    }
    return filteredRows.slice(0, 6).map((r) => r.name);
  }, [filteredRows, pinnedNames]);

  const togglePin = (name: string) => {
    const current = activeSeriesNames;
    if (current.includes(name)) {
      if (current.length <= 1) return;
      setPinnedNames(current.filter((x) => x !== name));
    } else {
      setPinnedNames([...current.slice(0, 5), name]);
    }
  };

  const yearlyChartData = useMemo(() => {
    const rowMap = new Map(filteredRows.map((r) => [r.name, r]));
    return YEARS.map((year) => {
      const point: Record<string, number | string> = { year };
      for (const name of activeSeriesNames) {
        const cell = rowMap.get(name)?.byYear[year];
        if (!cell) {
          point[name] = 0;
        } else if (metric === 'count') {
          point[name] = cell.count;
        } else if (metric === 'quality') {
          point[name] = cell.top;
        } else {
          point[name] = cell.citations;
        }
      }
      return point;
    });
  }, [filteredRows, activeSeriesNames, metric]);

  // Scatter matrix data with collision-aware inline labels (zero overlapping text!)
  const scatterData = useMemo(() => {
    const core = filteredRows.filter((r) => r.totalPapers >= 8).slice(0, 22);
    const pool = core.length >= 8 ? core : filteredRows.filter((r) => r.totalPapers >= 4).slice(0, 20);
    const list = pool.length >= 5 ? pool : filteredRows.slice(0, 16);

    const maxX = Math.max(1, ...list.map((r) => r.totalPapers));
    const maxY = Math.max(1, ...list.map((r) => r.avgCitations));

    // Rank candidates: top volume leaders + top quality leaders, then accept labels only if well-separated
    const candidates = [
      ...[...list].sort((a, b) => b.totalPapers - a.totalPapers).slice(0, 4),
      ...[...list].sort((a, b) => b.avgCitations - a.avgCitations).slice(0, 4),
    ];
    const placed: Array<{ nx: number; ny: number }> = [];
    const labeledNames = new Set<string>();
    for (const c of candidates) {
      if (labeledNames.has(c.name) || labeledNames.size >= 5) continue;
      const nx = c.totalPapers / maxX;
      const ny = c.avgCitations / maxY;
      const collides = placed.some(
        (p) => Math.abs(p.nx - nx) < 0.22 && Math.abs(p.ny - ny) < 0.16,
      );
      if (!collides) {
        placed.push({ nx, ny });
        labeledNames.add(c.name);
      }
    }

    return list.map((r) => ({
      name: r.name,
      label: isZh ? term(r.name) : r.name,
      tag: labeledNames.has(r.name) ? shortInstLabel(r.name, isZh, term) : '',
      country: r.country || '—',
      isCn: r.country === 'CN',
      papers: r.totalPapers,
      avgCitations: r.avgCitations,
      topTier: r.topTierCount,
      ccfA: r.ccfACount,
      casQ1: r.casQ1Count,
      totalCitations: r.totalCitations,
    }));
  }, [filteredRows, isZh, term]);

  const medianPapers = useMemo(() => {
    if (!scatterData.length) return 10;
    const sorted = [...scatterData].map((d) => d.papers).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }, [scatterData]);

  const medianQuality = useMemo(() => {
    if (!scatterData.length) return 100;
    const sorted = [...scatterData].map((d) => d.avgCitations).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }, [scatterData]);

  const inspectedRow = inspectInst
    ? allRows.find((r) => r.name === inspectInst) || null
    : null;

  const papersCovered = useMemo(
    () => papers.filter((p) => p.institutions?.length > 0).length,
    [papers],
  );

  const exportCsv = () => {
    const header = [
      'Rank',
      'Institution',
      'Country',
      'TotalPapers',
      'CCF_A',
      'CAS_Q1',
      'AvgCitations',
      'TotalCitations',
      ...YEARS.map(String),
    ];
    const rows = filteredRows.slice(0, 60).map((r, i) => [
      i + 1,
      `"${r.name.replace(/"/g, '""')}"`,
      r.country || '',
      r.totalPapers,
      r.ccfACount,
      r.casQ1Count,
      r.avgCitations,
      r.totalCitations,
      ...YEARS.map((y) => r.byYear[y]?.count || 0),
    ]);
    const csv = [header.join(','), ...rows.map((line) => line.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `research-atlas-${domainSlug}-institutions-2015-2026.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  };

  return (
    <section
      id="institutions-section"
      className="inst-section panel"
      aria-label={t('Institutional Output & Quality Analytics')}
    >
      {/* Header & Controls */}
      <div className="inst-head">
        <div>
          <div className="viz-eyebrow">
            <i /> {t('INSTITUTIONAL OUTPUT & QUALITY OBSERVATORY')}
          </div>
          <h2>{t('Global Institution Publications & Impact (2015–2026)')}</h2>
          <p>
            {t(
              'Real verified author affiliations from {covered} papers across {total} institutions — tracking yearly volume, CCF-A / CAS Q1 density, and citations per paper.',
              {
                covered: formatNumber(papersCovered),
                total: formatNumber(allRows.length),
              },
            )}
          </p>
        </div>

        <div className="inst-controls">
          <button
            type="button"
            className={'tier-pill ' + (rollupParents ? 'active' : '')}
            aria-pressed={rollupParents}
            title={t(
              'Consolidate affiliated labs (e.g. LIESMARS → WHU, AIRCAS → CAS) to prevent double-counting',
            )}
            onClick={() => {
              setRollupParents((v) => !v);
              setPinnedNames(null);
            }}
          >
            <Layers size={12} style={{ marginRight: 5 }} />
            {rollupParents ? t('Parent institutions') : t('Include sub-labs')}
          </button>

          <div className="tier-pills" role="group" aria-label={t('Region filter')}>
            {(
              [
                ['all', 'All regions'],
                ['cn', 'China (CN)'],
                ['intl', 'International'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={'tier-pill ' + (region === key ? 'active' : '')}
                aria-pressed={region === key}
                onClick={() => {
                  setRegion(key);
                  setPinnedNames(null);
                }}
              >
                {t(label)}
              </button>
            ))}
          </div>

          <div className="segments" role="group" aria-label={t('Yearly chart metric')}>
            {(
              [
                ['count', 'Yearly papers'],
                ['quality', 'CCF-A & CAS Q1'],
                ['citations', 'Yearly citations'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                aria-pressed={metric === m}
                onClick={() => setMetric(m)}
              >
                {t(label)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dual Chart Grid: Left = Year-by-Year Multi-Institution Curve, Right = Volume × Quality Matrix */}
      <div className="inst-charts-grid">
        {/* Chart 1: Multi-Institution Yearly Trajectory */}
        <div className="inst-chart-card">
          <div className="inst-chart-title">
            <div>
              <TrendingUp size={14} color="#38bdf8" />
              <strong>
                {metric === 'count'
                  ? t('Year-by-Year Publication Volume (Top Institutions)')
                  : metric === 'quality'
                    ? t('Year-by-Year CCF-A & CAS Q1 Output')
                    : t('Year-by-Year Citation Quality Impact')}
              </strong>
            </div>
            <span className="inst-chart-hint">
              {t('Click chips below to compare up to 6 institutions')}
            </span>
          </div>

          <div style={{ height: 248, marginTop: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={yearlyChartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 5" />
                <XAxis
                  dataKey="year"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(10, 17, 32, 0.96)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatNumber(Number(value) || 0),
                    isZh ? term(String(name)) : String(name),
                  ]}
                />
                {activeSeriesNames.map((name, idx) => (
                  <Line
                    key={name}
                    type="monotone"
                    dataKey={name}
                    name={name}
                    stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                    strokeWidth={2.2}
                    dot={{ r: 3, strokeWidth: 1.5, fill: '#08101f' }}
                    activeDot={{ r: 5.5 }}
                    animationDuration={420}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Toggleable Institution Series Pills */}
          <div className="inst-pin-row">
            {filteredRows.slice(0, 10).map((row) => {
              const activeIdx = activeSeriesNames.indexOf(row.name);
              const isPinned = activeIdx !== -1;
              const color = isPinned
                ? SERIES_COLORS[activeIdx % SERIES_COLORS.length]
                : undefined;
              return (
                <button
                  key={row.name}
                  type="button"
                  className={'inst-pin-chip ' + (isPinned ? 'active' : '')}
                  style={
                    isPinned
                      ? { borderColor: `${color}88`, background: `${color}1c` }
                      : undefined
                  }
                  onClick={() => togglePin(row.name)}
                >
                  <i style={{ background: color || '#475569' }} />
                  <span>{isZh ? term(row.name) : row.name}</span>
                  <b>{row.totalPapers}</b>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Quantity vs. Quality Quadrant Matrix */}
        <div className="inst-chart-card">
          <div className="inst-chart-title">
            <div>
              <Award size={14} color="#fbbf24" />
              <strong>{t('Output vs. Quality Matrix (Volume × Avg Citations)')}</strong>
            </div>
            <div className="mini-legend">
              <span><i style={{ background: '#38bdf8' }} />{t('China (CN)')}</span>
              <span><i style={{ background: '#fbbf24' }} />{t('International')}</span>
            </div>
          </div>

          <div style={{ height: 274, marginTop: 6 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 18, right: 26, left: 4, bottom: 18 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 5" />
                <XAxis
                  type="number"
                  dataKey="papers"
                  name={t('Papers')}
                  tick={{ fontSize: 10.5, fill: '#94a3b8' }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                  tickLine={false}
                  label={{
                    value: t('Total Papers'),
                    position: 'insideBottom',
                    offset: -10,
                    fill: '#7c93aa',
                    fontSize: 10.5,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="avgCitations"
                  name={t('Avg citations')}
                  tick={{ fontSize: 10.5, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  width={46}
                />
                <ZAxis type="number" dataKey="topTier" range={[70, 400]} />
                <ReferenceLine
                  x={medianPapers}
                  stroke="rgba(56,189,248,0.26)"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  y={medianQuality}
                  stroke="rgba(251,191,36,0.26)"
                  strokeDasharray="4 4"
                  label={{
                    value: t('High Volume · High Impact'),
                    position: 'insideTopRight',
                    fill: '#5eead4',
                    fontSize: 10,
                  }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: '#38bdf8' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof scatterData)[number];
                    return (
                      <div className="inst-scatter-tip">
                        <strong>{d.label}</strong>
                        <small>
                          {d.country} · {formatNumber(d.papers)} {t('Papers')} ·{' '}
                          {formatNumber(d.avgCitations)} {t('cit./paper')}
                        </small>
                        <div className="inst-scatter-badges">
                          <span>CCF-A: {d.ccfA}</span>
                          <span>{t('CAS Q1')}: {d.casQ1}</span>
                          <span>
                            {t('Total cit.')}: {formatNumber(d.totalCitations)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter
                  data={scatterData}
                  onClick={(pt: { name?: string }) => {
                    if (pt?.name) setInspectInst(pt.name);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {scatterData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.isCn ? '#38bdf8' : '#fbbf24'}
                      fillOpacity={0.78}
                      stroke={entry.isCn ? '#e0f2fe' : '#fef3c7'}
                      strokeWidth={1.2}
                    />
                  ))}
                  <LabelList
                    dataKey="tag"
                    position="top"
                    offset={9}
                    style={{
                      fontSize: 10.5,
                      fontWeight: 540,
                      fill: '#cbd5e1',
                      stroke: 'none',
                      pointerEvents: 'none',
                    }}
                  />
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="inst-chart-foot-hint">
            {t('Bubble size = CCF-A & CAS Q1 count')}
          </div>
        </div>
      </div>

      {/* Institutional Leaderboard Table Toolbar */}
      <div className="inst-table-toolbar">
        <label className="atlas-search-box" style={{ maxWidth: 320 }}>
          <Search size={14} />
          <input
            aria-label={t('Filter institutions')}
            placeholder={t('Search university, lab or institute (e.g., Wuhan, TUM, CAS)…')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" onClick={() => setSearch('')}>
              <X size={13} />
            </button>
          )}
        </label>

        <div className="inst-sort-wrap">
          <span>{t('Sort by')}</span>
          <select
            aria-label={t('Sort institutions')}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
          >
            <option value="papers">{t('Total publications')}</option>
            <option value="avgCitations">{t('Avg citations / paper (Quality)')}</option>
            <option value="citations">{t('Total citations')}</option>
            <option value="ccfA">{t('CCF-A publications')}</option>
          </select>

          <button type="button" className="btn inst-csv-btn" onClick={exportCsv}>
            <Download size={13} /> {t('Export CSV')}
          </button>
        </div>
      </div>

      <div className="inst-table-scroll">
        <table className="inst-table">
          <thead>
            <tr>
              <th style={{ width: 46 }}>#</th>
              <th>{t('Institution')}</th>
              <th style={{ width: 84 }}>{t('Papers')}</th>
              <th style={{ width: 150 }}>{t('CCF-A / CAS Q1')}</th>
              <th style={{ width: 112 }}>{t('Avg cit. (Quality)')}</th>
              <th style={{ width: 104 }}>{t('Total citations')}</th>
              <th style={{ width: 144 }}>{t('2015–2026 Trend')}</th>
              <th style={{ width: 154 }}></th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.slice(0, 15).map((row, idx) => {
              const maxYr = Math.max(
                1,
                ...YEARS.map((y) => row.byYear[y]?.count || 0),
              );
              const zhLabel = term(row.name);
              const showSubEn = isZh && zhLabel !== row.name;
              const isSelected = inspectInst === row.name;
              const isAtlasFocused = focusedInstitution === row.name;
              return (
                <tr
                  key={row.name}
                  className={isSelected || isAtlasFocused ? 'is-selected' : undefined}
                >
                  <td className="inst-rank">
                    <span>{idx + 1}</span>
                  </td>
                  <td>
                    <div className="inst-name-cell">
                      <Building2 size={14} color={row.country === 'CN' ? '#38bdf8' : '#fbbf24'} />
                      <div>
                        <strong>{isZh ? zhLabel : row.name}</strong>
                        <small>
                          {showSubEn ? `${row.name} · ` : ''}
                          {row.country && (
                            <span className="inst-country">
                              <Globe2 size={10} /> {row.country}
                            </span>
                          )}
                          {row.recentPapers > 0 && (
                            <span className="inst-recent">
                              +{row.recentPapers} (2024+)
                            </span>
                          )}
                          {rollupParents && row.subUnitCount > 0 && (
                            <span className="inst-subnote">
                              · {t('incl. {count} lab-tagged', { count: row.subUnitCount })}
                            </span>
                          )}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong className="inst-num">{formatNumber(row.totalPapers)}</strong>
                  </td>
                  <td>
                    <div className="inst-tier-mini">
                      {row.ccfACount > 0 && (
                        <span className="tier-badge tier-ccfa">
                          CCF-A {row.ccfACount}
                        </span>
                      )}
                      {row.casQ1Count > 0 && (
                        <span className="tier-badge tier-cas">
                          Q1 {row.casQ1Count}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="cite-pill">
                      <Quote size={10} /> {formatNumber(row.avgCitations)}
                    </span>
                  </td>
                  <td className="inst-muted-num">
                    {formatNumber(row.totalCitations)}
                  </td>
                  <td>
                    <div
                      className="inst-sparkline"
                      title={YEARS.map((y) => `${y}: ${row.byYear[y]?.count || 0}`).join(' · ')}
                    >
                      {YEARS.map((y) => {
                        const c = row.byYear[y]?.count || 0;
                        const h = c ? Math.max(18, Math.round((c / maxYr) * 100)) : 6;
                        return (
                          <span
                            key={y}
                            style={{
                              height: `${h}%`,
                              opacity: c ? 0.92 : 0.16,
                              background: y >= 2024 ? '#2dd4bf' : '#38bdf8',
                            }}
                          />
                        );
                      })}
                    </div>
                  </td>
                  <td>
                    <div className="inst-row-actions">
                      <button
                        type="button"
                        className={'inst-focus-btn ' + (isAtlasFocused ? 'active' : '')}
                        title={t('Filter knowledge graph & timeline to this institution')}
                        onClick={() => {
                          onFocusInstitution(isAtlasFocused ? '' : row.name);
                          if (!isAtlasFocused) {
                            document
                              .getElementById('knowledge-stage')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }
                        }}
                      >
                        <Crosshair size={12} />
                        <span>{isAtlasFocused ? t('Focused') : t('Focus')}</span>
                      </button>
                      <button
                        type="button"
                        className="inst-inspect-btn"
                        onClick={() => setInspectInst(isSelected ? '' : row.name)}
                      >
                        {isSelected ? t('Hide') : t('Papers')}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Expandable Verified Papers Drawer for Clicked Institution */}
      <AnimatePresence>
        {inspectedRow && (
          <motion.div
            className="inst-paper-drawer"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          >
            <div className="inst-drawer-head">
              <div>
                <strong>
                  {isZh ? term(inspectedRow.name) : inspectedRow.name}
                </strong>
                <span>
                  {formatNumber(inspectedRow.totalPapers)} {t('Papers')} ·{' '}
                  {formatNumber(inspectedRow.avgCitations)} {t('cit./paper')} ·{' '}
                  CCF-A {inspectedRow.ccfACount} · {t('CAS Q1')} {inspectedRow.casQ1Count}
                </span>
              </div>
              <button
                type="button"
                aria-label={t('Close')}
                onClick={() => setInspectInst('')}
              >
                <X size={15} />
              </button>
            </div>
            <div className="inst-drawer-list">
              {inspectedRow.papers.slice(0, 12).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenPaper(p.id)}
                >
                  <div className="inst-drawer-p">
                    <strong>{p.shortTitle ? `${p.shortTitle} · ` : ''}{p.title}</strong>
                    <small>
                      {p.publicationYear} · {p.venueAcronym}
                      {p.venueTier ? ` · ${t(p.venueTier)}` : ''}
                    </small>
                  </div>
                  {typeof p.citationCount === 'number' && (
                    <span className="cite-pill">
                      <Quote size={9} /> {formatNumber(p.citationCount)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
