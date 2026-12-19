import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
  poweredByHeader: false,
  serverExternalPackages: ['pdfkit'],
  experimental: {
    serverActions: {
      bodySizeLimit: '12mb',
      // Serwer działa za proxy (podgląd i produkcja). Lista dozwolonych źródeł dla Server Actions,
      // żeby przyciski panelu admina działały przez proxy.
      allowedOrigins: [
        'localhost:3000',
        'pv-d8ed86ee5d01-a37l-dc0d7112-70ff-4adb-9374-7f2866321246.freebuff.site',
      ],
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
