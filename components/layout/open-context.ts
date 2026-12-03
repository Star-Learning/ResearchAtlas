import { createContext, useContext } from 'react';
import type { OpenAtlasData } from '@/lib/open-atlas';
import type { AtlasDomainSlug } from '@/lib/domains';

export type OpenSection = 'atlas' | 'papers' | 'datasets' | 'benchmarks';

export interface EngagementState {
  visitors: number;
  visits: number;
  likes: number;
  liked: boolean;
  storage?: 'd1' | 'redis' | 'postgres' | 'file';
}

export interface OpenAtlasContextValue {
  data: OpenAtlasData;
  section: OpenSection;
  setSection: (next: OpenSection, options?: { directionId?: string }) => void;
  requestedDirection: { id: string; seq: number } | null;
  domainSlug: AtlasDomainSlug;
  setDomainSlug: (slug: AtlasDomainSlug) => void;
  switchingDomain: boolean;
  openPaper: (id: string) => void;
  engagement: EngagementState | null;
  toggleLike: () => Promise<void>;
  liking: boolean;
}

export const OpenAtlasContext = createContext<OpenAtlasContextValue | null>(null);

export function useOpenAtlas() {
  const ctx = useContext(OpenAtlasContext);
  if (!ctx) throw new Error('OpenAtlasContext is required.');
  return ctx;
}
