import { createContext, useContext } from 'react';
import type { OpenAtlasData } from '@/lib/open-atlas';

export interface EngagementState {
  visitors: number;
  likes: number;
  liked: boolean;
  storage?: 'redis' | 'postgres' | 'file';
}

export interface OpenAtlasContextValue {
  data: OpenAtlasData;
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
