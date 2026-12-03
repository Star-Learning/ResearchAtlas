'use client';

import { BookOpen, Code2, Quote } from 'lucide-react';
import { Empty } from '@/components/shared/UI';
import { useLocale } from '@/components/shared/Language';
import type { Paper } from '@/lib/types';

export function PaperRows({
  papers,
  onPaper,
}: {
  papers: Paper[];
  onPaper: (id: string) => void;
}) {
  const { t, number: formatNumber } = useLocale();
  const list = Array.isArray(papers) ? papers : [];

  return list.length ? (
    <div className="paper-rows">
      {list.map((p) => {
        const authors = Array.isArray(p.authors) ? p.authors : [];
        return (
          <button key={p.id} type="button" onClick={() => onPaper(p.id)}>
            <span className="paper-glyph">
              <BookOpen size={16} />
            </span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <strong>{p.title}</strong>
              <small>
                {authors.slice(0, 2).join(', ')}
                {authors.length > 2 ? ' et al.' : ''}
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
        );
      })}
    </div>
  ) : (
    <Empty title={t('No papers in this selection')} />
  );
}
