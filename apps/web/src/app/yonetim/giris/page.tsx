'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError } from '@ydsplus/shared';
import { useAdmin } from '@/lib/admin-auth';

export default function AdminLogin() {
  const { api, session, signIn } = useAdmin();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) router.replace('/yonetim/kullanicilar');
  }, [session, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.login({ email, password });
      if (!signIn(r)) setError('Bu hesabın admin yetkisi yok.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sunucuya ulaşılamadı.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ink p-5">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-8">
        <h1 className="text-2xl font-extrabold">
          YDS<span className="text-primary-600">Plus</span> Admin
        </h1>
        <div>
          <label className="label" htmlFor="email">E-posta</label>
          <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="pw">Şifre</label>
          <input id="pw" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="text-sm font-medium text-error" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </button>
        <p className="text-center text-xs opacity-50">İki adımlı doğrulama (2FA) yakında zorunlu olacak.</p>
      </form>
    </div>
  );
}
