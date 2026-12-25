// Entitlement (hak) çözümleme kuralları. Saf fonksiyonlar: API, testler ve
// gerektiğinde istemciler aynı mantığı kullanır. Premium kararı her zaman sunucuda verilir.

import { Tier, TIER_RANK } from './plans';

export const ENTITLEMENT_SOURCES = [
  'stripe',
  'app_store',
  'play',
  'admin_grant',
  'gift_code',
  'org',
  'referral',
] as const;
export type EntitlementSource = (typeof ENTITLEMENT_SOURCES)[number];

/** Ödeme ile gelen kaynaklar; hediyeler bunların bitişinden sonra başlar. */
export const PAID_SOURCES: readonly EntitlementSource[] = ['stripe', 'app_store', 'play'];

export type EntitlementStatus = 'active' | 'grace' | 'cancelled' | 'revoked' | 'expired';

export interface EntitlementLike {
  tier: Tier;
  source: EntitlementSource;
  startsAt: Date;
  /** null = süresiz */
  endsAt: Date | null;
  status: EntitlementStatus;
}

export interface ResolvedEntitlement {
  tier: Tier;
  endsAt: Date | null;
  source: EntitlementSource | null;
  adsEnabled: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/**
 * Şu anda geçerli mi? 'cancelled' (yenilenmeyecek ama dönem sonuna kadar geçerli)
 * ve 'grace' (ödeme başarısız, ek süre) hâlâ hak verir.
 */
export function isEffective(e: EntitlementLike, now: Date): boolean {
  if (e.status !== 'active' && e.status !== 'grace' && e.status !== 'cancelled') return false;
  if (e.startsAt.getTime() > now.getTime()) return false;
  return e.endsAt === null || e.endsAt.getTime() > now.getTime();
}

function endsLater(a: Date | null, b: Date | null): boolean {
  if (a === null) return b !== null;
  if (b === null) return false;
  return a.getTime() > b.getTime();
}

/** Geçerli hakların en yüksek katmanı kazanır; eşitlikte bitişi en geç olan. */
export function resolveEntitlement(list: EntitlementLike[], now: Date): ResolvedEntitlement {
  let best: EntitlementLike | null = null;
  for (const e of list) {
    if (!isEffective(e, now)) continue;
    if (
      best === null ||
      TIER_RANK[e.tier] > TIER_RANK[best.tier] ||
      (TIER_RANK[e.tier] === TIER_RANK[best.tier] && endsLater(e.endsAt, best.endsAt))
    ) {
      best = e;
    }
  }
  if (best === null) return { tier: 'free', endsAt: null, source: null, adsEnabled: true };
  return { tier: best.tier, endsAt: best.endsAt, source: best.source, adsEnabled: best.tier === 'free' };
}

/**
 * Hediye/ücretsiz hak başlangıcı: aktif ücretli abonelik varsa onun bitişinden
 * sonra başlar (üst üste binmez), yoksa hemen.
 */
export function computeGrantStart(list: EntitlementLike[], now: Date): Date {
  let start = now;
  for (const e of list) {
    if (!PAID_SOURCES.includes(e.source) || !isEffective(e, now) || e.endsAt === null) continue;
    if (e.endsAt.getTime() > start.getTime()) start = e.endsAt;
  }
  return start;
}

/** days = null → süresiz */
export function computeGrantWindow(
  list: EntitlementLike[],
  now: Date,
  days: number | null,
): { startsAt: Date; endsAt: Date | null } {
  const startsAt = computeGrantStart(list, now);
  return { startsAt, endsAt: days === null ? null : addDays(startsAt, days) };
}
