import 'dotenv/config';

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Eksik ortam değişkeni: ${name}`);
  return v;
}

// Vercel'de web, admin ve API aynı adrestedir
const vercelUrl = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
const siteUrl = vercelUrl ? `https://${vercelUrl}` : 'http://localhost:3001';

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  webUrl: process.env.WEB_URL || siteUrl,
  adminUrl: process.env.ADMIN_URL || siteUrl,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  revenueCatWebhookAuth: process.env.REVENUECAT_WEBHOOK_AUTH ?? '',
  /** /me/entitlement sonucunun önbellek süresi (taslak: 5 dk). Vercel'de örnekler belleği paylaşmadığından kapalı. */
  entitlementCacheMs: process.env.VERCEL ? 0 : 5 * 60 * 1000,
};
