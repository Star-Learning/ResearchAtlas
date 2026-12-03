'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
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
  Users,
} from 'lucide-react';
import type { OpenAtlasData } from '@/lib/open-atlas';
import {
  ATLAS_REPO_SLUG,
  ATLAS_REPO_URL,
  ATLAS_UPDATE_META,
  DEFAULT_DOMAIN_SLUG,
  getDomainEntry,
  resolveDomainSlug,
  type AtlasDomainSlug,
} from '@/lib/domains';
import { endpoint } from '@/lib/ui';
import { Brand } from '@/components/shared/Brand';
import { SectionErrorBoundary } from '@/components/shared/ErrorBoundary';
import { LanguageSwitch, useLocale } from '@/components/shared/Language';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '@/components/shared/Motion';
import { VisualizationLoading } from '@/components/shared/UI';
import { AmbientCanvas } from '@/components/ui/AmbientCanvas';
import { Modal } from '@/components/ui/dialog';
import OpenPapers from '@/components/papers/OpenPapers';
import OpenExplorer from '@/components/datasets/OpenExplorer';
import OpenPaperDrawer from '@/components/papers/OpenPaperDrawer';
import {
  OpenAtlasContext,
  type EngagementState,
  type OpenSection,
} from './open-context';

export type { OpenSection };

const UnifiedAtlas = dynamic(() => import('@/components/viz/UnifiedAtlas'), {
  ssr: false,
  loading: () => <VisualizationLoading />,
});

const DOMAIN_STORAGE_KEY = 'research-atlas-domain';
const cachedAtlasByDomain = new Map<AtlasDomainSlug, OpenAtlasData>();
const inflightAtlasByDomain = new Map<AtlasDomainSlug, Promise<OpenAtlasData>>();
let cachedEngagement: EngagementState | null = null;
let inflightVisit: Promise<EngagementState> | null = null;

function sectionFromPathname(pathname: string): OpenSection {
  const trimmed = pathname.replace(/\/+$/, '');
  if (trimmed === '/papers') return 'papers';
  if (trimmed === '/datasets') return 'datasets';
  if (trimmed === '/benchmarks') return 'benchmarks';
  return 'atlas';
}

function pathnameForSection(section: OpenSection): string {
  return section === 'atlas' ? '/' : `/${section}`;
}

function isPlainLeftClick(e: ReactMouseEvent<HTMLAnchorElement>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

function isValidAtlasPayload(value: unknown): value is OpenAtlasData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<OpenAtlasData>;
  return (
    Array.isArray(candidate.papers) &&
    Array.isArray(candidate.datasets) &&
    Array.isArray(candidate.benchmarks) &&
    Array.isArray(candidate.directions)
  );
}

function buildSectionUrl(
  nextSection: OpenSection,
  domainSlug: AtlasDomainSlug,
  directionId?: string,
): string {
  const pathname = pathnameForSection(nextSection);
  if (typeof window === 'undefined') {
    const params = new URLSearchParams();
    if (domainSlug !== DEFAULT_DOMAIN_SLUG) params.set('domain', domainSlug);
    if (nextSection === 'atlas' && directionId) params.set('direction', directionId);
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }
  const url = new URL(window.location.href);
  url.pathname = pathname;
  if (domainSlug === DEFAULT_DOMAIN_SLUG) {
    url.searchParams.delete('domain');
  } else {
    url.searchParams.set('domain', domainSlug);
  }
  if (nextSection === 'atlas' && directionId) {
    url.searchParams.set('direction', directionId);
  } else {
    url.searchParams.delete('direction');
  }
  return url.pathname + url.search + url.hash;
}

function readInitialDomainSlug(): AtlasDomainSlug {
  if (typeof window === 'undefined') return DEFAULT_DOMAIN_SLUG;
  const fromUrl = new URLSearchParams(window.location.search).get('domain');
  if (fromUrl) return resolveDomainSlug(fromUrl);
  try {
    const saved = window.localStorage.getItem(DOMAIN_STORAGE_KEY);
    if (saved) return resolveDomainSlug(saved);
  } catch {
    // ignore storage errors
  }
  return DEFAULT_DOMAIN_SLUG;
}

function loadAtlas(slug: AtlasDomainSlug): Promise<OpenAtlasData> {
  const existing = cachedAtlasByDomain.get(slug);
  if (existing) return Promise.resolve(existing);
  let pending = inflightAtlasByDomain.get(slug);
  if (!pending) {
    const assetUrl = `/atlas/${encodeURIComponent(slug)}.json`;
    const apiUrl =
      slug === DEFAULT_DOMAIN_SLUG
        ? '/api/atlas'
        : `/api/atlas?domain=${encodeURIComponent(slug)}`;
    pending = fetch(assetUrl)
      .then(async (r) => {
        if (r.ok) {
          const parsed: unknown = await r.json();
          if (isValidAtlasPayload(parsed)) return parsed;
        }
        return endpoint(apiUrl) as Promise<OpenAtlasData>;
      })
      .catch(() => endpoint(apiUrl) as Promise<OpenAtlasData>)
      .then((d: OpenAtlasData) => {
        if (!isValidAtlasPayload(d)) {
          throw new Error('Invalid atlas payload');
        }
        cachedAtlasByDomain.set(slug, d);
        return d;
      })
      .finally(() => {
        inflightAtlasByDomain.delete(slug);
      });
    inflightAtlasByDomain.set(slug, pending);
  }
  return pending;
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

function GitHubMark({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.1.73-.24.73-.53v-1.85c-3.03.66-3.67-1.45-3.67-1.45-.5-1.25-1.21-1.59-1.21-1.59-.99-.68.07-.66.07-.66 1.09.08 1.67 1.12 1.67 1.12.97 1.66 2.54 1.18 3.16.9.1-.7.38-1.18.69-1.45-2.42-.27-4.96-1.21-4.96-5.38 0-1.19.42-2.16 1.12-2.92-.11-.28-.49-1.38.11-2.88 0 0 .92-.29 3 1.12a10.4 10.4 0 0 1 5.46 0c2.08-1.41 3-1.12 3-1.12.6 1.5.22 2.6.11 2.88.7.76 1.12 1.73 1.12 2.92 0 4.18-2.55 5.1-4.98 5.37.39.34.74 1.01.74 2.04v3.02c0 .29.19.63.74.53A11 11 0 0 0 12 1.27z" />
    </svg>
  );
}

const navItems = [
  { id: 'atlas', href: '/', label: 'Landscape & Timeline', Icon: Compass },
  { id: 'papers', href: '/papers', label: 'Papers', Icon: BookOpen },
  { id: 'datasets', href: '/datasets', label: 'Datasets', Icon: Database },
  { id: 'benchmarks', href: '/benchmarks', label: 'Benchmarks', Icon: Layers3 },
] as const;

export function OpenShell({ section }: { section: OpenSection }) {
  const { locale, t, term, number: formatNumber } = useLocale();
  const isZh = locale === 'zh-CN';
  const [activeSection, setActiveSection] = useState<OpenSection>(section);
  const [requestedDirection, setRequestedDirection] = useState<{
    id: string;
    seq: number;
  } | null>(null);
  const directionSeqRef = useRef(0);
  const [domainSlug, setDomainSlugState] = useState<AtlasDomainSlug>(DEFAULT_DOMAIN_SLUG);
  const [hydratedDomain, setHydratedDomain] = useState(false);
  const [data, setData] = useState<OpenAtlasData | null>(
    () => cachedAtlasByDomain.get(DEFAULT_DOMAIN_SLUG) || null,
  );
  const [switchingDomain, setSwitchingDomain] = useState(false);
  const [engagement, setEngagement] = useState<EngagementState | null>(cachedEngagement);
  const [liking, setLiking] = useState(false);
  const [err, setErr] = useState('');
  const [paperId, setPaperId] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setActiveSection(section);
  }, [section]);

  useEffect(() => {
    const initial = readInitialDomainSlug();
    setDomainSlugState(initial);
    setHydratedDomain(true);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveSection(sectionFromPathname(window.location.pathname));
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('domain');
      setDomainSlugState(fromUrl ? resolveDomainSlug(fromUrl) : DEFAULT_DOMAIN_SLUG);
      const dir = params.get('direction');
      if (dir) {
        directionSeqRef.current += 1;
        setRequestedDirection({ id: dir, seq: directionSeqRef.current });
      }
      setPaperId('');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setSection = useCallback(
    (next: OpenSection, options?: { directionId?: string }) => {
      const directionId = options?.directionId;
      setActiveSection(next);
      setPaperId('');
      if (next === 'atlas' && directionId) {
        directionSeqRef.current += 1;
        setRequestedDirection({ id: directionId, seq: directionSeqRef.current });
      }
      try {
        const nextUrl = buildSectionUrl(next, domainSlug, directionId);
        const currentUrl =
          window.location.pathname + window.location.search + window.location.hash;
        if (nextUrl !== currentUrl) {
          window.history.pushState(null, '', nextUrl);
        }
      } catch {
        // Ignore history restrictions inside sandboxed iframes
      }
      if (typeof window !== 'undefined' && !directionId) {
        try {
          window.scrollTo({ top: 0, behavior: 'auto' });
        } catch {
          // ignore
        }
      }
    },
    [domainSlug],
  );

  const handleSectionLinkClick = (
    e: ReactMouseEvent<HTMLAnchorElement>,
    next: OpenSection,
    options?: { directionId?: string },
  ) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    setSection(next, options);
  };

  const setDomainSlug = (next: AtlasDomainSlug) => {
    const resolved = resolveDomainSlug(next);
    setDomainSlugState(resolved);
    setPaperId('');
    try {
      window.localStorage.setItem(DOMAIN_STORAGE_KEY, resolved);
    } catch {
      // ignore storage errors
    }
    try {
      const url = new URL(window.location.href);
      if (resolved === DEFAULT_DOMAIN_SLUG) {
        url.searchParams.delete('domain');
      } else {
        url.searchParams.set('domain', resolved);
      }
      url.searchParams.delete('direction');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch {
      // ignore history errors
    }
  };

  useEffect(() => {
    if (!hydratedDomain) return;
    let active = true;
    const cached = cachedAtlasByDomain.get(domainSlug);
    if (cached) {
      setData(cached);
      setSwitchingDomain(false);
    } else {
      setSwitchingDomain(true);
      loadAtlas(domainSlug).then(
        (d) => {
          if (active) {
            setData(d);
            setSwitchingDomain(false);
          }
        },
        (e: Error) => {
          if (active) {
            setErr(e.message);
            setSwitchingDomain(false);
          }
        },
      );
    }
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
  }, [domainSlug, hydratedDomain]);

  const toggleLike = async () => {
    if (liking) return;
    const prev = engagement;
    const desired: 'like' | 'unlike' | undefined = prev
      ? prev.liked
        ? 'unlike'
        : 'like'
      : undefined;

    // Optimistic instant UI feedback (0ms perceived latency)
    if (prev && desired) {
      const optimistic: EngagementState = {
        ...prev,
        liked: desired === 'like',
        likes: Math.max(0, prev.likes + (desired === 'like' ? 1 : -1)),
      };
      cachedEngagement = optimistic;
      setEngagement(optimistic);
    }

    setLiking(true);
    try {
      const res = await fetch('/api/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(desired ? { action: 'like', desired } : { action: 'like' }),
        cache: 'no-store',
      });
      if (res.ok) {
        const snap = (await res.json()) as EngagementState;
        cachedEngagement = snap;
        setEngagement(snap);
      } else if (prev) {
        cachedEngagement = prev;
        setEngagement(prev);
      }
    } catch {
      if (prev) {
        cachedEngagement = prev;
        setEngagement(prev);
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

  const activePaper = useMemo(() => {
    if (!data || !paperId || !Array.isArray(data.papers)) return null;
    return data.papers.find((p) => p.id === paperId) || null;
  }, [data, paperId]);

  const qLower = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!data) return { papers: [], datasets: [], directions: [] };
    const papers = Array.isArray(data.papers) ? data.papers : [];
    const directions = Array.isArray(data.directions) ? data.directions : [];
    const datasets = Array.isArray(data.datasets) ? data.datasets : [];
    if (!qLower) {
      return {
        papers: [...papers]
          .sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0))
          .slice(0, 8),
        datasets: [],
        directions: [],
      };
    }
    return {
      directions: directions
        .filter(
          (d) =>
            (d.name || '').toLowerCase().includes(qLower) ||
            term(d.name || '').toLowerCase().includes(qLower),
        )
        .slice(0, 4),
      datasets: datasets
        .filter((ds) =>
          [ds.name, ds.modality, ds.category]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(qLower),
        )
        .slice(0, 4),
      papers: papers
        .filter((p) =>
          [
            p.title,
            p.shortTitle,
            p.venue,
            p.venueAcronym,
            p.doi,
            ...(Array.isArray(p.authors) ? p.authors : []),
            ...(Array.isArray(p.keywords) ? p.keywords : []),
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

  const activeDomainEntry = getDomainEntry(domainSlug);
  const lastUpdated = data?.meta?.lastUpdated || ATLAS_UPDATE_META.lastUpdated;
  const domainQuery =
    domainSlug === DEFAULT_DOMAIN_SLUG
      ? ''
      : `?domain=${encodeURIComponent(domainSlug)}`;

  return (
    <div className="open-shell">
      <AmbientCanvas />
      <header className="open-header">
        <div className="open-header-inner">
          <div className="open-brand-group">
            <a
              href={'/' + domainQuery}
              className="open-brand-wrap"
              onClick={(e) => handleSectionLinkClick(e, 'atlas')}
            >
              <Brand />
            </a>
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
              const isActive = activeSection === id;
              const count =
                id === 'papers'
                  ? data?.papers?.length
                  : id === 'datasets'
                    ? data?.datasets?.length
                    : id === 'benchmarks'
                      ? data?.benchmarks?.length
                      : undefined;
              return (
                <a
                  key={id}
                  href={href + domainQuery}
                  className={'open-nav-item ' + (isActive ? 'active' : '')}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => handleSectionLinkClick(e, id)}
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
                </a>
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
              href={`/api/export?format=bibtex&domain=${encodeURIComponent(domainSlug)}`}
              download
              title={t('Download full BibTeX bibliography')}
            >
              <Download size={14} />
              <span>BibTeX</span>
            </a>
            <a
              className="btn open-github-btn"
              href={ATLAS_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="github-link"
              aria-label={t('View source on GitHub')}
              title={`${t('View source on GitHub')} · ${ATLAS_REPO_SLUG}`}
            >
              <GitHubMark size={15} />
              <span>GitHub</span>
            </a>
            <LanguageSwitch />
          </div>
        </div>
      </header>

      <main className="open-main">
        {data ? (
          <OpenAtlasContext.Provider
            value={{
              data,
              section: activeSection,
              setSection,
              requestedDirection,
              domainSlug,
              setDomainSlug,
              switchingDomain,
              openPaper: setPaperId,
              engagement,
              toggleLike,
              liking,
            }}
          >
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
            >
              <SectionErrorBoundary resetKey={`${activeSection}:${domainSlug}`}>
                {activeSection === 'atlas' ? (
                  <UnifiedAtlas />
                ) : activeSection === 'papers' ? (
                  <OpenPapers />
                ) : (
                  <OpenExplorer kind={activeSection} />
                )}
              </SectionErrorBoundary>
            </motion.div>

            {activePaper && (
              <SectionErrorBoundary resetKey={activePaper.id}>
                <OpenPaperDrawer
                  data={data}
                  paper={activePaper}
                  close={() => setPaperId('')}
                  onPaper={setPaperId}
                />
              </SectionErrorBoundary>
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
          <strong>{t('Research Atlas')}</strong> ·{' '}
          {isZh ? activeDomainEntry.nameZh : activeDomainEntry.name}
          <em className="open-footer-update">
            <CalendarClock size={12} />
            {t('Last updated {date} · Updated monthly', { date: lastUpdated })}
          </em>
          <a
            className="open-footer-github"
            href={ATLAS_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={t('View source on GitHub')}
          >
            <GitHubMark size={13} />
            <span>{ATLAS_REPO_SLUG}</span>
          </a>
        </span>
        <div className="open-footer-right">
          {engagement && (
            <div className="engage-bar engage-bar-compact" aria-label={t('Community stats')}>
              <span
                className="engage-stat"
                title={t('Unique visitors (permanently recorded without duplicates)')}
              >
                <Users size={15} />
                <span>{t('Visitors')}</span>
                <b>{formatNumber(engagement.visitors)}</b>
              </span>
              <span
                className="engage-stat engage-stat-visits"
                title={t('Total visits (permanently recorded)')}
              >
                <Eye size={15} />
                <span>{t('Visits')}</span>
                <b>{formatNumber(engagement.visits ?? engagement.visitors)}</b>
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
                    papers: formatNumber(data.papers?.length || 0),
                    institutions: formatNumber(data.meta?.institutionCount || 0),
                    relations: formatNumber(data.relations?.length || 0),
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
              placeholder={t(activeDomainEntry.searchPlaceholder)}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="search-list">
            {searchResults.directions.map((d) => (
              <a
                key={'dir-' + d.id}
                href={
                  '/?' +
                  new URLSearchParams({
                    ...(domainSlug !== DEFAULT_DOMAIN_SLUG ? { domain: domainSlug } : {}),
                    direction: d.id,
                  }).toString()
                }
                className="cmd-row-link"
                onClick={(e) => {
                  setSearchOpen(false);
                  handleSectionLinkClick(e, 'atlas', { directionId: d.id });
                }}
              >
                <GitBranch size={15} />
                <span>{term(d.name)}</span>
                <small className="cmd-tag">{t('Direction')}</small>
              </a>
            ))}
            {searchResults.datasets.map((ds) => (
              <a
                key={'ds-' + ds.id}
                href={'/datasets' + domainQuery}
                className="cmd-row-link"
                onClick={(e) => {
                  setSearchOpen(false);
                  handleSectionLinkClick(e, 'datasets');
                }}
              >
                <Database size={15} />
                <span>{ds.name}</span>
                <small className="cmd-tag">{t('Dataset')}</small>
              </a>
            ))}
            {searchResults.papers.map((p) => {
              const authors = Array.isArray(p.authors) ? p.authors : [];
              return (
                <button
                  key={p.id}
                  type="button"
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
                      {authors.slice(0, 2).join(', ')}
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
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
