// Ödeme sağlayıcısı durumlarını entitlement durumuna çeviren saf fonksiyonlar.
import { addDays, EntitlementStatus, STRIPE_GRACE_PERIOD_DAYS } from '@ydsplus/shared';

export interface PaidState {
  status: EntitlementStatus;
  endsAt: Date;
}

// ───────────── Stripe ─────────────

export interface StripeSubLike {
  status: string; // active, trialing, past_due, unpaid, canceled, incomplete, incomplete_expired, paused
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: Date;
}

/**
 * Stripe aboneliğini hak durumuna çevirir. null → hak oluşturma/değiştirme (örn. ilk ödeme tamamlanmamış).
 * past_due: Stripe dönemi zaten ilerletmiş olur; hak dönem sonuna değil 3 günlük ek süreye kadar verilir.
 */
export function mapStripeSubscription(
  sub: StripeSubLike,
  now: Date,
  existing: { status: EntitlementStatus; endsAt: Date | null } | null,
): PaidState | null {
  switch (sub.status) {
    case 'active':
    case 'trialing':
      return { status: sub.cancelAtPeriodEnd ? 'cancelled' : 'active', endsAt: sub.currentPeriodEnd };
    case 'past_due': {
      // Ek süre ilk başarısız ödemede başlar; sonraki webhook'lar onu uzatmaz.
      if (existing?.status === 'grace' && existing.endsAt) return { status: 'grace', endsAt: existing.endsAt };
      const graceEnd = addDays(now, STRIPE_GRACE_PERIOD_DAYS);
      return { status: 'grace', endsAt: graceEnd < sub.currentPeriodEnd ? graceEnd : sub.currentPeriodEnd };
    }
    case 'incomplete':
      return null;
    default: // canceled, unpaid, incomplete_expired, paused
      return { status: 'expired', endsAt: existing?.endsAt && existing.endsAt < now ? existing.endsAt : now };
  }
}

// ───────────── RevenueCat ─────────────

export interface RevenueCatEvent {
  id: string;
  type: string;
  app_user_id: string;
  original_app_user_id?: string;
  product_id?: string;
  store?: string; // APP_STORE, PLAY_STORE, ...
  expiration_at_ms?: number | null;
  grace_period_expiration_at_ms?: number | null;
  original_transaction_id?: string | null;
  environment?: string;
}

export function revenueCatSource(store: string | undefined): 'app_store' | 'play' | null {
  if (store === 'APP_STORE' || store === 'MAC_APP_STORE') return 'app_store';
  if (store === 'PLAY_STORE') return 'play';
  return null;
}

/** null → bu olay hak durumunu değiştirmez (TEST, TRANSFER, SUBSCRIBER_ALIAS vb.) */
export function mapRevenueCatEvent(ev: RevenueCatEvent, now: Date): PaidState | null {
  const expiration = ev.expiration_at_ms ? new Date(ev.expiration_at_ms) : null;
  switch (ev.type) {
    case 'INITIAL_PURCHASE':
    case 'RENEWAL':
    case 'PRODUCT_CHANGE':
    case 'UNCANCELLATION':
    case 'NON_RENEWING_PURCHASE':
    case 'SUBSCRIPTION_EXTENDED':
      return expiration ? { status: 'active', endsAt: expiration } : null;
    case 'CANCELLATION':
      // Yenileme kapandı; dönem sonuna kadar geçerli
      return expiration ? { status: 'cancelled', endsAt: expiration } : null;
    case 'BILLING_ISSUE': {
      const grace = ev.grace_period_expiration_at_ms
        ? new Date(ev.grace_period_expiration_at_ms)
        : addDays(now, STRIPE_GRACE_PERIOD_DAYS);
      return { status: 'grace', endsAt: grace };
    }
    case 'EXPIRATION':
      return { status: 'expired', endsAt: expiration && expiration < now ? expiration : now };
    default:
      return null;
  }
}
