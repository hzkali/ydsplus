import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // generate (postinstall) veritabanı olmadan da çalışabilmeli
    url: process.env.DATABASE_URL ?? '',
    // "prisma dev" tek veritabanı sunar; migrate dev için ayrı portta çalışan gölge veritabanı gerekir
    ...(process.env.SHADOW_DATABASE_URL ? { shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL } : {}),
  },
});
