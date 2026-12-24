/** @type {import('next').NextConfig} */
const nextConfig = {
  // NO workerThreads - causes DataCloneError with Recharts
  // NO experimental.cpus - not needed

  async redirects() {
    return [
      // Batch 3 deduplication: one URL per intent, permanent redirects.
      { source: '/blog/solar-panel-recycling-guide', destination: '/blog/solar-panel-recycling', permanent: true },
      { source: '/blog/solar-panels-mesa-arizona', destination: '/blog/mesa-arizona-solar-guide', permanent: true },
      { source: '/blog/tesla-solar-roof-cost', destination: '/blog/tesla-solar-panels-cost-2026', permanent: true },
      { source: '/blog/how-much-do-solar-panels-cost-2026', destination: '/blog/how-much-solar-panels-cost-2026', permanent: true },
      { source: '/blog/arizona-solar-incentives-homeowners-2026', destination: '/blog/arizona-solar-incentives-2026', permanent: true },
      { source: '/blog/is-solar-worth-it-in-california', destination: '/blog/is-solar-worth-it-in-california-2026', permanent: true },
      { source: '/blog/solar-calculator-texas-homeowners', destination: '/blog/solar-calculator-texas-guide', permanent: true },
      { source: '/blog/does-solar-increase-property-value-2026', destination: '/blog/solar-panels-and-home-value', permanent: true },
      { source: '/blog/solar-panels-and-home-resale-value', destination: '/blog/solar-panels-and-home-value', permanent: true },
      { source: '/blog/net-metering-by-state-comparison-2026', destination: '/blog/net-metering-rules-by-state', permanent: true },
      { source: '/blog/solar-panel-installation-cost-2025', destination: '/blog/solar-panel-installation-cost-2026', permanent: true },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'solaraltas.vercel.app' }],
        destination: 'https://solaratlasusa.com/:path*',
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
