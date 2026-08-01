/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Do not include @mui/x-date-pickers — v8 dropped the esm/ tree that optimizePackageImports expects
    optimizePackageImports: ['@mui/material', '@mui/icons-material'],
  },
  async redirects() {
    return [
      {
        source: '/glp-1-weight-loss',
        destination: '/mental-health',
        permanent: true,
      },
      {
        source: '/ozempic-semaglutide',
        destination: '/depression',
        permanent: true,
      },
      {
        source: '/mounjaro-tirzepatide',
        destination: '/bipolar-disorder',
        permanent: true,
      },
      {
        source: '/weight-loss-injections',
        destination: '/anxiety',
        permanent: true,
      },
      {
        source: '/serenity-sustain',
        destination: '/schizophrenia',
        permanent: true,
      },
      {
        source: '/svelte-sustain',
        destination: '/schizophrenia',
        permanent: true,
      },
    ];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [70, 72, 75, 80],
    /** Public `/images/*` URLs are content-addressed by query; safe to cache optimized variants longer */
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
  env: {
    AUTH0_SECRET: process.env.AUTH0_SECRET,
    AUTH0_BASE_URL: process.env.AUTH0_BASE_URL,
    AUTH0_ISSUER_BASE_URL: process.env.AUTH0_ISSUER_BASE_URL,
    AUTH0_CLIENT_ID: process.env.AUTH0_CLIENT_ID,
    AUTH0_CLIENT_SECRET: process.env.AUTH0_CLIENT_SECRET,
    MS365_CLIENT_ID: process.env.MS365_CLIENT_ID,
    MS365_CLIENT_SECRET: process.env.MS365_CLIENT_SECRET,
    MS365_TENANT_ID: process.env.MS365_TENANT_ID,
    MS365_EMAIL_FROM: process.env.MS365_EMAIL_FROM,
    MS365_EMAIL_TO: process.env.MS365_EMAIL_TO,
    MS365_SHAREPOINT_SITE_ID: process.env.MS365_SHAREPOINT_SITE_ID,
  },
}

module.exports = nextConfig
