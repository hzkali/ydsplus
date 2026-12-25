'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  formatDateTr,
  SOURCE_LABELS_TR,
  SUPPORT_MAX_GRANT_DAYS,
  TIER_LABELS_TR,
  type AdminEffective,
  type EntitlementRow,
} from '@ydsplus/shared';
import { useAdmin } from '@/lib/admin-auth';

const DURATIONS: { label: string; days: number | null }[] = [
  { label: '7 gün', days: 7 },
  { label: '1 ay', days: 30 },
  { label: '3 ay', days: 90 },
  { label: '1 yıl', days: 365 },
  { label: 'Süresiz', days: null },
];

const STATUS_TR: Record<EntitlementRow['status'], string> = {
  active: 'Aktif',
  grace: 'Ek süre',
  cancelled: 'Yenilenmeyecek',
  revoked: 'İptal',
  expired: 'Bitti',
};

const PAID = ['stripe', 'app_store', 'play'];

export default function UserDetail() {
  const { id } = useParams<{ id: string }>()!;
  const { api, session } = useAdmin();
  const [data, setData] = useState<{ effective: AdminEffective; entitlements: EntitlementRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [planCode, setPlanCode] = useState<'premium' | 'plus'>('premium');
  const [days, setDays] = useState<number | null>(30);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const isSupport = session?.role !== 'super_admin';
  const allowed = (d: number | null) => !isSupport || (d !== null && d <= SUPPORT_MAX_GRANT_DAYS);

  const load = useCallback(async () => {
    try {
      setData(await api.admin.userGrants(id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Yüklenemedi.');
    }
  }, [api, id]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'İşlem başarısız.');
    } finally {
      setBusy(false);
    }
  }

  function grant(e: React.FormEvent) {
    e.preventDefault();
    run(
      () => api.admin.createGrant(id, { planCode, days: days ?? undefined, note }),
      `${TIER_LABELS_TR[planCode]} tanımlandı.`,
    ).then(() => setNote(''));
  }

  function extend(row: EntitlementRow) {
    const input = prompt('Kaç gün uzatılsın?', '30');
    const d = input ? Number(input) : NaN;
    if (!Number.isInteger(d) || d <= 0) return;
    const reason = prompt('Açıklama (denetim kaydı için):');
    if (!reason) return;
    run(() => api.admin.extendGrant(row.id, { days: d, note: reason }), `${d} gün uzatıldı.`);
  }

  function revoke(row: EntitlementRow) {
    const reason = prompt('İptal nedeni (denetim kaydı için):');
    if (!reason) return;
    run(() => api.admin.revokeGrant(row.id, { note: reason }), 'Hak iptal edildi.');
  }

  return (
    <div className="max-w-5xl space-y-6">
      <Link href="/yonetim/kullanicilar" className="text-sm text-primary-700 hover:underline">
        ← Kullanıcılar
      </Link>
      <h1 className="text-2xl font-extrabold">Kullanıcı · <span className="font-mono text-base opacity-60">{id}</span></h1>

      {error && <p className="rounded-xl bg-error/10 px-4 py-3 text-sm font-medium text-error">{error}</p>}
      {notice && <p className="rounded-xl bg-success/10 px-4 py-3 text-sm font-medium text-success">{notice}</p>}

      {data && (
        <section className="card flex flex-wrap items-center gap-6">
          <div>
            <div className="text-xs uppercase tracking-wide opacity-60">Etkin paket</div>
            <div className="font-heading text-2xl font-extrabold">{TIER_LABELS_TR[data.effective.tier]}</div>
          </div>
          <div className="text-sm">
            <div>Kaynak: <b>{data.effective.source ? SOURCE_LABELS_TR[data.effective.source] : '—'}</b></div>
            <div>Bitiş: <b>{data.effective.source ? formatDateTr(data.effective.endsAt) : '—'}</b></div>
            <div>Reklam: <b>{data.effective.adsEnabled ? 'Açık' : 'Kapalı'}</b></div>
          </div>
        </section>
      )}

      <section className="card">
        <h2 className="text-lg font-extrabold">Ücretsiz paket tanımla</h2>
        <p className="mt-1 text-sm opacity-60">
          Aktif ücretli aboneliği varsa hediye, aboneliğin bitişinden sonra başlar.
          {isSupport && ` Destek rolü en fazla ${SUPPORT_MAX_GRANT_DAYS} gün tanımlayabilir.`}
        </p>
        <form onSubmit={grant} className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['premium', 'plus'] as const).map((p) => (
              <button
                type="button"
                key={p}
                onClick={() => setPlanCode(p)}
                className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold ${planCode === p ? 'border-primary-600 bg-primary-50' : 'border-primary-200'}`}
              >
                {TIER_LABELS_TR[p]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {DURATIONS.map((d) => (
              <button
                type="button"
                key={d.label}
                disabled={!allowed(d.days)}
                onClick={() => setDays(d.days)}
                className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold disabled:opacity-30 ${days === d.days ? 'border-primary-600 bg-primary-50' : 'border-primary-200'}`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div>
            <label className="label" htmlFor="note">Açıklama (zorunlu, denetim kaydına yazılır)</label>
            <input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} required maxLength={500} placeholder="Örn. destek telafisi, influencer işbirliği" />
          </div>
          <button className="btn-primary" disabled={busy || !note.trim() || !allowed(days)}>
            {busy ? 'Kaydediliyor…' : 'Paketi tanımla'}
          </button>
        </form>
      </section>

      <section className="card overflow-hidden p-0">
        <h2 className="px-5 pt-5 text-lg font-extrabold">Tüm haklar</h2>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="bg-primary-50 text-xs uppercase tracking-wide text-primary-700">
            <tr>
              <th className="px-5 py-3">Paket</th>
              <th className="px-5 py-3">Kaynak</th>
              <th className="px-5 py-3">Başlangıç → bitiş</th>
              <th className="px-5 py-3">Durum</th>
              <th className="px-5 py-3">Tanımlayan / not</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-50">
            {data?.entitlements.map((row) => {
              const live = ['active', 'grace', 'cancelled'].includes(row.status);
              const editable = live && !PAID.includes(row.source);
              return (
                <tr key={row.id}>
                  <td className="px-5 py-3 font-medium">{TIER_LABELS_TR[row.tier]}</td>
                  <td className="px-5 py-3">{SOURCE_LABELS_TR[row.source]}</td>
                  <td className="px-5 py-3 tabular-nums">{formatDateTr(row.startsAt)} → {formatDateTr(row.endsAt)}</td>
                  <td className="px-5 py-3">{STATUS_TR[row.status]}</td>
                  <td className="max-w-56 truncate px-5 py-3 opacity-70" title={row.note ?? ''}>
                    {row.grantedBy?.email ?? '—'}
                    {row.note ? ` · ${row.note}` : ''}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    {editable && (
                      <>
                        {row.endsAt && (
                          <button onClick={() => extend(row)} disabled={busy} className="mr-3 font-semibold text-primary-700 hover:underline">
                            Uzat
                          </button>
                        )}
                        <button onClick={() => revoke(row)} disabled={busy} className="font-semibold text-error hover:underline">
                          İptal et
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {data && data.entitlements.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-4 opacity-60">Henüz bir hak yok.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
