'use client';

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Plus, Upload } from 'lucide-react';
import { VisualizationLoading } from '@/components/shared/UI';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';
import { useWorkspace } from './context';
import { screenNames } from '@/lib/navigation';
import { useLocale } from '@/components/shared/Language';

const Dashboard = dynamic(() => import('@/components/dashboard/Dashboard'));
const AtlasViz = dynamic(() => import('@/components/viz/AtlasViz'), {
  ssr: false,
  loading: () => <VisualizationLoading />,
});
const Library = dynamic(() => import('@/components/papers/Library'));
const Explorer = dynamic(() => import('@/components/datasets/Explorer'));
const Insights = dynamic(() => import('@/components/insights/Insights'));
const Desk = dynamic(() => import('@/components/workspace/Desk'));
const Settings = dynamic(() => import('@/components/workspace/Settings'));
const Publish = dynamic(() => import('@/components/workspace/Publish'));

const desc: Record<string, string> = {
  dashboard: 'An overview of your literature, research directions and connections.',
  landscape: 'Explore research directions and their shared literature.',
  timeline: 'Trace publications across research directions and method families.',
  graph: 'Inspect paper relationships and the evidence behind each connection.',
  papers: 'Search, organize and annotate the literature in this atlas.',
  datasets: 'Explore data sources, annotations and the papers that use them.',
  benchmarks: 'Compare documented tasks, evaluation protocols and metrics.',
  insights: 'Explore patterns and gaps in the indexed literature.',
  ideas: 'Keep your reading notes, research questions and experiments together.',
  settings: 'Manage research domains, direction hierarchies, methods and tags.',
  publishing: 'Choose the records that visitors can explore in a published atlas.',
};

export function Screen({ section: s }: { section: string }) {
  const { t } = useLocale();
  const { data: d, paper, edit, importPapers, switchDomain } = useWorkspace();

  return (
    <motion.div
      key={s}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
    >
      <header className="page-head">
        <div>
          <h1>{t(s === 'dashboard' ? 'Research overview' : screenNames[s])}</h1>
          <p>{t(desc[s])}</p>
        </div>
        <div className="actions">
          {['dashboard', 'papers'].includes(s) && (
            <>
              <button className="btn" onClick={importPapers}>
                <Upload size={15} />
                {t('Import')}
              </button>
              <button className="btn primary" onClick={() => edit('papers')}>
                <Plus size={16} />
                {t('Add paper')}
              </button>
            </>
          )}
          {s === 'datasets' && (
            <button className="btn primary" onClick={() => edit('datasets')}>
              <Plus size={16} />
              {t('Add dataset')}
            </button>
          )}
          {s === 'benchmarks' && (
            <button className="btn primary" onClick={() => edit('benchmarks')}>
              <Plus size={16} />
              {t('Add benchmark')}
            </button>
          )}
        </div>
      </header>
      {s === 'dashboard' ? (
        <Dashboard />
      ) : s === 'landscape' || s === 'timeline' || s === 'graph' ? (
        <AtlasViz
          kind={s}
          data={d}
          onPaper={paper}
          onDomainChange={switchDomain}
        />
      ) : s === 'papers' ? (
        <Library />
      ) : s === 'datasets' || s === 'benchmarks' ? (
        <Explorer kind={s} />
      ) : s === 'insights' ? (
        <Insights />
      ) : s === 'ideas' ? (
        <Desk />
      ) : s === 'settings' ? (
        <Settings />
      ) : (
        <Publish />
      )}
    </motion.div>
  );
}
