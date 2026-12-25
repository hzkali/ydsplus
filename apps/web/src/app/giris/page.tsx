'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ApiError } from '@ydsplus/shared';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const params = useSearchParams()!;
  const router = useRouter();
  const { api, user, signIn } = useAuth();
  const [mode, setMode] = useState<'giris' | 'kayit'>(params.get('mod') === 'kayit' ? 'kayit' : 'giris');
  const [form, setForm] = useState({ name: '', email: '', password: '', referralCode: params.get('davet') ?? '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Yalnızca site içi yönlendirmeye izin ver
  const next = params.get('next');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/bugun';

  useEffect(() => {
    if (user) router.replace(target);
  }, [user, router, target]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result =
        mode === 'giris'
          ? await api.login({ email: form.email, password: form.password })
          : await api.register({
              email: form.email,
              password: form.password,
              name: form.name || undefined,
              referralCode: form.referralCode || undefined,
            });
      signIn(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sunucuya ulaşılamadı. API çalışıyor mu?');
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="grid min-h-screen place-items-center bg-primary-50 p-5">
      <div className="card w-full max-w-md p-8">
        <Link href="/" className="font-heading text-2xl font-extrabold text-primary-600">
          YDS<span className="text-ink">Plus</span>
        </Link>
        <div className="mt-6 grid grid-cols-2 rounded-xl bg-primary-50 p-1">
          {(['giris', 'kayit'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg py-2 text-sm font-semibold ${mode === m ? 'bg-white text-primary-700 shadow' : 'opacity-60'}`}
            >
              {m === 'giris' ? 'Giriş yap' : 'Kayıt ol'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'kayit' && (
            <div>
              <label className="label" htmlFor="name">Ad soyad</label>
              <input id="name" className="input" value={form.name} onChange={set('name')} autoComplete="name" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">E-posta</label>
            <input id="email" type="email" required className="input" value={form.email} onChange={set('email')} autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Şifre</label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === 'kayit' ? 8 : undefined}
              className="input"
              value={form.password}
              onChange={set('password')}
              autoComplete={mode === 'kayit' ? 'new-password' : 'current-password'}
            />
            {mode === 'kayit' && <p className="mt-1 text-xs opacity-60">En az 8 karakter</p>}
          </div>
          {mode === 'kayit' && (
            <div>
              <label className="label" htmlFor="ref">Davet kodu (isteğe bağlı)</label>
              <input id="ref" className="input uppercase" value={form.referralCode} onChange={set('referralCode')} />
              <p className="mt-1 text-xs opacity-60">Davet koduyla sen ve arkadaşın 7 gün Premium kazanırsınız.</p>
            </div>
          )}
          {error && <p className="text-sm font-medium text-error" role="alert">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'Lütfen bekle…' : mode === 'giris' ? 'Giriş yap' : 'Hesap oluştur'}
          </button>
        </form>
        <p className="mt-6 text-center text-xs opacity-50">Google ve Apple ile giriş yakında.</p>
      </div>
    </div>
  );
}
