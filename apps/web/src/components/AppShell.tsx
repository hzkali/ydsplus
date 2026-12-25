'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { DEFAULT_PLAN_FEATURES } from '@ydsplus/shared';
import { useAuth } from '@/lib/auth';
import { useDayProgress } from '@/lib/progress';
import { GoalRing, TierBadge } from './ui';

const NAV = [
  { href: '/bugun', label: 'Bugün', icon: '🏠' },
  { href: '/pratik', label: 'Pratik', icon: '✏️' },
  { href: '/kelime', label: 'Kelime', icon: '🔤', soon: true },
  { href: '/deneme', label: 'Deneme', icon: '⏱️', soon: true },
  { href: '/premium', label: 'Premium', icon: '⭐' },
  { href: '/profil', label: 'Profil', icon: '👤' },
];

export const DAILY_QUESTION_GOAL = 20;

/** Web: sol kenar menüsü + sağda günlük hedef paneli (taslak: UI bileşenleri). */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, user, entitlement, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname()!;
  const progress = useDayProgress();

  useEffect(() => {
    if (ready && !user) router.replace(`/giris?next=${encodeURIComponent(pathname)}`);
  }, [ready, user, router, pathname]);

  if (!ready || !user) return <div className="p-10 text-center opacity-60">Yükleniyor…</div>;

  const tier = entitlement?.tier ?? 'free';
  const dailyLimit = DEFAULT_PLAN_FEATURES[tier].dailyQuestions;

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-primary-200 p-5 md:flex">
        <Link href="/bugun" className="mb-8 font-heading text-2xl font-extrabold text-primary-600">
          YDS<span className="text-ink">Plus</span>
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.href);
            return n.soon ? (
              <span key={n.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-ink/40">
                <span>{n.icon}</span>
                {n.label}
                <span className="ml-auto rounded-full bg-primary-50 px-2 text-[10px] font-semibold text-primary-500">Yakında</span>
              </span>
            ) : (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition ${
                  active ? 'bg-primary-50 text-primary-700' : 'hover:bg-primary-50/60'
                }`}
              >
                <span>{n.icon}</span>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto space-y-3 text-sm">
          <div className="truncate opacity-70">{user.email}</div>
          <button onClick={signOut} className="text-primary-600 hover:underline">
            Çıkış yap
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 pb-24 md:p-8">{children}</main>

      <aside className="hidden w-72 shrink-0 space-y-4 p-5 lg:block">
        <div className="card flex flex-col items-center gap-3">
          <div className="flex w-full items-center justify-between gap-2">
            <h3 className="font-bold whitespace-nowrap">Günlük hedef</h3>
            <TierBadge tier={tier} />
          </div>
          <GoalRing value={progress.answered} goal={DAILY_QUESTION_GOAL} label="soru" />
          <p className="text-center text-sm opacity-70">
            {progress.answered >= DAILY_QUESTION_GOAL
              ? 'Bugünkü hedefini tamamladın 🎉'
              : `${DAILY_QUESTION_GOAL - progress.answered} soru daha çöz, hedefini tamamla.`}
          </p>
          {dailyLimit !== null && (
            <p className="w-full rounded-xl bg-primary-50 px-3 py-2 text-center text-xs text-primary-700">
              Ücretsiz katman: günde {dailyLimit} soru ({Math.max(0, dailyLimit - progress.answered)} kaldı)
            </p>
          )}
        </div>
        {tier === 'free' && (
          <Link href="/premium" className="card block bg-gradient-to-br from-primary-600 to-primary-700 text-white">
            <div className="font-heading text-lg font-extrabold">Premium’a geç</div>
            <p className="mt-1 text-sm text-white/85">Sınırsız soru, reklamsız, e-YDS arayüz modu. 7 gün ücretsiz.</p>
          </Link>
        )}
      </aside>

      {/* Mobil web için alt navigasyon */}
      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-primary-200 bg-white py-2 md:hidden">
        {NAV.filter((n) => !n.soon).map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`flex flex-col items-center text-xs ${pathname.startsWith(n.href) ? 'text-primary-600' : 'opacity-60'}`}
          >
            <span className="text-lg">{n.icon}</span>
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
