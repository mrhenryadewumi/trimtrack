/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      // Old links and saved bookmarks.
      { source: '/trial', destination: '/signup', permanent: false },
      { source: '/upgrade', destination: '/dashboard', permanent: false },
    ]
  },
  async rewrites() {
    return [
      { source: '/confirm', destination: '/api/trial/confirm' },
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ]
  },
}
module.exports = nextConfig
