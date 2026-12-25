// Web, admin ve mobil istemcilerin ortak kullandığı tipli API istemcisi.
import type { Tier, PlanFeatures } from './plans';
import type { EntitlementSource, EntitlementStatus } from './entitlement';

export interface MeEntitlement {
  tier: Tier;
  ends_at: string | null;
  source: EntitlementSource | null;
  ads_enabled: boolean;
}

export interface EntitlementRow {
  id: string;
  tier: Tier;
  source: EntitlementSource;
  status: EntitlementStatus;
  startsAt: string;
  endsAt: string | null;
  note?: string | null;
  createdAt?: string;
  grantedBy?: { email: string } | null;
}

export interface PublicPlan {
  code: string;
  tier: Tier;
  name: string;
  features: PlanFeatures;
  priceMonthlyTry: number | null;
  priceYearlyTry: number | null;
  trialDays: number;
  stripePriceIds: string[];
}

export interface AuthResult {
  accessToken: string;
  user: { id: string; email: string; name: string | null };
}

/** Admin uçları ResolvedEntitlement'ı olduğu gibi (camelCase) döner. */
export interface AdminEffective {
  tier: Tier;
  endsAt: string | null;
  source: EntitlementSource | null;
  adsEnabled: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
  suspendedAt: string | null;
}

export interface GiftCodeRow {
  id: string;
  code: string;
  durationDays: number | null;
  usageLimit: number | null;
  usedCount?: number;
  expiresAt: string | null;
  campaign?: string | null;
  disabled?: boolean;
  plan?: { code: string };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getToken?: () => string | null | Promise<string | null>;
  /** 401 geldiğinde (örn. oturumu kapat) */
  onUnauthorized?: () => void;
}

export function createApiClient(opts: ApiClientOptions) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = opts.getToken ? await opts.getToken() : null;
    const res = await fetch(opts.baseUrl.replace(/\/$/, '') + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : undefined;
    if (!res.ok) {
      if (res.status === 401) opts.onUnauthorized?.();
      const msg = Array.isArray(data?.message) ? data.message.join(', ') : (data?.message ?? `Hata ${res.status}`);
      throw new ApiError(res.status, msg, data?.error);
    }
    return data as T;
  }

  const q = encodeURIComponent;

  return {
    register: (b: { email: string; password: string; name?: string; referralCode?: string }) =>
      request<AuthResult>('POST', '/auth/register', b),
    login: (b: { email: string; password: string }) => request<AuthResult>('POST', '/auth/login', b),
    plans: () => request<PublicPlan[]>('GET', '/plans'),
    me: {
      entitlement: () => request<MeEntitlement>('GET', '/me/entitlement'),
      entitlements: () => request<EntitlementRow[]>('GET', '/me/entitlements'),
    },
    redeemGiftCode: (code: string) =>
      request<{ tier: Tier; starts_at: string; ends_at: string | null }>('POST', '/gift-codes/redeem', { code }),
    stripeCheckout: (priceId: string) => request<{ url: string }>('POST', '/billing/stripe/checkout', { priceId }),
    admin: {
      searchUsers: (query: string) => request<AdminUser[]>('GET', `/admin/users?q=${q(query)}`),
      userGrants: (userId: string) =>
        request<{ effective: AdminEffective; entitlements: EntitlementRow[] }>(
          'GET',
          `/admin/users/${q(userId)}/grants`,
        ),
      createGrant: (userId: string, b: { planCode: string; days?: number; note: string }) =>
        request<EntitlementRow>('POST', `/admin/users/${q(userId)}/grants`, b),
      extendGrant: (id: string, b: { days: number; note: string }) =>
        request<EntitlementRow>('POST', `/admin/grants/${q(id)}/extend`, b),
      revokeGrant: (id: string, b: { note: string }) => request<EntitlementRow>('POST', `/admin/grants/${q(id)}/revoke`, b),
      createGiftCodes: (b: {
        planCode: string;
        count: number;
        durationDays?: number;
        usageLimit?: number;
        expiresAt?: string;
        newUsersOnly?: boolean;
        emailDomain?: string;
        campaign?: string;
      }) => request<GiftCodeRow[]>('POST', '/admin/gift-codes/batch', b),
      listGiftCodes: (campaign?: string) =>
        request<(GiftCodeRow & { _count: { redemptions: number } })[]>(
          'GET',
          `/admin/gift-codes${campaign ? `?campaign=${q(campaign)}` : ''}`,
        ),
      disableGiftCode: (id: string) => request<GiftCodeRow>('POST', `/admin/gift-codes/${q(id)}/disable`),
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

export const TIER_LABELS_TR: Record<Tier, string> = { free: 'Ücretsiz', premium: 'Premium', plus: 'Premium Plus' };

export const SOURCE_LABELS_TR: Record<EntitlementSource, string> = {
  stripe: 'Web aboneliği',
  app_store: 'App Store',
  play: 'Google Play',
  admin_grant: 'Hediye',
  gift_code: 'Hediye kodu',
  org: 'Kurum',
  referral: 'Davet ödülü',
};

/** GG.AA.YYYY */
export function formatDateTr(iso: string | Date | null): string {
  if (!iso) return 'süresiz';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}
