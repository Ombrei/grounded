import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@grounded/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
