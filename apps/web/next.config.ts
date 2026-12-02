import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@grounded/shared'],
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};

export default nextConfig;
