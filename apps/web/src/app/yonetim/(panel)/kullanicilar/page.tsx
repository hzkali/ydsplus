'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ApiError, formatDateTr, type AdminUser } from '@ydsplus/shared';
import { useAdmin } from '@/lib/admin-auth';

export default function UsersPage() {
  const { api } = useAdmin();
  const [q, setQ] = useState('');
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setUsers(await api.admin.searchUsers(q));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Arama başarısız.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-3xl font-extrabold">Kullanıcılar</h1>
      <form onSubmit={search} className="flex gap-3">
        <input
          className="input"
          placeholder="E-posta veya kullanıcı ID (en az 3 karakter)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          minLength={3}
          required
        />
        <button className="btn-primary shrink-0" disabled={busy}>
          {busy ? 'Aranıyor…' : 'Ara'}
        </button>
      </form>
      {error && <p className="text-sm font-medium text-error">{error}</p>}

      {users && (
        <div className="card overflow-hidden p-0">
          {users.length === 0 ? (
            <p className="p-5 text-sm opacity-60">Sonuç yok.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-primary-50 text-xs uppercase tracking-wide text-primary-700">
                <tr>
                  <th className="px-5 py-3">E-posta</th>
                  <th className="px-5 py-3">Ad</th>
                  <th className="px-5 py-3">Kayıt</th>
                  <th className="px-5 py-3">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-50">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-primary-50/50">
                    <td className="px-5 py-3">
                      <Link href={`/yonetim/kullanicilar/${u.id}`} className="font-medium text-primary-700 hover:underline">
                        {u.email}
                      </Link>
                    </td>
                    <td className="px-5 py-3">{u.name ?? '—'}</td>
                    <td className="px-5 py-3">{formatDateTr(u.createdAt)}</td>
                    <td className="px-5 py-3">{u.suspendedAt ? <span className="text-error">Askıda</span> : 'Aktif'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
