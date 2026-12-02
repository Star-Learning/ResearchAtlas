'use client';

import { Layers3 } from 'lucide-react';
import { useLocale } from '@/components/shared/Language';

export function Brand() {
  const { t } = useLocale();
  return (
    <span className="brand">
      <span className="brand-icon">
        <Layers3 size={22} strokeWidth={2.2} />
      </span>
      <span className="brand-text">{t('Research Atlas')}</span>
    </span>
  );
}

export function Terrain() {
  return (
    <div className="terrain" aria-hidden="true">
      <div className="terrain-grid" />
      <div className="terrain-glow" />
      <div className="slice slice-base" />
      <div className="slice slice-mid" />
      <div className="slice slice-photo">
        <div className="slice-scan" />
      </div>
      <div className="geo-mark m1">＋</div>
      <div className="geo-mark m2">＋</div>
      <div className="geo-coord">62.60°N · 164.80°W · GSD 30m</div>
    </div>
  );
}
