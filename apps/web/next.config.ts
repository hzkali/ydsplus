import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // API ve ortak paket apps/web dışında; dağıtıma dahil edilmeleri için izleme monorepo kökünden başlar
  outputFileTracingRoot: path.join(__dirname, '../../'),
  // Paketlenemeyen bağımlılıklar (NestJS, Prisma) çalışma anında node_modules üzerinden yüklenir
  serverExternalPackages: ['@ydsplus/api'],
};

export default nextConfig;
