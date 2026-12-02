'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  Database,
  FileClock,
  GitFork,
  Network,
  Quote,
  Waypoints,
} from 'lucide-react';
import { useWorkspace } from '@/components/layout/context';
import { Empty, Panel } from '@/components/shared/UI';
import { Terrain } from '@/components/shared/Brand';
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from '@/components/shared/Motion';
import { annual, counts, groups } from '@/lib/ui';
import { AtlasData, Paper } from '@/lib/types';
import { useLocale } from '@/components/shared/Language';

export function Trend({ papers }: { papers: Paper[] }) {
  const { t } = useLocale();
  const [mode, setMode] = useState<'Annual' | 'Cumulative'>('Annual');
  const rows = annual(papers);
  let sum = 0;
  const series = rows.map((x) => ({
    ...x,
    count: mode === 'Cumulative' ? (sum += x.count) : x.count,
  }));

  return (
    <Panel
      title={t('Publication trend')}
      sub={t('Papers by official publication year')}
      action={
        <div className="segments">
          {(['Annual', 'Cumulative'] as const).map((x) => (
            <button
              key={x}
              aria-pressed={mode === x}
              onClick={() => setMode(x)}
            >
              {t(x)}
            </button>
          ))}
        </div>
      }
    >
      {!rows.length ? (
        <Empty title={t('No dated papers')} />
      ) : (
        <div className="trend" aria-label={t('Publication counts by year')}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={series}
              margin={{ left: -24, right: 12, top: 14, bottom: 0 }}
            >
              <defs>
                <linearGradient id="area-teal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.34} />
                  <stop offset="55%" stopColor="#2dd4bf" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="rgba(148,163,184,0.12)"
                strokeDasharray="3 5"
              />
              <XAxis
                dataKey="year"
                axisLine={false}
                tickLine={false}
                minTickGap={14}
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
                  boxShadow: '0 10px 28px rgba(2,6,23,0.6)',
                }}
              />
              <Area
                name={t('Papers')}
                dataKey="count"
                type="monotone"
                stroke="#38bdf8"
                strokeWidth={2.4}
                fill="url(#area-teal)"
                dot={
                  series.length <= 24
                    ? {
                        r: 3.2,
                        fill: '#2dd4bf',
                        stroke: '#0b1424',
                        strokeWidth: 1.5,
                      }
                    : false
                }
                activeDot={{
                  r: 5,
                  fill: '#7dd3fc',
                  stroke: '#ffffff',
                  strokeWidth: 1.5,
                }}
                isAnimationActive
                animationDuration={620}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}

export function Bars({
  rows,
  onSelect,
}: {
  rows: { name: string; count: number; color?: string; id?: string }[];
  onSelect?: (x: string) => void;
}) {
  const { t, term, number: formatNumber } = useLocale();
  const max = Math.max(1, ...rows.map((x) => x.count));

  return rows.length ? (
    <div className="bars">
      {rows.map((r, i) => (
        <div key={r.id || r.name} className="bar-row">
          <div>
            {onSelect ? (
              <button onClick={() => onSelect(r.id || r.name)}>
                {term(r.name)}
              </button>
            ) : (
              <span>{term(r.name)}</span>
            )}
            <b>{formatNumber(r.count)}</b>
          </div>
          <div className="bar-track">
            <motion.i
              initial={{ width: 0 }}
              animate={{ width: (r.count * 100) / max + '%' }}
              transition={{
                duration: 0.55,
                delay: Math.min(i * 0.04, 0.28),
                ease: EASE_OUT_EXPO,
              }}
              style={{
                background:
                  r.color ||
                  ['#38bdf8', '#2dd4bf', '#a78bfa', '#fbbf24', '#f472b6'][i % 5],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  ) : (
    <Empty title={t('No linked records')} />
  );
}

export function PaperRows({
  papers,
  onPaper,
}: {
  papers: Paper[];
  onPaper: (id: string) => void;
}) {
  const { t, number: formatNumber } = useLocale();
  return papers.length ? (
    <div className="paper-rows">
      {papers.map((p) => (
        <button key={p.id} onClick={() => onPaper(p.id)}>
          <span className="paper-glyph">
            <BookOpen size={16} />
          </span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <strong>{p.title}</strong>
            <small>
              {p.authors.slice(0, 2).join(', ')}
              {p.authors.length > 2 ? ' et al.' : ''}
              {p.venue ? ` · ${p.venue}` : ''}
            </small>
          </span>
          <span className="paper-row-meta">
            {p.codeUrl && (
              <span className="tag" title={t('Code available')}>
                <Code2 size={11} />
              </span>
            )}
            {typeof p.citationCount === 'number' && p.citationCount > 0 && (
              <span
                className={
                  'cite-pill ' + (p.citationCount >= 1000 ? 'seminal' : '')
                }
              >
                <Quote size={10} />
                {p.citationCount >= 1000
                  ? `${(p.citationCount / 1000).toFixed(1)}k`
                  : formatNumber(p.citationCount)}
              </span>
            )}
            <em>{p.publicationYear || '—'}</em>
          </span>
        </button>
      ))}
    </div>
  ) : (
    <Empty title={t('No papers in this selection')} />
  );
}

export function Hero({
  data,
  publicMode = false,
}: {
  data: AtlasData;
  publicMode?: boolean;
}) {
  const { t, term, number: formatNumber } = useLocale();
  const domain = data.domains.find((x) => x.id === data.domainId) || data.domains[0];
  const years = annual(data.papers);
  const verifiedCount = data.papers.filter(
    (p) => p.verificationStatus === 'VERIFIED',
  ).length;
  const totalCitations = data.papers.reduce(
    (acc, p) => acc + (p.citationCount || 0),
    0,
  );

  return (
    <Reveal>
      <section className="domain-hero">
        <div className="hero-info">
          <div className="eyeline">
            <span className="tiny-square" />
            {publicMode ? t('Published research atlas') : t('Research domain')}
          </div>
          <h2>{domain ? term(domain.name) : t('Select a research domain')}</h2>
          {domain?.description && (
            <p className="hero-desc">{term(domain.description)}</p>
          )}
          <div className="hero-meta">
            <span>
              <Waypoints size={14} />
              {t('{count} primary directions', {
                count: formatNumber(
                  data.directions.filter((d) => !d.parentId).length,
                ),
              })}
            </span>
            {years.length > 0 && (
              <span>
                <Activity size={14} />
                {years[0].year}–{years[years.length - 1].year}
              </span>
            )}
            {verifiedCount > 0 && (
              <span>
                <CheckCircle2 size={14} />
                {t('{verified}/{total} verified', {
                  verified: formatNumber(verifiedCount),
                  total: formatNumber(data.papers.length),
                })}
              </span>
            )}
            {totalCitations > 0 && (
              <span>
                <Quote size={13} />
                {t('{count} total citations', {
                  count: formatNumber(totalCitations),
                })}
              </span>
            )}
          </div>
          {!publicMode && (
            <div className="hero-actions">
              <Link className="hero-link" href="/landscape">
                <Compass size={15} />
                {t('Explore landscape')}
              </Link>
              <Link className="hero-link secondary" href="/timeline">
                <FileClock size={15} />
                {t('Research timeline')}
              </Link>
              <Link className="hero-link secondary" href="/graph">
                <Network size={15} />
                {t('Knowledge graph')}
              </Link>
            </div>
          )}
        </div>
        <Terrain />
        <a
          className="image-credit"
          href="https://science.nasa.gov/earth/earth-observatory/yukon-delta-alaska-72762/"
          target="_blank"
          rel="noreferrer"
        >
          {t('Landsat 7 · Yukon Delta / NASA & USGS')}
        </a>
      </section>
    </Reveal>
  );
}

export default function Dashboard() {
  const { t, term, number: formatNumber } = useLocale();
  const { data: d, paper, edit } = useWorkspace();
  const gs = groups(d);
  const recent = [...d.papers]
    .sort(
      (a, b) =>
        (b.publicationYear || 0) - (a.publicationYear || 0) ||
        (b.citationCount || 0) - (a.citationCount || 0),
    )
    .slice(0, 6);
  const seminal = [...d.papers]
    .filter((p) => (p.citationCount || 0) > 0)
    .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0))
    .slice(0, 6);

  const memberships = gs.map((group) => new Set(group.papers.map((p) => p.id)));
  const connections = gs
    .flatMap((a, i) =>
      gs.slice(i + 1).map((b) => ({
        a,
        b,
        n: b.papers.filter((p) => memberships[i].has(p.id)).length,
      })),
    )
    .filter((x) => x.n)
    .sort((x, y) => y.n - x.n);

  const codePapers = d.papers.filter((p) => p.codeUrl).length;
  const technicalRelations = d.relations.filter(
    (r) => r.relationType !== 'CITES',
  ).length;
  const primaryDirs = d.directions.filter((x) => !x.parentId).length;

  const stats = [
    {
      label: 'Papers',
      value: d.papers.length,
      sub: t('{count} with code', { count: formatNumber(codePapers) }),
      Icon: BookOpen,
      path: 'papers',
      color: 'mint',
    },
    {
      label: 'Research directions',
      value: d.directions.length,
      sub: t('{count} primary directions', { count: formatNumber(primaryDirs) }),
      Icon: GitFork,
      path: 'landscape',
      color: 'blue',
    },
    {
      label: 'Datasets',
      value: d.datasets.length,
      sub: t('{count} benchmarks', { count: formatNumber(d.benchmarks.length) }),
      Icon: Database,
      path: 'datasets',
      color: 'violet',
    },
    {
      label: 'Paper relations',
      value: d.relations.length,
      sub: t('{count} technical lineage', {
        count: formatNumber(technicalRelations),
      }),
      Icon: Network,
      path: 'graph',
      color: 'gold',
    },
  ];

  return (
    <>
      <Hero data={d} />
      <StaggerGrid className="metrics">
        {stats.map(({ label, value, sub, Icon, path, color }) => (
          <StaggerItem key={label}>
            <Link href={'/' + path} className="metric-card">
              <span className={'metric-icon ' + color}>
                <Icon size={19} />
              </span>
              <div>
                <small>{t(label)}</small>
                <strong>
                  <AnimatedNumber value={value} format={formatNumber} />
                </strong>
                <span className="metric-sub">{sub}</span>
              </div>
            </Link>
          </StaggerItem>
        ))}
      </StaggerGrid>

      <div className="dashboard-grid">
        <Trend papers={d.papers} />
        <Panel
          title={t('Direction distribution')}
          sub={t('Unique papers per primary direction')}
          action={
            <Link
              className="icon-btn"
              title={t('View landscape')}
              href="/landscape"
            >
              <Compass size={17} />
            </Link>
          }
        >
          <Bars rows={[...gs].sort((a, b) => b.count - a.count)} />
        </Panel>

        <Panel
          title={t('Recent publications')}
          sub={t('Latest indexed frontier works')}
          action={
            <Link className="text-link" href="/papers">
              {t('All papers')}
            </Link>
          }
        >
          <PaperRows papers={recent} onPaper={paper} />
        </Panel>

        <Panel
          title={t('Milestone & seminal works')}
          sub={t('Highest citation impact in this atlas')}
          action={
            <Link className="icon-btn" title={t('Research timeline')} href="/timeline">
              <Award size={17} />
            </Link>
          }
        >
          <PaperRows papers={seminal} onPaper={paper} />
        </Panel>

        <Panel
          title={t('Method distribution')}
          sub={t('Architectural and learning families')}
        >
          <Bars
            rows={counts(d.papers, (p) =>
              p.methodIds.map(
                (id) => d.methods.find((m) => m.id === id)?.name || '',
              ),
            ).slice(0, 8)}
          />
        </Panel>

        <Panel
          title={t('Dataset distribution')}
          sub={t('Most frequently evaluated Earth observation datasets')}
          action={
            <Link className="text-link" href="/datasets">
              {t('Datasets')}
            </Link>
          }
        >
          <Bars
            rows={counts(d.papers, (p) =>
              p.datasetIds.map(
                (id) => d.datasets.find((ds) => ds.id === id)?.name || '',
              ),
            ).slice(0, 8)}
          />
        </Panel>

        <Panel
          title={t('Research ideas')}
          sub={t('Active hypotheses in your private lab notebook')}
          action={
            <Link className="text-link" href="/ideas">
              {t('Workspace')}
            </Link>
          }
        >
          {d.ideas.length ? (
            <div className="simple-list">
              {d.ideas.slice(0, 5).map((x) => (
                <button key={x.id} onClick={() => edit('ideas', x.id)}>
                  <span>{x.title}</span>
                  <em>{t(x.status)}</em>
                </button>
              ))}
            </div>
          ) : (
            <Empty title={t('No research ideas yet')}>
              <button className="text-link" onClick={() => edit('ideas')}>
                {t('Capture an idea')}
              </button>
            </Empty>
          )}
        </Panel>

        <Panel
          title={t('Domain connections')}
          sub={t('Papers bridging multiple primary directions')}
          action={
            <Link className="text-link" href="/landscape">
              {t('View landscape')}
            </Link>
          }
        >
          <div className="simple-list">
            {connections.length ? (
              connections.slice(0, 6).map((x) => (
                <Link key={x.a.id + x.b.id} href="/landscape">
                  <span>
                    {term(x.a.name)} · {term(x.b.name)}
                  </span>
                  <b>{formatNumber(x.n)}</b>
                </Link>
              ))
            ) : (
              <Empty title={t('No shared assignments')} />
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
