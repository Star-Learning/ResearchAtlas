const allowIframe = process.env.ALLOW_IFRAME === '1';
const defaultFrameAncestors =
  "'self' https://modelscope.cn https://*.modelscope.cn https://*.modelscope.net https://*.ms.show https://*.aliyun.com http://localhost:* http://127.0.0.1:*";
const frameAncestors = (process.env.FRAME_ANCESTORS || defaultFrameAncestors).trim();

export default {
  poweredByHeader: false,
  ...(process.env.NEXT_STANDALONE === '1' ? { output: 'standalone' } : {}),
  devIndicators: false,
  experimental: { cpus: 4 },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Referrer-Policy',
            value: allowIframe ? 'strict-origin-when-cross-origin' : 'same-origin',
          },
          allowIframe
            ? {
                key: 'Content-Security-Policy',
                value: `frame-ancestors ${frameAncestors}`,
              }
            : { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
};
