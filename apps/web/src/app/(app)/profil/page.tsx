'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ApiError, formatDateTr, SOURCE_LABELS_TR, TIER_LABELS_TR, type EntitlementRow } from '@ydsplus/shared';
import { TierBadge } from '@/components/ui';
import { useAuth } from '@/lib/auth';

const STATUS_TR: Record<EntitlementRow['status'], string> = {
  active: 'Aktif',
  grace: 'Ödeme bekleniyor',
  cancelled: 'Yenilenmeyecek',
  revoked: 'İptal edildi',
  expired: 'Süresi doldu',
};

export default function ProfilePage() {
  const { api, user, entitlement, refreshEntitlement } = useAuth();
  const [history, setHistory] = useState<EntitlementRow[] | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function loadHistory() {
    try {
      setHistory(await api.me.entitlements());
    } catch {
      setHistory([]);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function redeem(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const r = await api.redeemGiftCode(code);
      setMessage({
        ok: true,
        text: `🎉 ${TIER_LABELS_TR[r.tier]} hesabına tanımlandı · bitiş: ${formatDateTr(r.ends_at)}`,
      });
      setCode('');
      await Promise.all([refreshEntitlement(), loadHistory()]);
    } catch (err) {
      setMessage({ ok: false, text: err instanceof ApiError ? err.message : 'Bir hata oluştu.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold">Profil</h1>

      <section className="card">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-bold">{user?.name ?? user?.email}</div>
            <div className="text-sm opacity-60">{user?.email}</div>
          </div>
          {entitlement && <TierBadge tier={entitlement.tier} />}
        </div>
        {entitlement?.source && (
          <p className="mt-4 rounded-xl bg-primary-50 px-4 py-3 text-sm">
            Paket kaynağı: <b>{SOURCE_LABELS_TR[entitlement.source]}</b> · bitiş: <b>{formatDateTr(entitlement.ends_at)}</b>
          </p>
        )}
        {entitlement?.tier === 'free' && (
          <Link href="/premium" className="btn-primary mt-4">
            Premium’a geç
          </Link>
        )}
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Hediye kodu</h2>
        <p className="mt-1 text-sm opacity-70">Kurumundan, çekilişten veya bir arkadaşından aldığın kodu gir.</p>
        <form onSubmit={redeem} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            className="input font-mono uppercase tracking-wider"
            placeholder="YDSPLUS-ABCD-1234"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            maxLength={64}
          />
          <button className="btn-primary shrink-0" disabled={busy || !code.trim()}>
            {busy ? 'Kontrol ediliyor…' : 'Kodu kullan'}
          </button>
        </form>
        {message && (
          <p className={`mt-3 text-sm font-medium ${message.ok ? 'text-success' : 'text-error'}`} role="status">
            {message.text}
          </p>
        )}
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Paket geçmişi</h2>
        {history === null ? (
          <p className="mt-3 text-sm opacity-60">Yükleniyor…</p>
        ) : history.length === 0 ? (
          <p className="mt-3 text-sm opacity-60">Henüz bir paket yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-primary-50">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="flex items-center gap-2">
                  <TierBadge tier={h.tier} />
                  {SOURCE_LABELS_TR[h.source]}
                </span>
                <span className="opacity-70">
                  {formatDateTr(h.startsAt)} → {formatDateTr(h.endsAt)} · {STATUS_TR[h.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
