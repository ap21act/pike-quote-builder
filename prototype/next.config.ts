import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  transpilePackages: ['motion'],
  // The public demo must not appear in search results (spec 0001, AC-4). The header covers every
  // response; the robots meta tag in app/layout.tsx covers the pages. There is deliberately no
  // robots.txt block, because a crawler that may not fetch a page never sees its noindex.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
};

export default nextConfig;
