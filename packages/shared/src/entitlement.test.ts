import { describe, expect, it } from 'vitest';
import { addDays, computeGrantWindow, EntitlementLike, resolveEntitlement } from './entitlement';

const now = new Date('2027-01-10T12:00:00Z');
const e = (over: Partial<EntitlementLike>): EntitlementLike => ({
  tier: 'premium',
  source: 'stripe',
  startsAt: addDays(now, -10),
  endsAt: addDays(now, 20),
  status: 'active',
  ...over,
});

describe('resolveEntitlement', () => {
  it('hak yoksa ücretsiz ve reklamlı', () => {
    expect(resolveEntitlement([], now)).toEqual({ tier: 'free', endsAt: null, source: null, adsEnabled: true });
  });

  it('en yüksek katman kazanır', () => {
    const r = resolveEntitlement([e({}), e({ tier: 'plus', source: 'admin_grant', endsAt: addDays(now, 2) })], now);
    expect(r.tier).toBe('plus');
    expect(r.source).toBe('admin_grant');
    expect(r.adsEnabled).toBe(false);
  });

  it('aynı katmanda bitişi en geç olan (süresiz en geç) seçilir', () => {
    const r = resolveEntitlement([e({}), e({ source: 'admin_grant', endsAt: null })], now);
    expect(r.source).toBe('admin_grant');
    expect(r.endsAt).toBeNull();
  });

  it('süresi dolmuş, iptal edilmiş veya henüz başlamamış haklar sayılmaz', () => {
    const r = resolveEntitlement(
      [
        e({ endsAt: addDays(now, -1) }),
        e({ status: 'revoked' }),
        e({ status: 'expired' }),
        e({ startsAt: addDays(now, 1) }),
      ],
      now,
    );
    expect(r.tier).toBe('free');
  });

  it('ek süre (grace) ve dönem sonuna kadar iptal edilmiş abonelik hak verir', () => {
    expect(resolveEntitlement([e({ status: 'grace', endsAt: addDays(now, 3) })], now).tier).toBe('premium');
    expect(resolveEntitlement([e({ status: 'cancelled' })], now).tier).toBe('premium');
  });
});

describe('computeGrantWindow', () => {
  it('ücretli abonelik yoksa hediye hemen başlar', () => {
    const w = computeGrantWindow([], now, 30);
    expect(w.startsAt).toEqual(now);
    expect(w.endsAt).toEqual(addDays(now, 30));
  });

  it('aktif ücretli abonelik varsa hediye onun bitişinden sonra başlar', () => {
    const paidEnd = addDays(now, 20);
    const w = computeGrantWindow([e({ endsAt: paidEnd })], now, 7);
    expect(w.startsAt).toEqual(paidEnd);
    expect(w.endsAt).toEqual(addDays(paidEnd, 7));
  });

  it('başka hediyeler ve bitmiş abonelikler başlangıcı ertelemez', () => {
    const w = computeGrantWindow(
      [e({ source: 'admin_grant', endsAt: addDays(now, 50) }), e({ endsAt: addDays(now, -1) })],
      now,
      7,
    );
    expect(w.startsAt).toEqual(now);
  });

  it('süresiz hediye', () => {
    expect(computeGrantWindow([], now, null).endsAt).toBeNull();
  });
});
