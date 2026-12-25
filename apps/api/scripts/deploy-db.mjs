// Dağıtım sırasında veritabanını hazırlar: bekleyen migration'ları uygular, paket tablosu boşsa seed çalıştırır.
// Vercel'de yalnızca production derlemesinde çalışır; önizleme dağıtımları şemaya dokunmaz.
import 'dotenv/config';
import { execSync } from 'node:child_process';
import pg from 'pg';
import { createInitialAccounts } from './initial-accounts.mjs';

if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') {
  console.log('Önizleme dağıtımı: veritabanı adımı atlandı.');
  process.exit(0);
}
const missing = ['DATABASE_URL', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Eksik ortam değişkeni: ${missing.join(', ')}. Vercel → Settings → Environment Variables bölümünden ekleyin.`);
  process.exit(1);
}

// Migration için havuzsuz bağlantı gerekir; Neon entegrasyonu DATABASE_URL_UNPOOLED tanımlar
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const env = { ...process.env, DATABASE_URL: url };
execSync('npx prisma migrate deploy', { stdio: 'inherit', env });

const db = new pg.Client({ connectionString: url });
await db.connect();
const { rows } = await db.query('SELECT count(*)::int AS n FROM plans');
if (rows[0].n === 0) execSync('npx prisma db seed', { stdio: 'inherit', env });
else console.log(`${rows[0].n} paket kayıtlı, seed atlandı.`);

try {
  await createInitialAccounts(db);
} finally {
  await db.end();
}
