'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  isChunkLoadError,
  tryChunkAutoReload,
} from '@/components/shared/ErrorBoundary';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [zh, setZh] = useState(false);
  const chunkErr = isChunkLoadError(error);

  useEffect(() => {
    setZh(document.documentElement.lang === 'zh-CN');
    if (chunkErr) {
      tryChunkAutoReload();
    }
  }, [chunkErr]);

  return (
    <main
      style={{
        minHeight: '70vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
      }}
    >
      <section
        className="panel"
        role="alert"
        style={{
          width: '100%',
          maxWidth: 560,
          padding: 28,
          display: 'grid',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={20} color="#fbbf24" />
          <h1 style={{ margin: 0, fontSize: 19 }}>
            {zh
              ? chunkErr
                ? '应用资源已更新，正在重新加载'
                : '页面加载时发生客户端异常'
              : chunkErr
                ? 'Application assets updated'
                : 'Something went wrong while rendering this page'}
          </h1>
        </div>
        <p style={{ margin: 0, color: '#94a3b8', fontSize: 14, lineHeight: 1.6 }}>
          {zh
            ? '通常是容器重新部署导致旧脚本缓存失效，刷新页面即可恢复正常。'
            : 'This usually happens right after a deployment when cached script chunks expire. Reloading the page restores the latest version.'}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
          <button
            type="button"
            className="btn primary"
            onClick={() => window.location.reload()}
          >
            <RotateCcw size={14} />
            <span>{zh ? '刷新页面' : 'Reload page'}</span>
          </button>
          <button type="button" className="btn" onClick={() => reset()}>
            {zh ? '重试' : 'Try again'}
          </button>
        </div>
      </section>
    </main>
  );
}
