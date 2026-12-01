/** @type {import('next').NextConfig} */
const nextConfig = {
  // NO workerThreads - causes DataCloneError with Recharts
  // NO experimental.cpus - not needed

  async redirects() {
    return [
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
