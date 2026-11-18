import type { NextConfig } from 'next';

const config: NextConfig = {
  transpilePackages: ['@living-chess/chess-core', '@living-chess/animation'],
};
export default config;
