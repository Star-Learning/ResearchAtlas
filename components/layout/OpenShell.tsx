'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CalendarClock,
  Compass,
  Database,
  Download,
  Eye,
  GitBranch,
  Heart,
  Layers3,
  Search,
} from 'lucide-react';
import type { OpenAtlasData } from '@/lib/open-atlas';
import { ATLAS_UPDATE_META } from '@/lib/domains';
import { endpoint } from '@/lib/ui';
import { Brand } from '@/components/shared/Brand';
import { LanguageSwitch, useLocale } from '@/components/shared/Language';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '@/components/shared/Motion';
import { VisualizationLoading } from '@/components/shared/UI';
import { AmbientCanvas } from '@/components/ui/AmbientCanvas';
import { Modal } from '@/components/ui/dialog';
import { OpenAtlasContext, type EngagementState } from './open-context';

const UnifiedAtlas = dynamic(() => import('@/components/viz/UnifiedAtlas'), {
  ssr: false,
  loading: () => <VisualizationLoading />,
});
const OpenPapers = dynamic(() => import('@/components/papers/OpenPapers'));
const OpenExplorer = dynamic(() => import('@/components/datasets/OpenExplorer'));
const OpenPaperDrawer = dynamic(
  () => import('@/components/papers/OpenPaperDrawer'),
);

export type OpenSection = 'atlas' | 'papers' | 'datasets' | 'benchmarks';

let cachedAtlas: OpenAtlasData | null = null;
let inflightAtlas: Promise<OpenAtlasData> | null = null;
let cachedEngagement: EngagementState | null = null;
let inflightVisit: Promise<EngagementState> | null = null;

function loadAtlas(): Promise<OpenAtlasData> {
  if (cachedAtlas) return Promise.resolve(cachedAtlas);
  if (!inflightAtlas) {
    inflightAtlas = endpoint('/api/atlas').then((d: OpenAtlasData) => {
      cachedAtlas = d;
      return d;
    });
  }
  return inflightAtlas;
}

function recordVisitOnce(): Promise<EngagementState> {
  if (cachedEngagement) return Promise.resolve(cachedEngagement);
  if (!inflightVisit) {
    inflightVisit = fetch('/api/engagement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'visit' }),
      cache: 'no-store',
    })
      .then((r) =>
        r.ok
          ? (r.json() as Promise<EngagementState>)
          : Promise.reject(new Error('engagement unavailable')),
      )
      .then((snap: EngagementState) => {
        cachedEngagement = snap;
        return snap;
      });
  }
  return inflightVisit;
}

const navItems = [
  { id: 'atlas', href: '/', label: 'Landscape & Timeline', Icon: Compass },
  { id: 'papers', href: '/papers', label: 'Papers', Icon: BookOpen },
  { id: 'datasets', href: '/datasets', label: 'Datasets', Icon: Database },
  { id: 'benchmarks', href: '/benchmarks', label: 'Benchmarks', Icon: Layers3 },
] as const;

export function OpenShell({ section }: { section: OpenSection }) {
  const { t, term, number: formatNumber } = useLocale();
  const [data, setData] = useState<OpenAtlasData | null>(cachedAtlas);
  const [engagement, setEngagement] = useState<EngagementState | null>(cachedEngagement);
  const [liking, setLiking] = useState(false);
  const [err, setErr] = useState('');
  const [paperId, setPaperId] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    loadAtlas().then(
      (d) => {
        if (active) setData(d);
      },
      (e: Error) => {
        if (active) setErr(e.message);
      },
    );
    recordVisitOnce().then(
      (snap) => {
        if (active) setEngagement(snap);
      },
      () => {
        // Non-blocking telemetry
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const toggleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      const res = await fetch('/api/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like' }),
        cache: 'no-store',
      });
      if (res.ok) {
        const snap = (await res.json()) as EngagementState;
        cachedEngagement = snap;
        setEngagement(snap);
      }
    } finally {
      setLiking(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activePaper = useMemo(
    () => (data && paperId ? data.papers.find((p) => p.id === paperId) : null),
    [data, paperId],
  );

  const qLower = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!data) return { papers: [], datasets: [], directions: [] };
    if (!qLower) {
      return {
        papers: [...data.papers]
          .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0))
          .slice(0, 8),
        datasets: [],
        directions: [],
      };
    }
    return {
      directions: data.directions
        .filter(
          (d) =>
            d.name.toLowerCase().includes(qLower) ||
            term(d.name).toLowerCase().includes(qLower),
        )
        .slice(0, 4),
      datasets: data.datasets
        .filter((ds) =>
          [ds.name, ds.modality, ds.category].join(' ').toLowerCase().includes(qLower),
        )
        .slice(0, 4),
      papers: data.papers
        .filter((p) =>
          [
            p.title,
            p.shortTitle,
            p.venue,
            p.venueAcronym,
            p.doi,
            ...p.authors,
            ...(p.keywords || []),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(qLower),
        )
        .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0))
        .slice(0, 12),
    };
  }, [data, qLower, term]);

  const lastUpdated = data?.meta?.lastUpdated || ATLAS_UPDATE_META.lastUpdated;

  return (
    <div className="open-shell">
      <AmbientCanvas />
      <header className="open-header">
        <div className="open-header-inner">
          <div className="open-brand-group">
            <Link href="/" className="open-brand-wrap">
              <Brand />
            </Link>
            <span
              className="open-update-pill"
              title={t('Updated monthly · Next sync {next}', {
                next: data?.meta?.nextScheduledUpdate || ATLAS_UPDATE_META.nextScheduledUpdate,
              })}
            >
              <span className="pulse-dot" aria-hidden="true" />
              <CalendarClock size={12} />
              <span>{t('Updated {date}', { date: lastUpdated })}</span>
              <em>{t('Monthly')}</em>
            </span>
          </div>

          <nav className="open-nav" aria-label={t('Primary navigation')}>
            {navItems.map(({ id, href, label, Icon }) => {
              const isActive = section === id;
              const count =
                id === 'papers'
                  ? data?.papers.length
                  : id === 'datasets'
                    ? data?.datasets.length
                    : id === 'benchmarks'
                      ? data?.benchmarks.length
                      : undefined;
              return (
                <Link
                  key={id}
                  href={href}
                  className={'open-nav-item ' + (isActive ? 'active' : '')}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && (
                    <motion.span
                      layoutId="open-nav-pill"
                      className="open-nav-pill"
                      transition={SPRING_SNAPPY}
                    />
                  )}
                  <span className="open-nav-inner">
                    <Icon size={15} />
                    <span>{t(label)}</span>
                    {typeof count === 'number' && (
                      <em className="open-nav-count">{formatNumber(count)}</em>
                    )}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="open-header-tools">
            <button
              type="button"
              className="search-trigger"
              aria-label={t('Search atlas')}
              onClick={() => {
                setQuery('');
                setSearchOpen(true);
              }}
            >
              <Search size={14} />
              <span>{t('Search atlas')}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <a
              className="btn open-bib-btn"
              href="/api/export?format=bibtex"
              download
              title={t('Download full BibTeX bibliography')}
            >
              <Download size={14} />
              <span>BibTeX</span>
            </a>
            <LanguageSwitch />
          </div>
        </div>
      </header>

      <main className="open-main">
        {data ? (
          <OpenAtlasContext.Provider
            value={{ data, openPaper: setPaperId, engagement, toggleLike, liking }}
          >
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
            >
              {section === 'atlas' ? (
                <UnifiedAtlas />
              ) : section === 'papers' ? (
                <OpenPapers />
              ) : (
                <OpenExplorer kind={section} />
              )}
            </motion.div>

            {activePaper && (
              <OpenPaperDrawer
                data={data}
                paper={activePaper}
                close={() => setPaperId('')}
                onPaper={setPaperId}
              />
            )}
          </OpenAtlasContext.Provider>
        ) : (
          <div className="loading" role="status">
            <div className="loading-orb" aria-hidden="true" />
            <span>{err || t('Loading your research atlas…')}</span>
          </div>
        )}
      </main>

      <footer className="open-footer">
        <span className="open-footer-left">
          <strong>{t('Research Atlas')}</strong> · {term('Remote Sensing Image Segmentation')}
          <em className="open-footer-update">
            <CalendarClock size={12} />
            {t('Last updated {date} · Updated monthly', { date: lastUpdated })}
          </em>
        </span>
        <div className="open-footer-right">
          {engagement && (
            <div className="engage-bar engage-bar-compact" aria-label={t('Community stats')}>
              <span
                className="engage-stat"
                title={t('Unique visitors (permanently recorded without duplicates)')}
              >
                <Eye size={15} />
                <span>{t('Visitors')}</span>
                <b>{formatNumber(engagement.visitors)}</b>
              </span>
              <button
                type="button"
                className={'engage-like-btn ' + (engagement.liked ? 'is-liked' : '')}
                aria-pressed={engagement.liked}
                disabled={liking}
                onClick={() => void toggleLike()}
              >
                <Heart
                  size={15}
                  fill={engagement.liked ? 'currentColor' : 'none'}
                />
                <span>{engagement.liked ? t('Liked') : t('Like')}</span>
                <b>{formatNumber(engagement.likes)}</b>
              </button>
            </div>
          )}
          <span className="open-footer-meta">
            {data
              ? t(
                  '{papers} verified papers · {institutions} institutions · {relations} citation & lineage links · OpenAlex & Crossref',
                  {
                    papers: formatNumber(data.papers.length),
                    institutions: formatNumber(data.meta?.institutionCount || 0),
                    relations: formatNumber(data.relations.length),
                  },
                )
              : ''}
          </span>
        </div>
      </footer>

      {searchOpen && (
        <Modal title={t('Search atlas')} close={() => setSearchOpen(false)} wide>
          <div className="cmd-input-wrap">
            <Search size={15} />
            <input
              aria-label={t('Search pages and papers')}
              autoFocus
              placeholder={t('Search papers, authors, venues (CVPR, TGRS, ISPRS…) or DOI…')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="search-list">
            {searchResults.directions.map((d) => (
              <Link
                key={'dir-' + d.id}
                href={'/?direction=' + encodeURIComponent(d.id)}
                className="cmd-row-link"
                onClick={() => setSearchOpen(false)}
              >
                <GitBranch size={15} />
                <span>{term(d.name)}</span>
                <small className="cmd-tag">{t('Direction')}</small>
              </Link>
            ))}
            {searchResults.datasets.map((ds) => (
              <Link
                key={'ds-' + ds.id}
                href="/datasets"
                className="cmd-row-link"
                onClick={() => setSearchOpen(false)}
              >
                <Database size={15} />
                <span>{ds.name}</span>
                <small className="cmd-tag">{t('Dataset')}</small>
              </Link>
            ))}
            {searchResults.papers.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setSearchOpen(false);
                  setPaperId(p.id);
                }}
              >
                <BookOpen size={15} />
                <span className="cmd-paper-title">
                  <strong>
                    {p.shortTitle ? `${p.shortTitle} · ` : ''}
                    {p.title}
                  </strong>
                  <small>
                    {p.authors.slice(0, 2).join(', ')}
                    {p.publicationYear ? ` · ${p.publicationYear}` : ''}
                    {p.venueAcronym ? ` · ${p.venueAcronym}` : ''}
                    {p.citationCount ? ` · ${formatNumber(p.citationCount)} cit.` : ''}
                  </small>
                </span>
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
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
