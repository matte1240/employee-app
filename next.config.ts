import type { NextConfig } from "next";
import withPWA from "@ducanh2912/next-pwa";

/**
 * Extra image origins allowed by the Content-Security-Policy.
 *
 * Branding assets normally live in `public/branding/`, which `'self'` already
 * covers. Deployments that serve their logo from a CDN list those hosts here as
 * a space-separated value, e.g.
 *   BRAND_IMAGE_HOSTS="https://cdn.customer.com"
 *
 * Read at build time: changing it requires rebuilding the image, unlike the
 * rest of the branding configuration.
 */
const brandImageHosts = (process.env.BRAND_IMAGE_HOSTS ?? "")
  .split(/\s+/)
  .filter(Boolean)
  .join(" ");

const nextConfig: NextConfig = {
  /* config options here */
  output: 'standalone', // Required for Docker deployment
  turbopack: {}, // Enable Turbopack explicitly
  
  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              `img-src 'self' data: blob:${brandImageHosts ? ` ${brandImageHosts}` : ""}`,
              "font-src 'self'",
              "connect-src 'self'",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },

  // Rewrite for uploads to bypass static file serving issues in Docker
  async rewrites() {
    return [
      {
        source: '/uploads/:path*',
        destination: '/api/uploads/:path*',
      },
    ];
  },
};

export default withPWA({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  workboxOptions: {
    skipWaiting: true,
    clientsClaim: true,
    cleanupOutdatedCaches: true,
    runtimeCaching: [
      {
        urlPattern: /\/(branding|brand-assets)\/.*\.(png|svg|ico)/,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "app-icons",
          expiration: {
            maxEntries: 20,
            maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
          },
        },
      },
    ],
  },
})(nextConfig);
