import 'dotenv/config';

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Eksik ortam değişkeni: ${name}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  webUrl: process.env.WEB_URL ?? 'http://localhost:3001',
  adminUrl: process.env.ADMIN_URL ?? 'http://localhost:3002',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  revenueCatWebhookAuth: process.env.REVENUECAT_WEBHOOK_AUTH ?? '',
  /** /me/entitlement sonucunun önbellek süresi (taslak: 5 dk) */
  entitlementCacheMs: 5 * 60 * 1000,
};
