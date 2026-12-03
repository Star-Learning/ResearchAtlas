'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

const CHUNK_RELOAD_KEY = 'research-atlas-chunk-reload-ts';

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name =
    typeof error === 'object' && 'name' in error
      ? String((error as { name?: unknown }).name)
      : '';
  const message =
    typeof error === 'object' && 'message' in error
      ? String((error as { message?: unknown }).message)
      : String(error);

  return (
    name === 'ChunkLoadError' ||
    /ChunkLoadError/i.test(message) ||
    /Loading chunk [\w-]+ failed/i.test(message) ||
    /Loading CSS chunk [\w-]+ failed/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message)
  );
}

/**
 * Performs at most one automatic reload within 15s when a stale build chunk
 * fails to load (e.g. immediately after a container rollout). Never loops if
 * sessionStorage is blocked in a restricted iframe.
 */
export function tryChunkAutoReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    const now = Date.now();
    if (Number.isFinite(last) && now - last < 15_000) return false;
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

function isZhDocument(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.lang === 'zh-CN';
}

interface BoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface BoundaryState {
  error: Error | null;
}

export class SectionErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    if (isChunkLoadError(error)) {
      tryChunkAutoReload();
    }
  }

  componentDidUpdate(prevProps: BoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const zh = isZhDocument();
    const isChunk = isChunkLoadError(error);

    return (
      <div
        className="panel"
        role="alert"
        style={{
          margin: '32px auto',
          maxWidth: 640,
          padding: 28,
          display: 'grid',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={20} color="#fbbf24" />
          <h2 style={{ margin: 0, fontSize: 18 }}>
            {zh
              ? isChunk
                ? '站点刚刚更新，请刷新加载最新资源'
                : '当前视图加载遇到异常'
              : isChunk
                ? 'A newer version of Research Atlas is available'
                : 'This view encountered an unexpected error'}
          </h2>
        </div>
        <p style={{ margin: 0, color: '#94a3b8', fontSize: 14, lineHeight: 1.6 }}>
          {zh
            ? '点击下方按钮重试或刷新页面即可恢复浏览，导航栏和其他标签页仍可正常切换。'
            : 'Click below to retry or reload the page. You can also continue switching tabs above.'}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              if (isChunk && typeof window !== 'undefined') {
                window.location.reload();
              } else {
                this.setState({ error: null });
              }
            }}
          >
            <RotateCcw size={14} />
            <span>{zh ? (isChunk ? '刷新页面' : '重试加载') : isChunk ? 'Reload page' : 'Try again'}</span>
          </button>
          {!isChunk && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (typeof window !== 'undefined') window.location.reload();
              }}
            >
              {zh ? '刷新页面' : 'Reload page'}
            </button>
          )}
        </div>
      </div>
    );
  }
}
