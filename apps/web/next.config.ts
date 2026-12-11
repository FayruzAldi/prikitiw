import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@prikitiw/agent-core'],
  outputFileTracingIncludes: {
    '/api/**': [
      '../../packages/agent-core/data/sample-week-w49/**/*',
      '../../test-csv/**/*',
    ],
  },
};

export default nextConfig;
