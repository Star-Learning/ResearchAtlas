'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  Compass,
  Database,
  FileClock,
  Globe2,
  LayoutDashboard,
  Library,
  LockKeyhole,
  LogOut,
  Menu,
  Network,
  Search,
  Settings2,
  Shapes,
  PanelTop,
  Layers3,
  Check,
  GitBranch,
} from 'lucide-react';
import { AtlasData, Entity } from '@/lib/types';
import { endpoint } from '@/lib/ui';
import { screenNames } from '@/lib/navigation';
import { Brand } from '@/components/shared/Brand';
import { LanguageSwitch, useLocale } from '@/components/shared/Language';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '@/components/shared/Motion';
import { WorkspaceContext, Values } from './context';
import { Modal } from '@/components/ui/dialog';
import dynamic from 'next/dynamic';

const Editor = dynamic(() => import('@/components/workspace/Editor'));
const PaperDetail = dynamic(() => import('@/components/papers/Detail'));
const Importer = dynamic(() => import('@/components/papers/Importer'));

const sections = [
  {
    title: 'Explore',
    items: [
      ['dashboard', 'Overview', LayoutDashboard],
      ['landscape', 'Research landscape', Compass],
      ['timeline', 'Research timeline', FileClock],
      ['graph', 'Knowledge graph', Network],
      ['insights', 'Research insights', ChartNoAxesCombined],
    ],
  },
  {
    title: 'Library',
    items: [
      ['papers', 'Papers', BookOpen],
      ['datasets', 'Datasets', Database],
      ['benchmarks', 'Benchmarks', Layers3],
    ],
  },
  {
    title: 'Workspace',
    items: [
      ['ideas', 'Notes & ideas', Library],
      ['publishing', 'Public atlas', Globe2],
      ['settings', 'Settings', Settings2],
    ],
  },
] as const;

export function Shell({
  user,
  children,
}: {
  user: { name: string; email: string };
  children: React.ReactNode;
}) {
  const { t, term } = useLocale();
  const path = usePathname();
  const router = useRouter();
  const section = path.split('/')[1];

  const [data, setData] = useState<AtlasData | null>(null);
  const [domain, setDomain] = useState('');
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState('');
  const [editState, setEditState] = useState<{
    entity: Entity;
    id?: string;
    initial?: Values;
  } | null>(null);
  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState('');
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    const ticket = ++generation.current;
    try {
      const atlas = await endpoint(
        '/api/atlas' + (domain ? '?domainId=' + encodeURIComponent(domain) : ''),
      );
      if (ticket === generation.current) {
        setData(atlas);
        setErr('');
      }
    } catch (error) {
      if (ticket !== generation.current) return;
      const { message, status } = error as Error & { status?: number };
      if (domain && status === 404) {
        localStorage.removeItem('atlas-domain');
        setDomain('');
        return;
      }
      setErr(message);
    }
  }, [domain]);

  useEffect(() => {
    setDomain(localStorage.getItem('atlas-domain') || '');
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) void refresh();
    window.addEventListener('atlas:refresh', refresh);
    return () => window.removeEventListener('atlas:refresh', refresh);
  }, [refresh, ready]);

  useEffect(() => {
    setMenu(false);
    setDrawer('');
    setEditState(null);
    setImporting(false);
  }, [path]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  useEffect(() => {
    if (!msg) return;
    const timer = setTimeout(() => setMsg(''), 4200);
    return () => clearTimeout(timer);
  }, [msg]);

  const switchDomain = (id: string) => {
    if (id === domain) {
      void refresh();
      return;
    }
    generation.current++;
    if (id) localStorage.setItem('atlas-domain', id);
    else localStorage.removeItem('atlas-domain');
    setDomain(id);
    setData(null);
    setErr('');
    setDrawer('');
    setEditState(null);
  };

  const active = data?.domains.find((d) => d.id === data.domainId);
  const paper = data?.papers.find((p) => p.id === drawer);
  const go = (id: string) => {
    setSearch(false);
    setQuery('');
    router.push('/' + id);
  };

  const qLower = query.trim().toLowerCase();
  const matchedDirections =
    qLower && data
      ? data.directions
          .filter(
            (d) =>
              d.name.toLowerCase().includes(qLower) ||
              term(d.name).toLowerCase().includes(qLower),
          )
          .slice(0, 5)
      : [];
  const matchedDatasets =
    qLower && data
      ? data.datasets
          .filter((ds) =>
            [ds.name, ds.modality, ds.category].join(' ').toLowerCase().includes(qLower),
          )
          .slice(0, 4)
      : [];
  const matchedPapers =
    data?.papers
      .filter((p) =>
        [p.title, p.shortTitle, ...p.authors, p.doi, p.venue, ...(p.keywords || [])]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(qLower),
      )
      .slice(0, 10) || [];

  return (
    <div className="shell">
      {menu && (
        <button
          className="mobile-scrim"
          onClick={() => setMenu(false)}
          aria-label={t('Close navigation')}
        />
      )}
      <aside className={'sidebar ' + (menu ? 'shown' : '')}>
        <Link href="/dashboard" className="brand-link">
          <Brand />
        </Link>
        <div className="domain-picker">
          <span className="domain-icon">
            <Shapes size={17} />
          </span>
          <div>
            <small>{t('Current atlas')}</small>
            <b>{active ? term(active.name) : t('Research workspace')}</b>
          </div>
          <ChevronDown size={13} />
          <select
            aria-label={t('Select research domain')}
            value={data?.domainId || ''}
            onChange={(e) => switchDomain(e.target.value)}
          >
            {data?.domains.map((d) => (
              <option key={d.id} value={d.id}>
                {term(d.name)}
              </option>
            ))}
          </select>
        </div>

        <nav>
          {sections.map((group) => (
            <div key={group.title} className="nav-group">
              <div className="nav-label">{t(group.title)}</div>
              {group.items.map(([id, label, Icon]) => {
                const isActive = section === id;
                const badgeCount =
                  id === 'papers'
                    ? data?.papers.length
                    : id === 'datasets'
                      ? data?.datasets.length
                      : id === 'ideas'
                        ? data
                          ? data.notes.length + data.ideas.length
                          : undefined
                        : undefined;
                return (
                  <Link
                    key={id}
                    prefetch={false}
                    className={'nav-item ' + (isActive ? 'active' : '')}
                    href={'/' + id}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        className="nav-active-bg"
                        transition={SPRING_SNAPPY}
                      />
                    )}
                    <span className="nav-item-inner">
                      <Icon size={16} />
                      <span>{t(label)}</span>
                      {typeof badgeCount === 'number' && badgeCount > 0 && !isActive && (
                        <em className="nav-badge">{badgeCount}</em>
                      )}
                      {isActive && <i className="nav-pulse" />}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="profile">
          <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{user.name}</strong>
            <small>{t('Workspace owner')}</small>
          </div>
          <button
            className="icon-btn"
            title={t('Sign out')}
            aria-label={t('Sign out')}
            onClick={async () => {
              const r = await fetch('/api/auth', { method: 'DELETE' });
              if (r.ok) location.assign('/login');
              else setMsg('Sign out failed. Try again.');
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            aria-label={t('Open navigation')}
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <div className="crumb">
            <PanelTop size={15} />
            <span>{t('Workspace')}</span>
            <ChevronRight size={12} />
            <b>{t(screenNames[section] ?? 'Workspace')}</b>
          </div>
          <button
            aria-label={t('Search atlas')}
            className="search-trigger"
            onClick={() => {
              setQuery('');
              setSearch(true);
            }}
          >
            <Search size={14} />
            <span>{t('Search atlas')}</span>
            <kbd>Ctrl K</kbd>
          </button>
          <span className="private-chip">
            <LockKeyhole size={12} /> {t('Private')}
          </span>
          <LanguageSwitch />
        </header>

        <main className="content">
          {data ? (
            <WorkspaceContext.Provider
              value={{
                data,
                edit: (entity, id, initial) => setEditState({ entity, id, initial }),
                paper: setDrawer,
                refresh,
                message: setMsg,
                importPapers: () => setImporting(true),
                switchDomain,
              }}
            >
              {children}
              {paper && !editState && (
                <PaperDetail
                  data={data}
                  item={paper}
                  close={() => setDrawer('')}
                  edit={() => setEditState({ entity: 'papers', id: paper.id })}
                  onPaper={setDrawer}
                />
              )}
              {editState && (
                <Editor {...editState} close={() => setEditState(null)} />
              )}
              {importing && <Importer close={() => setImporting(false)} />}
            </WorkspaceContext.Provider>
          ) : (
            <div className="loading" role="status">
              <div className="loading-orb" aria-hidden="true" />
              <span>{t(err || 'Loading your research atlas…')}</span>
              {err && (
                <button className="btn" onClick={refresh}>
                  {t('Retry')}
                </button>
              )}
            </div>
          )}
        </main>
      </div>

      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg}
            role="status"
            className="toast"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          >
            <Check size={16} />
            <span>{t(msg)}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {search && (
        <Modal title={t('Search atlas')} close={() => setSearch(false)}>
          <div className="cmd-input-wrap">
            <Search size={15} />
            <input
              aria-label={t('Search pages and papers')}
              autoFocus
              placeholder={t('Search pages, titles, authors or DOI…')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="search-list">
            {Object.entries(screenNames)
              .filter(([, n]) =>
                [n, t(n)].some((label) =>
                  label.toLowerCase().includes(qLower),
                ),
              )
              .map(([k, n]) => (
                <button key={k} onClick={() => go(k)}>
                  <Compass size={15} />
                  <span>{t(n)}</span>
                  <small className="cmd-tag">{t('Navigate')}</small>
                </button>
              ))}
            {matchedDirections.map((d) => (
              <button key={'dir-' + d.id} onClick={() => go('landscape')}>
                <GitBranch size={15} />
                <span>{term(d.name)}</span>
                <small className="cmd-tag">{t('Direction')}</small>
              </button>
            ))}
            {matchedDatasets.map((ds) => (
              <button key={'ds-' + ds.id} onClick={() => go('datasets')}>
                <Database size={15} />
                <span>{ds.name}</span>
                <small className="cmd-tag">{t('Dataset')}</small>
              </button>
            ))}
            {matchedPapers.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setSearch(false);
                  setDrawer(p.id);
                }}
              >
                <BookOpen size={15} />
                <span className="cmd-paper-title">
                  <strong>{p.shortTitle ? `${p.shortTitle} · ` : ''}{p.title}</strong>
                  <small>
                    {p.authors.slice(0, 2).join(', ')}
                    {p.publicationYear ? ` · ${p.publicationYear}` : ''}
                    {p.citationCount ? ` · ${p.citationCount.toLocaleString()} cit.` : ''}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
