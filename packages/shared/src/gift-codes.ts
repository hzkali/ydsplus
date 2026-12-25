// Hediye kodu kuralları: üretim, normalize etme ve kullanım doğrulaması.

export const GIFT_CODE_PREFIX = 'YDSPLUS';
// Karışabilecek karakterler (0/O, 1/I/L) yok.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateGiftCode(prefix: string = GIFT_CODE_PREFIX): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
  return `${prefix}-${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

/** Kullanıcı girdisi: boşluk/küçük harf/tire farkları tolere edilir. */
export function normalizeGiftCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const prefix = GIFT_CODE_PREFIX;
  if (raw.startsWith(prefix) && raw.length === prefix.length + 8) {
    const body = raw.slice(prefix.length);
    return `${prefix}-${body.slice(0, 4)}-${body.slice(4)}`;
  }
  return input.trim().toUpperCase();
}

export interface GiftCodeRules {
  expiresAt: Date | null;
  /** null = sınırsız */
  usageLimit: number | null;
  usedCount: number;
  newUsersOnly: boolean;
  /** Örn. "ogr.edu.tr" — e-posta bu alan adıyla (veya alt alan adıyla) bitmeli */
  emailDomain: string | null;
  disabled: boolean;
}

export interface RedeemingUser {
  email: string;
  /** Daha önce herhangi bir entitlement'ı oldu mu (ücretli, hediye vb.) */
  hasEntitlementHistory: boolean;
  alreadyRedeemedThisCode: boolean;
}

export type RedeemError =
  | 'CODE_DISABLED'
  | 'CODE_EXPIRED'
  | 'CODE_LIMIT_REACHED'
  | 'NEW_USERS_ONLY'
  | 'EMAIL_DOMAIN_NOT_ALLOWED'
  | 'ALREADY_REDEEMED';

export function validateRedemption(code: GiftCodeRules, user: RedeemingUser, now: Date): RedeemError | null {
  if (code.disabled) return 'CODE_DISABLED';
  if (code.expiresAt !== null && code.expiresAt.getTime() <= now.getTime()) return 'CODE_EXPIRED';
  if (user.alreadyRedeemedThisCode) return 'ALREADY_REDEEMED';
  if (code.usageLimit !== null && code.usedCount >= code.usageLimit) return 'CODE_LIMIT_REACHED';
  if (code.newUsersOnly && user.hasEntitlementHistory) return 'NEW_USERS_ONLY';
  if (code.emailDomain !== null && !emailMatchesDomain(user.email, code.emailDomain)) {
    return 'EMAIL_DOMAIN_NOT_ALLOWED';
  }
  return null;
}

export function emailMatchesDomain(email: string, domain: string): boolean {
  const d = domain.toLowerCase().replace(/^@/, '');
  const host = email.toLowerCase().split('@')[1] ?? '';
  return host === d || host.endsWith('.' + d);
}

export const REDEEM_ERROR_MESSAGES_TR: Record<RedeemError | 'CODE_NOT_FOUND' | 'TOO_MANY_ATTEMPTS', string> = {
  CODE_NOT_FOUND: 'Kod bulunamadı.',
  CODE_DISABLED: 'Bu kod artık geçerli değil.',
  CODE_EXPIRED: 'Bu kodun süresi dolmuş.',
  CODE_LIMIT_REACHED: 'Bu kodun kullanım limiti dolmuş.',
  NEW_USERS_ONLY: 'Bu kod yalnızca yeni kullanıcılar içindir.',
  EMAIL_DOMAIN_NOT_ALLOWED: 'Bu kod e-posta adresinin alan adı için geçerli değil.',
  ALREADY_REDEEMED: 'Bu kodu zaten kullandın.',
  TOO_MANY_ATTEMPTS: 'Çok fazla hatalı deneme. Lütfen bir saat sonra tekrar dene.',
};
