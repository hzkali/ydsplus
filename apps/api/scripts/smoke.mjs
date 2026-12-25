// Uçtan uca duman testi: çalışan API + veritabanı üzerinde temel akışları dener.
// Kullanım: API çalışırken  →  npm run smoke -w @ydsplus/api
// Her çalıştırmada benzersiz e-postalar kullanır; mevcut veriyi silmez.
import 'dotenv/config';
import pg from 'pg';

const API = process.env.SMOKE_API_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

const run = Date.now().toString(36);
const email = (n) => `smoke-${run}-${n}@ornek.com`;
let passed = 0;
let failed = 0;

function check(name, cond, detail) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}`, detail === undefined ? '' : JSON.stringify(detail));
  }
}

async function call(method, path, body, token, headers = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}

const register = async (n, extra = {}) =>
  (await call('POST', '/auth/register', { email: email(n), password: 'sifre12345', name: n, ...extra })).data;
const login = async (n) => (await call('POST', '/auth/login', { email: email(n), password: 'sifre12345' })).data.accessToken;
const ent = async (t) => (await call('GET', '/me/entitlement', undefined, t)).data;

console.log(`API: ${API}\n`);

console.log('Paketler');
const plans = await call('GET', '/plans');
check('GET /plans 4 aktif paket döner', plans.status === 200 && plans.data.length === 4, plans.data);

console.log('Kayıt ve referans');
const ali = await register('ali');
check('kayıt token döner', !!ali?.accessToken, ali);
const dup = await call('POST', '/auth/register', { email: email('ali'), password: 'sifre12345' });
check('aynı e-posta ile ikinci kayıt 409', dup.status === 409, dup);
const bad = await call('POST', '/auth/login', { email: email('ali'), password: 'yanlis-sifre' });
check('yanlış şifre 401', bad.status === 401, bad);
check('yeni kullanıcı ücretsiz ve reklamlı', (await ent(ali.accessToken)).tier === 'free' && (await ent(ali.accessToken)).ads_enabled);

const { rows: [aliRow] } = await db.query('SELECT id, "referralCode" FROM users WHERE email=$1', [email('ali')]);
const ayse = await register('ayse', { referralCode: aliRow.referralCode });
const ayseEnt = await ent(ayse.accessToken);
check('davetle kayıt olan 7 gün Premium (referral)', ayseEnt.tier === 'premium' && ayseEnt.source === 'referral' && !ayseEnt.ads_enabled, ayseEnt);
// Davet edenin önbelleği (5 dk) temizlendiği için hemen görünmeli
check('davet eden de Premium aldı', (await ent(ali.accessToken)).tier === 'premium');

console.log('Admin rolleri');
await register('admin');
await register('destek');
await db.query(`UPDATE users SET role='super_admin' WHERE email=$1`, [email('admin')]);
await db.query(`UPDATE users SET role='support' WHERE email=$1`, [email('destek')]);
const admin = await login('admin');
const destek = await login('destek');
const forbidden = await call('POST', '/admin/gift-codes/batch', { planCode: 'plus', count: 1 }, ayse.accessToken);
check('normal kullanıcı admin ucuna erişemez (403)', forbidden.status === 403, forbidden);
const supportCodes = await call('POST', '/admin/gift-codes/batch', { planCode: 'plus', count: 1 }, destek);
check('destek rolü kod üretemez (403)', supportCodes.status === 403, supportCodes);

console.log('Hediye kodu');
const batch = await call(
  'POST',
  '/admin/gift-codes/batch',
  { planCode: 'plus', count: 3, durationDays: 30, usageLimit: 1, campaign: `smoke-${run}` },
  admin,
);
check('süper admin 3 kod üretti', batch.status === 201 && batch.data.length === 3, batch);
const [code1, code2] = batch.data.map((c) => c.code);

const mehmet = await register('mehmet');
const r1 = await call('POST', '/gift-codes/redeem', { code: code1.toLowerCase().replace(/-/g, ' ') }, mehmet.accessToken);
check('kod küçük harf/boşlukla girilse de kabul edilir', r1.status === 200 && r1.data.tier === 'plus', r1);
check('kullanıcı artık Premium Plus', (await ent(mehmet.accessToken)).tier === 'plus');
const r2 = await call('POST', '/gift-codes/redeem', { code: code1 }, mehmet.accessToken);
check('aynı kod ikinci kez kullanılamaz', r2.data?.error === 'ALREADY_REDEEMED', r2);
const r3 = await call('POST', '/gift-codes/redeem', { code: code1 }, ali.accessToken);
check('kullanım limiti dolan kod reddedilir', r3.data?.error === 'CODE_LIMIT_REACHED', r3);

// Eşzamanlı kullanım: aynı tek kullanımlık kodu iki kullanıcı aynı anda dener
const zeynep = await register('zeynep');
const [c1, c2] = await Promise.all([
  call('POST', '/gift-codes/redeem', { code: code2 }, ali.accessToken),
  call('POST', '/gift-codes/redeem', { code: code2 }, zeynep.accessToken),
]);
check('eşzamanlı iki denemeden yalnızca biri başarılı', [c1.status, c2.status].filter((s) => s === 200).length === 1, [c1, c2]);
const { rows: [{ used }] } = await db.query('SELECT "usedCount" AS used FROM gift_codes WHERE code=$1', [code2]);
check('kodun kullanım sayısı 1', used === 1, used);

const can = await register('can');
let last;
for (let i = 0; i < 6; i++) last = await call('POST', '/gift-codes/redeem', { code: `YDSPLUS-YOKK-OD${i}X` }, can.accessToken);
check('6. hatalı denemede 429', last.status === 429 && last.data.error === 'TOO_MANY_ATTEMPTS', last);

console.log('Admin hak yönetimi');
const { rows: [canRow] } = await db.query('SELECT id FROM users WHERE email=$1', [email('can')]);
const tooLong = await call('POST', `/admin/users/${canRow.id}/grants`, { planCode: 'premium', days: 90, note: 'test' }, destek);
check('destek rolü 30 günden uzun tanımlayamaz (403)', tooLong.status === 403, tooLong);
const g = await call('POST', `/admin/users/${canRow.id}/grants`, { planCode: 'premium', days: 30, note: 'destek telafisi' }, destek);
check('destek rolü 30 gün Premium tanımladı', g.status === 201 && g.data.source === 'admin_grant', g);
check('kullanıcı Premium oldu', (await ent(can.accessToken)).tier === 'premium');
const ext = await call('POST', `/admin/grants/${g.data.id}/extend`, { days: 10, note: 'uzatma' }, destek);
const extDays = Math.round((new Date(ext.data.endsAt) - new Date(g.data.endsAt)) / 86400000);
check('hak 10 gün uzatıldı', ext.status === 201 && extDays === 10, ext);
const rev = await call('POST', `/admin/grants/${g.data.id}/revoke`, { note: 'test iptal' }, destek);
check('hak iptal edildi', rev.status === 201 && rev.data.status === 'revoked', rev);
check('kullanıcı ücretsize döndü', (await ent(can.accessToken)).tier === 'free');
const { rows: [{ n: auditCount }] } = await db.query(
  `SELECT count(*)::int AS n FROM audit_logs WHERE target=$1`,
  [`user:${canRow.id}`],
);
check('3 işlem denetim kaydına yazıldı', auditCount === 3, auditCount);

console.log('Ödeme webhook\'ları');
const unsigned = await call('POST', '/webhooks/stripe', {});
check('imzasız Stripe webhook reddedilir', unsigned.status === 400 || unsigned.status === 503, unsigned);
const rcNoAuth = await call('POST', '/webhooks/revenuecat', { event: { id: 'x' } });
check('yetkisiz RevenueCat webhook 401', rcNoAuth.status === 401, rcNoAuth);

if (process.env.REVENUECAT_WEBHOOK_AUTH) {
  await db.query(`UPDATE plans SET "storeProductIds" = ARRAY['ydsplus_premium_monthly'] WHERE code='premium'`);
  const { rows: [zRow] } = await db.query('SELECT id FROM users WHERE email=$1', [email('zeynep')]);
  const rcAuth = { authorization: process.env.REVENUECAT_WEBHOOK_AUTH };
  const purchase = {
    event: {
      id: `evt-${run}-1`,
      type: 'INITIAL_PURCHASE',
      app_user_id: zRow.id,
      product_id: 'ydsplus_premium_monthly',
      store: 'APP_STORE',
      expiration_at_ms: Date.now() + 30 * 86400000,
      original_transaction_id: `tx-${run}`,
    },
  };
  const p1 = await call('POST', '/webhooks/revenuecat', purchase, undefined, rcAuth);
  const p2 = await call('POST', '/webhooks/revenuecat', purchase, undefined, rcAuth);
  check('App Store satın alması işlendi, tekrar gelen olay yok sayıldı', p1.status === 200 && p2.data?.duplicate === true, [p1, p2]);
  const { rows: zEnts } = await db.query(
    `SELECT source, status FROM entitlements WHERE "userId"=$1 AND source='app_store'`,
    [zRow.id],
  );
  check('tek bir app_store hakkı oluştu', zEnts.length === 1 && zEnts[0].status === 'active', zEnts);
  await call(
    'POST',
    '/webhooks/revenuecat',
    { event: { ...purchase.event, id: `evt-${run}-2`, type: 'EXPIRATION', expiration_at_ms: Date.now() - 1000 } },
    undefined,
    rcAuth,
  );
  const { rows: [after] } = await db.query(
    `SELECT status FROM entitlements WHERE "userId"=$1 AND source='app_store'`,
    [zRow.id],
  );
  check('EXPIRATION sonrası hak bitti', after.status === 'expired', after);
}

await db.end();
console.log(`\n${passed} başarılı, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
