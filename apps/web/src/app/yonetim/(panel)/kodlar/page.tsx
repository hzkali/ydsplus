'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError, formatDateTr, TIER_LABELS_TR, type GiftCodeRow } from '@ydsplus/shared';
import { useAdmin } from '@/lib/admin-auth';

type ListedCode = GiftCodeRow & { _count: { redemptions: number } };

function downloadCsv(codes: GiftCodeRow[], name: string) {
  const rows = [['kod', 'sure_gun', 'kullanim_limiti', 'son_tarih'], ...codes.map((c) => [c.code, c.durationDays ?? 'süresiz', c.usageLimit ?? 'sınırsız', c.expiresAt ? formatDateTr(c.expiresAt) : ''])];
  const blob = new Blob(['\uFEFF' + rows.map((r) => r.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name || 'hediye-kodlari'}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function GiftCodesPage() {
  const { api, can } = useAdmin();
  const canCreate = can('marketing');

  const [form, setForm] = useState({
    planCode: 'premium',
    count: 10,
    durationDays: '30',
    usageLimit: '1',
    expiresAt: '',
    newUsersOnly: false,
    emailDomain: '',
    campaign: '',
  });
  const [created, setCreated] = useState<GiftCodeRow[] | null>(null);
  const [list, setList] = useState<ListedCode[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setList(await api.admin.listGiftCodes());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Kodlar yüklenemedi.');
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const codes = await api.admin.createGiftCodes({
        planCode: form.planCode,
        count: Number(form.count),
        durationDays: form.durationDays ? Number(form.durationDays) : undefined,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
        expiresAt: form.expiresAt ? new Date(form.expiresAt + 'T23:59:59').toISOString() : undefined,
        newUsersOnly: form.newUsersOnly,
        emailDomain: form.emailDomain || undefined,
        campaign: form.campaign || undefined,
      });
      setCreated(codes);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Kod üretilemedi.');
    } finally {
      setBusy(false);
    }
  }

  async function disable(id: string) {
    if (!confirm('Bu kod devre dışı bırakılsın mı? Kullanılmış haklar etkilenmez.')) return;
    try {
      await api.admin.disableGiftCode(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'İşlem başarısız.');
    }
  }

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm({ ...form, [k]: v });

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-3xl font-extrabold">Hediye ve kod merkezi</h1>
      {error && <p className="rounded-xl bg-error/10 px-4 py-3 text-sm font-medium text-error">{error}</p>}

      {canCreate && (
        <section className="card">
          <h2 className="text-lg font-extrabold">Kod üret</h2>
          <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label">Paket</label>
              <select className="input" value={form.planCode} onChange={(e) => set('planCode', e.target.value)}>
                <option value="premium">Premium</option>
                <option value="plus">Premium Plus</option>
              </select>
            </div>
            <div>
              <label className="label">Adet (1–1000)</label>
              <input className="input" type="number" min={1} max={1000} required value={form.count} onChange={(e) => set('count', Number(e.target.value))} />
            </div>
            <div>
              <label className="label">Süre (gün, boş = süresiz)</label>
              <input className="input" type="number" min={1} value={form.durationDays} onChange={(e) => set('durationDays', e.target.value)} />
            </div>
            <div>
              <label className="label">Kullanım limiti (boş = sınırsız)</label>
              <input className="input" type="number" min={1} value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} />
            </div>
            <div>
              <label className="label">Son kullanma tarihi</label>
              <input className="input" type="date" value={form.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} />
            </div>
            <div>
              <label className="label">E-posta alan adı</label>
              <input className="input" placeholder="örn. edu.tr" value={form.emailDomain} onChange={(e) => set('emailDomain', e.target.value)} />
            </div>
            <div>
              <label className="label">Kampanya adı</label>
              <input className="input" placeholder="örn. ocak-cekilis" value={form.campaign} onChange={(e) => set('campaign', e.target.value)} />
            </div>
            <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium">
              <input type="checkbox" checked={form.newUsersOnly} onChange={(e) => set('newUsersOnly', e.target.checked)} />
              Sadece yeni kullanıcılar
            </label>
            <div className="sm:col-span-2 lg:col-span-4">
              <button className="btn-primary" disabled={busy}>
                {busy ? 'Üretiliyor…' : `${form.count} kod üret`}
              </button>
            </div>
          </form>

          {created && (
            <div className="mt-6 rounded-xl bg-primary-50 p-4">
              <div className="flex items-center justify-between">
                <b>{created.length} kod üretildi</b>
                <button className="btn-secondary py-2 text-sm" onClick={() => downloadCsv(created, form.campaign)}>
                  CSV indir
                </button>
              </div>
              <div className="mt-3 grid max-h-48 grid-cols-2 gap-1 overflow-auto font-mono text-sm sm:grid-cols-3">
                {created.map((c) => (
                  <span key={c.id}>{c.code}</span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="card overflow-hidden p-0">
        <h2 className="px-5 pt-5 text-lg font-extrabold">Son kodlar ve kullanım</h2>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="bg-primary-50 text-xs uppercase tracking-wide text-primary-700">
            <tr>
              <th className="px-5 py-3">Kod</th>
              <th className="px-5 py-3">Paket</th>
              <th className="px-5 py-3">Süre</th>
              <th className="px-5 py-3">Kullanım</th>
              <th className="px-5 py-3">Son tarih</th>
              <th className="px-5 py-3">Kampanya</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-50">
            {list?.map((c) => (
              <tr key={c.id} className={c.disabled ? 'opacity-40' : ''}>
                <td className="px-5 py-3 font-mono">{c.code}</td>
                <td className="px-5 py-3">{c.plan ? TIER_LABELS_TR[c.plan.code as 'premium' | 'plus'] ?? c.plan.code : '—'}</td>
                <td className="px-5 py-3">{c.durationDays ? `${c.durationDays} gün` : 'süresiz'}</td>
                <td className="px-5 py-3 tabular-nums">
                  {c._count.redemptions} / {c.usageLimit ?? '∞'}
                </td>
                <td className="px-5 py-3">{c.expiresAt ? formatDateTr(c.expiresAt) : '—'}</td>
                <td className="px-5 py-3">{c.campaign ?? '—'}</td>
                <td className="px-5 py-3 text-right">
                  {canCreate && !c.disabled && (
                    <button onClick={() => disable(c.id)} className="font-semibold text-error hover:underline">
                      Devre dışı
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {list && list.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-4 opacity-60">Henüz kod yok.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
