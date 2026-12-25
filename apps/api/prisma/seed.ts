// Varsayılan paketleri oluşturur. Çalıştırma: npm run prisma:seed -w @ydsplus/api
// Stripe price ID'leri ve mağaza ürün ID'leri admin panelden (ya da burada) eşleştirilir.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { DEFAULT_PLAN_FEATURES, DEFAULT_PRICES_TRY } from '@ydsplus/shared';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const plans = [
  // stripePriceIds: [aylık, yıllık] sırasıyla — web fiyat sayfası bu sırayı kullanır.
  { code: 'free', tier: 'free', name: 'Ücretsiz', features: DEFAULT_PLAN_FEATURES.free, trialDays: 0 },
  {
    code: 'premium',
    tier: 'premium',
    name: 'Premium',
    features: DEFAULT_PLAN_FEATURES.premium,
    priceMonthlyTry: DEFAULT_PRICES_TRY.premium.monthly,
    priceYearlyTry: DEFAULT_PRICES_TRY.premium.yearly,
    trialDays: DEFAULT_PRICES_TRY.premium.trialDays,
  },
  {
    code: 'plus',
    tier: 'plus',
    name: 'Premium Plus',
    features: DEFAULT_PLAN_FEATURES.plus,
    priceMonthlyTry: DEFAULT_PRICES_TRY.plus.monthly,
    priceYearlyTry: DEFAULT_PRICES_TRY.plus.yearly,
    trialDays: DEFAULT_PRICES_TRY.plus.trialDays,
  },
  {
    code: 'exam_pack_90',
    tier: 'premium',
    name: 'Sınav paketi (90 gün Premium)',
    features: DEFAULT_PLAN_FEATURES.premium,
    trialDays: 0,
  },
] as const;

async function main() {
  for (const p of plans) {
    const data = { ...p, features: { ...p.features } };
    await prisma.plan.upsert({ where: { code: p.code }, create: data, update: data });
  }
  console.log(`${plans.length} paket hazır.`);
}

main().finally(() => prisma.$disconnect());
