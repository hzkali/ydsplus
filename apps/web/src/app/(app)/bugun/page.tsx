'use client';

import Link from 'next/link';
import { formatDateTr, SOURCE_LABELS_TR } from '@ydsplus/shared';
import { DAILY_QUESTION_GOAL } from '@/components/AppShell';
import { AdSlot, GoalRing, TierBadge } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useDayProgress } from '@/lib/progress';

export default function TodayPage() {
  const { user, entitlement } = useAuth();
  const progress = useDayProgress();
  const firstName = user?.name?.split(' ')[0];
  const accuracy = progress.answered ? Math.round((progress.correct / progress.answered) * 100) : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Merhaba{firstName ? `, ${firstName}` : ''} 👋</h1>
          <p className="mt-1 opacity-70">Bugünkü planın hazır. Küçük adımlar, her gün.</p>
        </div>
        {entitlement && (
          <div className="flex items-center gap-2 text-sm">
            <TierBadge tier={entitlement.tier} />
            {entitlement.source && (
              <span className="opacity-60">
                {SOURCE_LABELS_TR[entitlement.source]} · bitiş: {formatDateTr(entitlement.ends_at)}
              </span>
            )}
          </div>
        )}
      </header>

      <section className="grid gap-4 sm:grid-cols-3 lg:hidden">
        <div className="card flex justify-center">
          <GoalRing value={progress.answered} goal={DAILY_QUESTION_GOAL} label="günlük hedef" />
        </div>
      </section>

      <section className="card flex flex-col gap-4 bg-primary-50 sm:flex-row sm:items-center">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary-600 text-3xl">✏️</div>
        <div className="flex-1">
          <div className="text-xs font-semibold uppercase tracking-wide text-primary-700">Sıradaki ders</div>
          <h2 className="text-xl font-extrabold">Karışık pratik seti · 5 soru</h2>
          <p className="text-sm opacity-70">Kelime, gramer ve bağlaç — her sorudan sonra açıklamalı çözüm.</p>
        </div>
        <Link href="/pratik/karisik" className="btn-primary">
          Başla
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Bugün çözülen" value={String(progress.answered)} />
        <Stat label="Doğru oranı" value={accuracy === null ? '—' : `%${accuracy}`} />
        <Stat label="Tahmini puan" value="—" hint="Seviye testinden sonra" />
      </section>

      <AdSlot />

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h3 className="font-bold">Günün kelimeleri</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ['replicate', 'tekrarlamak, aynısını üretmek'],
              ['versatile', 'çok yönlü'],
              ['put off', 'ertelemek'],
            ].map(([w, m]) => (
              <li key={w} className="flex justify-between gap-3 border-b border-primary-50 pb-2 last:border-0">
                <b>{w}</b>
                <span className="opacity-70">{m}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 className="font-bold">Sınava kalan</h3>
          <p className="mt-3 text-sm opacity-70">
            Sınav tarihini seçtiğinde burada geri sayım ve tahmini puan grafiği görünecek.
          </p>
          <span className="mt-4 inline-block rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-500">
            Yakında: hedef ve sınav tarihi
          </span>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card">
      <div className="text-sm opacity-60">{label}</div>
      <div className="mt-1 font-heading text-3xl font-extrabold">{value}</div>
      {hint && <div className="mt-1 text-xs opacity-50">{hint}</div>}
    </div>
  );
}
