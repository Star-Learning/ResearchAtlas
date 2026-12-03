'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Box,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  CloudRain,
  Compass,
  Crosshair,
  GitCompare,
  Layers,
  MapPin,
  Radar,
  Sparkles,
  Sprout,
  Thermometer,
  Video,
  Wand2,
} from 'lucide-react';
import {
  ATLAS_DOMAINS,
  ATLAS_UPDATE_META,
  type AtlasDomainEntry,
  type AtlasDomainSlug,
} from '@/lib/domains';
import type { DomainCorpusSummary } from '@/lib/open-atlas';
import { useLocale } from '@/components/shared/Language';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';

interface DomainSelectorProps {
  activeSlug: AtlasDomainSlug;
  onSelectDomain: (slug: AtlasDomainSlug) => void;
  domainSummaries?: Record<string, DomainCorpusSummary>;
  switching?: boolean;
  paperCount: number;
  datasetCount: number;
  benchmarkCount: number;
  institutionCount: number;
  lastUpdated: string;
}

function DomainIcon({ icon }: { icon: AtlasDomainEntry['icon'] }) {
  switch (icon) {
    case 'detection':
      return <Crosshair size={20} color="#f8fafc" />;
    case 'change':
      return <GitCompare size={20} color="#f8fafc" />;
    case 'vlm':
      return <Sparkles size={20} color="#f8fafc" />;
    case 'hyperspectral':
      return <Layers size={20} color="#f8fafc" />;
    case 'restoration':
      return <Wand2 size={20} color="#f8fafc" />;
    case 'lidar':
      return <Box size={20} color="#f8fafc" />;
    case 'sar':
      return <Radar size={20} color="#f8fafc" />;
    case 'geoloc':
      return <MapPin size={20} color="#f8fafc" />;
    case 'sits':
      return <Sprout size={20} color="#f8fafc" />;
    case 'quantitative':
      return <Thermometer size={20} color="#f8fafc" />;
    case 'tracking':
      return <Video size={20} color="#f8fafc" />;
    case 'weather':
      return <CloudRain size={20} color="#f8fafc" />;
    case 'timeseries':
      return <Activity size={20} color="#f8fafc" />;
    default:
      return <Compass size={20} color="#f8fafc" />;
  }
}

export function DomainSelector({
  activeSlug,
  onSelectDomain,
  domainSummaries,
  switching,
  paperCount,
  datasetCount,
  benchmarkCount,
  institutionCount,
}: DomainSelectorProps) {
  const { locale, t, number: formatNumber } = useLocale();
  const isZh = locale === 'zh-CN';
  const [open, setOpen] = useState(false);
  const [plannedNotice, setPlannedNotice] = useState<AtlasDomainEntry | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  const activeDomain =
    ATLAS_DOMAINS.find((d) => d.slug === activeSlug) || ATLAS_DOMAINS[0];
  const activeCount = ATLAS_DOMAINS.filter((d) => d.status === 'active').length;
  const plannedCount = ATLAS_DOMAINS.filter((d) => d.status === 'planned').length;

  const groupedDomains = useMemo(() => {
    const groups = new Map<string, { label: string; labelZh: string; items: AtlasDomainEntry[] }>();
    for (const d of ATLAS_DOMAINS) {
      const existing = groups.get(d.category);
      if (existing) existing.items.push(d);
      else groups.set(d.category, { label: d.category, labelZh: d.categoryZh, items: [d] });
    }
    return [...groups.values()];
  }, []);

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
          <Sparkles size={11} color={activeDomain.accent} />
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
          <DomainIcon icon={activeDomain.icon} />
        </span>

        <span className="domain-trigger-copy">
          <span className="domain-trigger-kicker">
            <span>{isZh ? activeDomain.categoryZh : activeDomain.category}</span>
            <em className="domain-live-tag">
              {switching ? t('Switching…') : t('Active corpus')}
            </em>
            <em className="domain-slot-tag">
              {plannedCount > 0
                ? t('{active} live · {planned} planned domains', {
                    active: activeCount,
                    planned: plannedCount,
                  })
                : t('{active} live domains', { active: activeCount })}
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

      {/* Expandable Multi-Domain Picker Panel Grouped by Discipline */}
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

            <div className="domain-category-groups">
              {groupedDomains.map((grp) => (
                <div key={grp.label} className="domain-category-section">
                  <div className="domain-category-heading">
                    <span>{isZh ? grp.labelZh : grp.label}</span>
                    <em>{grp.items.length}</em>
                  </div>
                  <div className="domain-grid">
                    {grp.items.map((item) => {
                      const isActive = item.status === 'active';
                      const isSelected = item.slug === activeSlug;
                      const summary = domainSummaries?.[item.slug];
                      const dPapers = summary?.paperCount ?? (isSelected ? paperCount : 0);
                      const dInsts = summary?.institutionCount ?? (isSelected ? institutionCount : 0);
                      const dDatasets = summary?.datasetCount ?? (isSelected ? datasetCount : 0);
                      const dBenchmarks = summary?.benchmarkCount ?? (isSelected ? benchmarkCount : 0);

                      return (
                        <button
                          key={item.slug}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          data-testid={`domain-option-${item.slug}`}
                          className={
                            'domain-card-opt ' +
                            (isSelected ? 'is-selected ' : '') +
                            (!isActive ? 'is-planned' : '')
                          }
                          onClick={() => {
                            if (isActive) {
                              onSelectDomain(item.slug);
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
                              <span>{formatNumber(dPapers)} {t('Papers')}</span>
                              <span>{formatNumber(dInsts)} {t('Institutions')}</span>
                              <span>{formatNumber(dDatasets)} {t('Datasets')}</span>
                              <span>{formatNumber(dBenchmarks)} {t('Benchmarks')}</span>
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
                </div>
              ))}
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

/** Compact inline domain toggle for secondary catalog views (/papers, /datasets, /benchmarks). */
export function DomainInlineSwitch({
  activeSlug,
  onSelectDomain,
  domainSummaries,
}: {
  activeSlug: AtlasDomainSlug;
  onSelectDomain: (slug: AtlasDomainSlug) => void;
  domainSummaries?: Record<string, DomainCorpusSummary>;
}) {
  const { locale, t, number: formatNumber } = useLocale();
  const isZh = locale === 'zh-CN';
  const activeDomains = ATLAS_DOMAINS.filter((d) => d.status === 'active');

  return (
    <div className="domain-inline-switch" role="group" aria-label={t('Select research domain')}>
      {activeDomains.map((item) => {
        const selected = item.slug === activeSlug;
        const count = domainSummaries?.[item.slug]?.paperCount;
        return (
          <button
            key={item.slug}
            type="button"
            className={'domain-inline-pill ' + (selected ? 'is-active' : '')}
            aria-pressed={selected}
            onClick={() => onSelectDomain(item.slug)}
          >
            <span
              className="domain-inline-dot"
              style={{
                background: item.accent,
                boxShadow: selected ? `0 0 8px ${item.accent}` : 'none',
              }}
            />
            <span>{isZh ? item.nameZh : item.name}</span>
            {typeof count === 'number' && <em>{formatNumber(count)}</em>}
          </button>
        );
      })}
    </div>
  );
}
