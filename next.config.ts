import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The dev indicator sits on the rail's Help button.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
