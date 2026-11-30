import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      fs: { browser: './src/lib/emptyModule.js' },
      path: { browser: './src/lib/emptyModule.js' },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.are.na',
      },
      {
        protocol: 'https',
        hostname: '*.arenausercontent.com',
      },
    ],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    formats: ['image/webp', 'image/avif'],
    // Next 16 only serves the qualities listed here. 90 is the floor for flyers.
    qualities: [75, 90],
  },
};

export default nextConfig;
