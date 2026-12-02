import { createContext, useContext } from 'react';
import type { OpenAtlasData } from '@/lib/open-atlas';
import type { AtlasDomainSlug } from '@/lib/domains';

export interface EngagementState {
  visitors: number;
  visits: number;
  likes: number;
  liked: boolean;
  storage?: 'd1' | 'redis' | 'postgres' | 'file';
}

export interface OpenAtlasContextValue {
  data: OpenAtlasData;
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
