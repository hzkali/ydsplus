// Yayın sırasında ilk hesapları ortam değişkenlerinden açar; şifreler depoda tutulmaz.
//   ADMIN_EMAIL, ADMIN_PASSWORD            → süper admin
//   PLUS_USER_EMAIL, PLUS_USER_PASSWORD    → 1 yıl Premium Plus kullanıcı (PLUS_USER_NAME isteğe bağlı)
// Var olan hesaba dokunmaz: şifresi, rolü ve paketi değişmez.
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';

const PLUS_DAYS = 365;

function read(prefix, defaultName) {
  const email = process.env[`${prefix}_EMAIL`]?.trim().toLowerCase();
  const password = process.env[`${prefix}_PASSWORD`];
  if (!email && !password) return null;
  if (!email || !password) throw new Error(`${prefix}_EMAIL ve ${prefix}_PASSWORD birlikte tanımlanmalı.`);
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error(`${prefix}_EMAIL geçerli bir e-posta değil.`);
  if (password.length < 8 || password.length > 128) throw new Error(`${prefix}_PASSWORD 8–128 karakter olmalı.`);
  return { email, password, name: process.env[`${prefix}_NAME`]?.trim() || defaultName };
}

/** Hesabı açar ve kimliğini döner; e-posta zaten kayıtlıysa null döner. */
async function createUser(db, account, role) {
  const { rows } = await db.query(
    `INSERT INTO users (id, email, "passwordHash", name, role, "referralCode", "updatedAt")
     VALUES ($1, $2, $3, $4, $5::"Role", $6, now()) ON CONFLICT (email) DO NOTHING RETURNING id`,
    [randomUUID(), account.email, await bcrypt.hash(account.password, 12), account.name, role, randomBytes(4).toString('hex').toUpperCase()],
  );
  return rows[0]?.id ?? null;
}

export async function createInitialAccounts(db) {
  const admin = read('ADMIN', 'Yönetici');
  const plus = read('PLUS_USER', null);

  await db.query('BEGIN');
  try {
    if (admin) {
      const id = await createUser(db, admin, 'super_admin');
      console.log(id ? 'Yönetici hesabı açıldı.' : 'Yönetici e-postası zaten kayıtlı, dokunulmadı.');
    }
    if (plus) {
      const id = await createUser(db, plus, 'user');
      if (id) {
        const { rowCount } = await db.query(
          `INSERT INTO entitlements (id, "userId", "planId", tier, source, "startsAt", "endsAt", note, "updatedAt")
           SELECT $1, $2, id, tier, 'admin_grant', now(), now() + make_interval(days => $3), 'İlk kurulum', now()
           FROM plans WHERE code = 'plus'`,
          [randomUUID(), id, PLUS_DAYS],
        );
        if (rowCount !== 1) throw new Error('Premium Plus paketi bulunamadı.');
      }
      console.log(id ? 'Premium Plus kullanıcı hesabı açıldı.' : 'Premium Plus kullanıcısı zaten kayıtlı, dokunulmadı.');
    }
    await db.query('COMMIT');
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}
