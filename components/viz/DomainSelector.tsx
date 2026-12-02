'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarClock,
  Check,
  ChevronDown,
  Compass,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import { ATLAS_DOMAINS, ATLAS_UPDATE_META, type AtlasDomainEntry } from '@/lib/domains';
import { useLocale } from '@/components/shared/Language';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';

interface DomainSelectorProps {
  paperCount: number;
  datasetCount: number;
  benchmarkCount: number;
  institutionCount: number;
  lastUpdated: string;
}

export function DomainSelector({
  paperCount,
  datasetCount,
  benchmarkCount,
  institutionCount,
  lastUpdated,
}: DomainSelectorProps) {
  const { locale, t, number: formatNumber } = useLocale();
  const isZh = locale === 'zh-CN';
  const [open, setOpen] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(ATLAS_DOMAINS[0].slug);
  const [plannedNotice, setPlannedNotice] = useState<AtlasDomainEntry | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  const activeDomain =
    ATLAS_DOMAINS.find((d) => d.slug === selectedSlug) || ATLAS_DOMAINS[0];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (hostRef.current && !hostRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="domain-selector-host" ref={hostRef}>
      <div className="domain-selector-eyebrow">
        <span className="eyeline">
          <span className="tiny-square" />
          {t('RESEARCH DOMAIN SELECTOR · OPEN SCIENTIFIC ATLAS')}
        </span>
        <span className="hero-update-badge">
          <Sparkles size={11} color="#38bdf8" />
          <strong>2015–2026</strong>
          <span>· {t('CCF-A & CAS Q1 · Verified OpenAlex / Crossref')}</span>
        </span>
      </div>

      {/* Large Tactile Domain Selector Box */}
      <button
        type="button"
        className={'domain-selector-trigger ' + (open ? 'is-open' : '')}
        aria-expanded={open}
        aria-haspopup="listbox"
        data-testid="domain-selector-btn"
        onClick={() => {
          setOpen((v) => !v);
          setPlannedNotice(null);
        }}
      >
        <span
          className="domain-trigger-orb"
          style={{
            background: `radial-gradient(circle at 35% 35%, ${activeDomain.accent}, rgba(14,165,233,0.22))`,
            boxShadow: `0 0 22px ${activeDomain.accent}55`,
          }}
        >
          <Compass size={20} color="#f8fafc" />
        </span>

        <span className="domain-trigger-copy">
          <span className="domain-trigger-kicker">
            <span>{isZh ? activeDomain.categoryZh : activeDomain.category}</span>
            <em className="domain-live-tag">{t('Active corpus')}</em>
            <em className="domain-slot-tag">
              {t('{active} live · {planned} planned domains', {
                active: ATLAS_DOMAINS.filter((d) => d.status === 'active').length,
                planned: ATLAS_DOMAINS.filter((d) => d.status === 'planned').length,
              })}
            </em>
          </span>
          <strong className="domain-trigger-title">
            {isZh ? activeDomain.nameZh : activeDomain.name}
          </strong>
          <small className="domain-trigger-desc">
            {isZh ? activeDomain.taglineZh : activeDomain.tagline}
          </small>
        </span>

        <span className="domain-trigger-caret" aria-hidden="true">
          <span>{t('Switch domain')}</span>
          <ChevronDown size={18} />
        </span>
      </button>

      {/* Expandable Multi-Domain Picker Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="domain-selector-popover"
            role="listbox"
            aria-label={t('Select research domain')}
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          >
            <div className="domain-popover-head">
              <div>
                <strong>{t('Select research domain')}</strong>
                <p>
                  {t(
                    'Each domain packages verified CCF-A & CAS Q1 papers, citation lineage, institutional analytics, datasets, and benchmarks — refreshed monthly.',
                  )}
                </p>
              </div>
              <span className="domain-popover-cycle">
                <CalendarClock size={12} />
                {t('Next sync: {date}', {
                  date: ATLAS_UPDATE_META.nextScheduledUpdate,
                })}
              </span>
            </div>

            <div className="domain-grid">
              {ATLAS_DOMAINS.map((item) => {
                const isActive = item.status === 'active';
                const isSelected = item.slug === selectedSlug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={
                      'domain-card-opt ' +
                      (isSelected ? 'is-selected ' : '') +
                      (!isActive ? 'is-planned' : '')
                    }
                    onClick={() => {
                      if (isActive) {
                        setSelectedSlug(item.slug);
                        setPlannedNotice(null);
                        setOpen(false);
                      } else {
                        setPlannedNotice(item);
                      }
                    }}
                  >
                    <div className="domain-card-top">
                      <span
                        className="domain-card-dot"
                        style={{
                          background: item.accent,
                          boxShadow: isActive ? `0 0 10px ${item.accent}` : 'none',
                        }}
                      />
                      <span className="domain-card-cat">
                        {isZh ? item.categoryZh : item.category}
                      </span>
                      {isActive ? (
                        <span className="domain-status-pill live">
                          <Check size={11} /> {t('Live')}
                        </span>
                      ) : (
                        <span className="domain-status-pill planned">
                          <Clock size={10} /> {t('Upcoming')}
                        </span>
                      )}
                    </div>

                    <strong>{isZh ? item.nameZh : item.name}</strong>
                    <p>{isZh ? item.taglineZh : item.tagline}</p>

                    {isActive ? (
                      <div className="domain-card-stats">
                        <span>{formatNumber(paperCount)} {t('Papers')}</span>
                        <span>{formatNumber(institutionCount)} {t('Institutions')}</span>
                        <span>{formatNumber(datasetCount)} {t('Datasets')}</span>
                        <span>{formatNumber(benchmarkCount)} {t('Benchmarks')}</span>
                      </div>
                    ) : (
                      <div className="domain-card-stats muted">
                        <Layers size={11} />
                        <span>{t('Modular slot ready · awaiting verified corpus harvest')}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {plannedNotice && (
              <div className="domain-planned-banner">
                <Sparkles size={14} color="#38bdf8" />
                <span>
                  {t(
                    '"{name}" is scheduled as an upcoming domain module. To avoid fabricated data, only OpenAlex/Crossref-verified corpora are enabled.',
                    {
                      name: isZh ? plannedNotice.nameZh : plannedNotice.name,
                    },
                  )}
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
