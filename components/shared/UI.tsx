'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { Check, Copy, Inbox, Search } from 'lucide-react';
import { useLocale } from './Language';
import type { Paper } from '@/lib/types';

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Inbox size={22} />
      </div>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Panel({
  title,
  sub,
  action,
  children,
  className = '',
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={'panel ' + className}>
      <header className="panel-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Searchbox({
  value,
  onChange,
  placeholder = 'Search records',
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
}) {
  const { t } = useLocale();
  const label = t(placeholder);
  return (
    <label className="searchbox">
      <Search size={15} />
      <input
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function VisualizationLoading({ className = 'loading' }: { className?: string }) {
  const { t } = useLocale();
  return (
    <div className={className} role="status">
      <div className="loading-orb" aria-hidden="true" />
      <span>{t('Loading visualization…')}</span>
    </div>
  );
}

export function Dot({ color }: { color: string }) {
  return <i className="dot" style={{ background: color }} />;
}

export function formatBibtex(paper: Paper): string {
  const authors = Array.isArray(paper.authors) ? paper.authors : [];
  const firstAuthor = (authors[0] || 'unknown')
    .split(/\s+/)
    .at(-1)!
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
  const key = `${firstAuthor}${paper.publicationYear || ''}${(paper.shortTitle || paper.title || 'paper')
    .split(/\W+/)[0]
    ?.toLowerCase() || ''}`;
  const isJournal = paper.paperType === 'journal-article';
  const lines = [
    `@${isJournal ? 'article' : 'inproceedings'}{${key},`,
    `  title     = {${paper.title || ''}},`,
    authors.length ? `  author    = {${authors.join(' and ')}},` : null,
    paper.venue ? `  ${isJournal ? 'journal' : 'booktitle'} = {${paper.venue}},` : null,
    paper.publicationYear ? `  year      = {${paper.publicationYear}},` : null,
    paper.doi ? `  doi       = {${paper.doi}},` : null,
    paper.url ? `  url       = {${paper.url}},` : null,
    '}',
  ].filter(Boolean);
  return lines.join('\n');
}

export function formatApa(paper: Paper): string {
  const authorList = Array.isArray(paper.authors) ? paper.authors : [];
  const authors =
    authorList.length > 3
      ? `${authorList.slice(0, 3).join(', ')}, et al.`
      : authorList.join(', ');
  const year = paper.publicationYear ? `(${paper.publicationYear}).` : '';
  const venue = paper.venue ? ` ${paper.venue}.` : '';
  const doi = paper.doi ? ` https://doi.org/${paper.doi}` : paper.url ? ` ${paper.url}` : '';
  return `${authors} ${year} ${paper.title || ''}.${venue}${doi}`.replace(/\s+/g, ' ').trim();
}

export function CopyButton({
  text,
  label,
  copiedLabel = 'Copied',
  compact = false,
  className = '',
}: {
  text: string;
  label: string;
  copiedLabel?: string;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* Clipboard unavailable */
    }
  };

  return (
    <button
      type="button"
      className={`${compact ? 'res-btn' : 'btn'} ${copied ? 'copied' : ''} ${className}`}
      onClick={handleCopy}
      title={t(label)}
      aria-label={t(label)}
    >
      {copied ? <Check size={compact ? 13 : 14} /> : <Copy size={compact ? 13 : 14} />}
      {!compact && <span>{copied ? t(copiedLabel) : t(label)}</span>}
    </button>
  );
}
