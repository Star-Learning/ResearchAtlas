'use client';

import { useEffect } from 'react';
import {
  isChunkLoadError,
  tryChunkAutoReload,
} from '@/components/shared/ErrorBoundary';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chunkErr = isChunkLoadError(error);

  useEffect(() => {
    if (chunkErr) {
      tryChunkAutoReload();
    }
  }, [chunkErr]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#070d19',
          color: '#e2e8f0',
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <section
          role="alert"
          style={{
            width: '100%',
            maxWidth: 520,
            padding: 28,
            borderRadius: 16,
            background: '#0f172a',
            border: '1px solid rgba(148, 163, 184, 0.24)',
            display: 'grid',
            gap: 14,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 19 }}>
            Research Atlas · {chunkErr ? 'Updating assets / 资源已更新' : 'Recovery / 页面恢复'}
          </h1>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: 14, lineHeight: 1.6 }}>
            A client-side error occurred (typically caused by stale cached scripts after a
            deployment). Please reload to load the latest build.
            <br />
            页面遇到客户端异常（通常因版本更新后缓存失效引起），请点击刷新恢复。
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '9px 16px',
                borderRadius: 10,
                border: 'none',
                background: '#38bdf8',
                color: '#07101f',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reload / 刷新页面
            </button>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: '9px 16px',
                borderRadius: 10,
                border: '1px solid rgba(148, 163, 184, 0.35)',
                background: 'transparent',
                color: '#e2e8f0',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Try again / 重试
            </button>
          </div>
        </section>
      </body>
    </html>
  );
}
