import type { NextConfig } from 'next';

const config: NextConfig = {
  // Static export: the desktop shell (apps/desktop) loads these files; no Node server at runtime.
  output: 'export',
  devIndicators: false,
  transpilePackages: ['@chess-realms/chess-core', '@chess-realms/animation', '@chess-realms/factions'],
};
export default config;
