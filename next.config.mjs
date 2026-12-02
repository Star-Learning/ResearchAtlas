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
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
};
