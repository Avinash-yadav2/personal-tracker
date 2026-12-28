import type { NextConfig } from 'next';
const config: NextConfig = { turbopack: { root: __dirname }, serverExternalPackages: ['mongodb'] };
export default config;
