'use client';

import { useEffect, useState } from 'react';
import { ApiError, DEFAULT_PRICES_TRY, type PublicPlan } from '@ydsplus/shared';
import { useAuth } from '@/lib/auth';

type Interval = 'monthly' | 'yearly';

const FEATURE_ROWS: { label: string; free: string; premium: string; plus: string }[] = [
  { label: 'Günlük soru', free: '30', premium: 'Sınırsız', plus: 'Sınırsız' },
  { label: 'Deneme sınavı', free: 'Ayda 1', premium: 'Sınırsız', plus: 'Sınırsız + detaylı analiz' },
  { label: 'Reklam', free: 'Var', premium: 'Yok', plus: 'Yok' },
  { label: 'Çevrimdışı mod', free: '—', premium: '✓', plus: '✓' },
  { label: 'Video dersler', free: 'Tanıtım', premium: 'Tanıtım', plus: 'Tümü' },
  { label: 'AI asistan', free: '—', premium: 'Günde 5 mesaj', plus: 'Günde 50 mesaj' },
  { label: 'Canlı grup dersi', free: '—', premium: '—', plus: 'Haftada 1' },
];

export default function PremiumPage() {
  const { api, entitlement } = useAuth();
  const [plans, setPlans] = useState<PublicPlan[] | null>(null);
  const [interval, setBilling] = useState<Interval>('yearly');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    api.plans().then(setPlans).catch(() => setPlans([]));
  }, [api]);

  const priceOf = (code: 'premium' | 'plus') => {
    const p = plans?.find((x) => x.code === code);
    const fallback = DEFAULT_PRICES_TRY[code];
    return {
      monthly: p?.priceMonthlyTry ?? fallback.monthly,
      yearly: p?.priceYearlyTry ?? fallback.yearly,
      trial: p?.trialDays ?? fallback.trialDays,
      // seed sırası: [aylık, yıllık]
      priceId: p?.stripePriceIds[interval === 'monthly' ? 0 : 1],
    };
  };

  async function buy(code: 'premium' | 'plus') {
    setError(null);
    const { priceId } = priceOf(code);
    if (!priceId) {
      setError('Bu paket için ödeme henüz yapılandırılmadı (Stripe price ID eşleştirilmemiş).');
      return;
    }
    setBusy(code);
    try {
      const { url } = await api.stripeCheckout(priceId);
      window.location.href = url;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ödeme sayfası açılamadı.');
      setBusy(null);
    }
  }

  const current = entitlement?.tier ?? 'free';

  return (
    <div className="space-y-8">
      <header className="text-center">
        <h1 className="text-4xl font-extrabold">Hedef puanına daha hızlı ulaş</h1>
        <p className="mt-2 opacity-70">İstediğin zaman iptal et. Tüm cihazlarında geçerli.</p>
        <div className="mt-6 inline-flex rounded-full bg-primary-50 p-1">
          {(['monthly', 'yearly'] as const).map((i) => (
            <button
              key={i}
              onClick={() => setBilling(i)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                interval === i ? 'bg-white text-primary-700 shadow' : 'opacity-60'
              }`}
            >
              {i === 'monthly' ? 'Aylık' : 'Yıllık · ~%50 indirim'}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
        {(['premium', 'plus'] as const).map((code) => {
          const p = priceOf(code);
          const isPlus = code === 'plus';
          const price = interval === 'monthly' ? p.monthly : p.yearly;
          const isCurrent = current === code;
          return (
            <div key={code} className={`card relative flex flex-col ${isPlus ? 'border-2 border-gold' : 'border-2 border-primary-600'}`}>
              {isPlus && (
                <span className="absolute -top-3 right-5 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">
                  En kapsamlı
                </span>
              )}
              <h2 className="text-2xl font-extrabold">{isPlus ? 'Premium Plus' : 'Premium'}</h2>
              <div className="mt-3">
                <span className="font-heading text-4xl font-extrabold">{price.toLocaleString('tr-TR')} TL</span>
                <span className="opacity-60"> / {interval === 'monthly' ? 'ay' : 'yıl'}</span>
              </div>
              {interval === 'yearly' && (
                <div className="text-sm opacity-60">Aylık {Math.round(price / 12).toLocaleString('tr-TR')} TL’ye denk</div>
              )}
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {FEATURE_ROWS.filter((r) => r[code] !== '—').map((r) => (
                  <li key={r.label} className="flex gap-2">
                    <span className="text-success">✓</span>
                    <span>
                      {r.label}: <b>{r[code]}</b>
                    </span>
                  </li>
                ))}
              </ul>
              <button className="btn-primary mt-6" onClick={() => buy(code)} disabled={!!busy || isCurrent}>
                {isCurrent ? 'Mevcut paketin' : busy === code ? 'Yönlendiriliyor…' : `${p.trial} gün ücretsiz dene`}
              </button>
            </div>
          );
        })}
      </div>

      {error && <p className="text-center text-sm font-medium text-error">{error}</p>}

      <p className="text-center text-sm opacity-60">
        Sınavın yaklaşıyor mu? Tek seferlik <b>Sınav paketi</b>: 90 gün Premium, {DEFAULT_PRICES_TRY.examPack90Days} TL.
      </p>
    </div>
  );
}
