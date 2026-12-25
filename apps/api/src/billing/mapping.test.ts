import { describe, expect, it } from 'vitest';
import { addDays } from '@ydsplus/shared';
import { mapRevenueCatEvent, mapStripeSubscription, revenueCatSource } from './mapping.js';

const now = new Date('2027-01-10T12:00:00Z');
const periodEnd = addDays(now, 30);

describe('mapStripeSubscription', () => {
  it('aktif ve deneme dönemindeki abonelik dönem sonuna kadar geçerli', () => {
    for (const status of ['active', 'trialing']) {
      expect(mapStripeSubscription({ status, cancelAtPeriodEnd: false, currentPeriodEnd: periodEnd }, now, null)).toEqual({
        status: 'active',
        endsAt: periodEnd,
      });
    }
  });

  it('dönem sonunda iptal → cancelled ama dönem sonuna kadar geçerli', () => {
    expect(mapStripeSubscription({ status: 'active', cancelAtPeriodEnd: true, currentPeriodEnd: periodEnd }, now, null)).toEqual({
      status: 'cancelled',
      endsAt: periodEnd,
    });
  });

  it('başarısız ödeme → 3 günlük ek süre, sonraki olaylar uzatmaz', () => {
    const first = mapStripeSubscription({ status: 'past_due', cancelAtPeriodEnd: false, currentPeriodEnd: periodEnd }, now, null);
    expect(first).toEqual({ status: 'grace', endsAt: addDays(now, 3) });
    const later = mapStripeSubscription(
      { status: 'past_due', cancelAtPeriodEnd: false, currentPeriodEnd: periodEnd },
      addDays(now, 2),
      first,
    );
    expect(later?.endsAt).toEqual(addDays(now, 3));
  });

  it('iptal edilmiş abonelik hemen biter; tamamlanmamış ilk ödeme hak açmaz', () => {
    expect(mapStripeSubscription({ status: 'canceled', cancelAtPeriodEnd: false, currentPeriodEnd: periodEnd }, now, null)).toEqual({
      status: 'expired',
      endsAt: now,
    });
    expect(mapStripeSubscription({ status: 'incomplete', cancelAtPeriodEnd: false, currentPeriodEnd: periodEnd }, now, null)).toBeNull();
  });
});

describe('mapRevenueCatEvent', () => {
  const base = { id: 'e1', app_user_id: 'u1', product_id: 'ydsplus_premium_monthly', store: 'APP_STORE' };

  it('satın alma ve yenileme son kullanma tarihine kadar aktif', () => {
    const exp = periodEnd.getTime();
    expect(mapRevenueCatEvent({ ...base, type: 'INITIAL_PURCHASE', expiration_at_ms: exp }, now)).toEqual({
      status: 'active',
      endsAt: periodEnd,
    });
    expect(mapRevenueCatEvent({ ...base, type: 'CANCELLATION', expiration_at_ms: exp }, now)?.status).toBe('cancelled');
  });

  it('fatura sorunu → mağazanın ek süresi, yoksa 3 gün', () => {
    expect(mapRevenueCatEvent({ ...base, type: 'BILLING_ISSUE' }, now)).toEqual({ status: 'grace', endsAt: addDays(now, 3) });
  });

  it('hak durumunu değiştirmeyen olaylar yok sayılır', () => {
    expect(mapRevenueCatEvent({ ...base, type: 'TEST' }, now)).toBeNull();
    expect(mapRevenueCatEvent({ ...base, type: 'TRANSFER' }, now)).toBeNull();
  });

  it('mağaza → kaynak', () => {
    expect(revenueCatSource('APP_STORE')).toBe('app_store');
    expect(revenueCatSource('PLAY_STORE')).toBe('play');
    expect(revenueCatSource('STRIPE')).toBeNull();
  });
});
