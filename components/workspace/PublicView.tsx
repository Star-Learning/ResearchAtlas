'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  Globe2,
  Compass,
  CalendarRange,
  Network,
  BookOpen,
  Download,
} from 'lucide-react';
import { AtlasData } from '@/lib/types';
import { Brand } from '@/components/shared/Brand';
import { Hero, PaperRows } from '@/components/dashboard/Dashboard';
import { Searchbox, VisualizationLoading } from '@/components/shared/UI';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';
import { LanguageSwitch, useLocale } from '@/components/shared/Language';
import Detail from '@/components/papers/Detail';
import { WorkspaceContext } from '@/components/layout/context';

const AtlasViz = dynamic(() => import('@/components/viz/AtlasViz'), {
  ssr: false,
  loading: () => <VisualizationLoading />,
});

export default function PublicView({
  data: d,
  preview = false,
}: {
  data: AtlasData;
  preview?: boolean;
}) {
  const { t, term, number: formatNumber } = useLocale();
  const [tab, setTab] = useState<'papers' | 'timeline' | 'graph' | 'landscape'>(
    'papers',
  );
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'newest' | 'citations'>('newest');
  const [id, setId] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!preview) setId(new URLSearchParams(location.search).get('paper') || '');
  }, [preview]);

  const select = (v: string) => {
    setId(v);
    if (!preview) {
      const url = new URL(location.href);
      if (v) url.searchParams.set('paper', v);
      else url.searchParams.delete('paper');
      history.replaceState(null, '', url);
    }
  };

  const row = d.papers.find((p) => p.id === id);
  const list = d.papers
    .filter((p) =>
      [p.title, p.shortTitle, ...p.authors, p.doi, p.venue, ...(p.keywords || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'citations'
        ? (b.citationCount || 0) - (a.citationCount || 0) ||
          (b.publicationYear || 0) - (a.publicationYear || 0)
        : (b.publicationYear || 0) - (a.publicationYear || 0) ||
          a.title.localeCompare(b.title),
    );

  const totalCitations = d.papers.reduce(
    (sum, p) => sum + (p.citationCount || 0),
    0,
  );

  return (
    <WorkspaceContext.Provider value={null}>
      <div className={preview ? 'public-preview' : 'public-atlas'}>
        {!preview && (
          <header className="public-top">
            <Brand />
            <div className="public-controls">
              <span className="public-mode">
                <Globe2 size={14} /> {t('Public atlas')}
              </span>
              <LanguageSwitch />
            </div>
          </header>
        )}

        <main>
          <Hero data={d} publicMode />
          {d.name && d.name !== d.domains[0]?.name && <h1>{term(d.name)}</h1>}

          <div className="public-stats">
            <div className="public-stat">
              <small>{t('Papers')}</small>
              <strong>{formatNumber(d.papers.length)}</strong>
            </div>
            <div className="public-stat">
              <small>{t('Research directions')}</small>
              <strong>{formatNumber(d.directions.length)}</strong>
            </div>
            <div className="public-stat">
              <small>{t('Verified relations')}</small>
              <strong>{formatNumber(d.relations.length)}</strong>
            </div>
            <div className="public-stat">
              <small>{t('Citations')}</small>
              <strong>{formatNumber(totalCitations)}</strong>
            </div>
          </div>

          <div className="public-nav">
            {(
              [
                { k: 'papers', label: 'Papers', Icon: BookOpen },
                { k: 'landscape', label: 'Landscape', Icon: Compass },
                { k: 'timeline', label: 'Timeline', Icon: CalendarRange },
                { k: 'graph', label: 'Knowledge graph', Icon: Network },
              ] as const
            ).map(({ k, label, Icon }) => (
              <button
                key={k}
                aria-pressed={tab === k}
                onClick={() => setTab(k)}
              >
                <Icon size={16} />
                {t(label)}
              </button>
            ))}
            <small>{t('Edition {version}', { version: d.version ?? 1 })}</small>
          </div>

          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          >
            {tab === 'papers' ? (
              <section className="panel">
                <div className="panel-head">
                  <h2>{t('Published literature')}</h2>
                  {!preview && (
                    <a
                      className="btn"
                      download
                      href={
                        '/api/public/' +
                        d.slug +
                        '?format=bibtex&q=' +
                        encodeURIComponent(q)
                      }
                    >
                      <Download size={14} />
                      BibTeX
                    </a>
                  )}
                </div>
                <div className="tools">
                  <Searchbox
                    value={q}
                    onChange={(v) => {
                      setQ(v);
                      setPage(1);
                    }}
                    placeholder={t('Search published papers')}
                  />
                  <select
                    aria-label={t('Sort papers')}
                    value={sort}
                    onChange={(e) =>
                      setSort(e.target.value as 'newest' | 'citations')
                    }
                  >
                    <option value="newest">{t('Newest')}</option>
                    <option value="citations">{t('Most cited')}</option>
                  </select>
                </div>
                <PaperRows
                  papers={list.slice((page - 1) * 20, page * 20)}
                  onPaper={select}
                />
                <div className="pagination">
                  <span>
                    {t('{count} papers', { count: formatNumber(list.length) })}
                  </span>
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    {t('Previous')}
                  </button>
                  <button
                    disabled={page * 20 >= list.length}
                    onClick={() => setPage(page + 1)}
                  >
                    {t('Next')}
                  </button>
                </div>
              </section>
            ) : (
              <AtlasViz kind={tab} data={d} onPaper={select} publicMode />
            )}
          </motion.div>
        </main>

        {row && (
          <Detail data={d} item={row} close={() => select('')} onPaper={select} />
        )}
      </div>
    </WorkspaceContext.Provider>
  );
}
