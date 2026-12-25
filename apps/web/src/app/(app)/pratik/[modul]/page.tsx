'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { findStudyModule } from '@ydsplus/shared';
import { QuestionPlayer } from '@/components/QuestionPlayer';
import { AdSlot } from '@/components/ui';

export default function ModulePage() {
  const { modul } = useParams<{ modul: string }>()!;
  const studyModule = findStudyModule(modul);

  return (
    <div className="space-y-6">
      <header>
        <Link href="/pratik" className="text-sm font-semibold text-primary-600 hover:underline">
          ← Tüm modüller
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold">{studyModule?.title ?? 'Modül bulunamadı'}</h1>
        {studyModule && <p className="mt-1 text-sm opacity-60">{studyModule.description}</p>}
      </header>
      {studyModule?.sets.length === 1 && <QuestionPlayer questions={studyModule.sets[0]} />}
      {studyModule && studyModule.sets.length > 1 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {studyModule.sets.map((set, i) => (
            <Link
              key={i}
              href={`/pratik/${studyModule.slug}/${i + 1}`}
              className="card transition hover:border-primary-500 hover:bg-primary-50"
            >
              <h2 className="text-lg font-extrabold">Set {i + 1}</h2>
              <p className="mt-1 text-sm opacity-70">{set.length} soru</p>
            </Link>
          ))}
        </div>
      )}
      <AdSlot className="mx-auto max-w-2xl" />
    </div>
  );
}
