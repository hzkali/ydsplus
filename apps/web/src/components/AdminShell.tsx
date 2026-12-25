'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ROLE_LABELS_TR, useAdmin, type AdminRole } from '@/lib/admin-auth';

const NAV: { href: string; label: string; roles: AdminRole[]; soon?: boolean }[] = [
  { href: '/yonetim/kullanicilar', label: 'Kullanıcılar', roles: ['support'] },
  { href: '/yonetim/kodlar', label: 'Hediye ve kod merkezi', roles: ['marketing', 'support'] },
  { href: '/yonetim/icerik', label: 'İçerik (CMS)', roles: ['content_editor', 'content_reviewer'], soon: true },
  { href: '/yonetim/finans', label: 'Finans', roles: [], soon: true },
  { href: '/yonetim/denetim', label: 'Denetim kaydı', roles: [], soon: true },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, session, signOut, can } = useAdmin();
  const router = useRouter();
  const pathname = usePathname()!;

  useEffect(() => {
    if (ready && !session) router.replace('/yonetim/giris');
  }, [ready, session, router]);

  if (!ready || !session) return <div className="p-10 text-center opacity-60">Yükleniyor…</div>;

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-ink p-5 text-white">
        <div className="mb-8 font-heading text-xl font-extrabold">
          YDS<span className="text-primary-300">Plus</span> <span className="text-sm font-semibold text-teal">Admin</span>
        </div>
        <nav className="flex flex-col gap-1 text-sm">
          {NAV.filter((n) => can(...n.roles)).map((n) =>
            n.soon ? (
              <span key={n.href} className="flex justify-between rounded-lg px-3 py-2 text-white/35">
                {n.label} <span className="text-[10px]">yakında</span>
              </span>
            ) : (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-lg px-3 py-2 font-medium ${pathname.startsWith(n.href) ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'}`}
              >
                {n.label}
              </Link>
            ),
          )}
        </nav>
        <div className="mt-auto space-y-1 text-xs text-white/60">
          <div className="truncate">{session.email}</div>
          <div>{ROLE_LABELS_TR[session.role]}</div>
          <button onClick={signOut} className="pt-2 text-primary-300 hover:underline">
            Çıkış yap
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
