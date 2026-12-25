'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { findStudyModule } from '@ydsplus/shared';
import { QuestionPlayer } from '@/components/QuestionPlayer';
import { AdSlot } from '@/components/ui';

export default function SetPage() {
  const { modul, set } = useParams<{ modul: string; set: string }>()!;
  const studyModule = findStudyModule(modul);
  const setNo = Number(set);
  const questions = studyModule?.sets[setNo - 1];

  return (
    <div className="space-y-6">
      <header>
        <Link
          href={studyModule ? `/pratik/${studyModule.slug}` : '/pratik'}
          className="text-sm font-semibold text-primary-600 hover:underline"
        >
          ← {studyModule ? 'Tüm setler' : 'Tüm modüller'}
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold">
          {studyModule && questions ? `${studyModule.title} · Set ${setNo}` : 'Set bulunamadı'}
        </h1>
      </header>
      {questions && <QuestionPlayer key={`${modul}-${set}`} questions={questions} />}
      {/* Geçiş reklamı soru çözerken asla gösterilmez; banner yalnızca setin altında */}
      <AdSlot className="mx-auto max-w-2xl" />
    </div>
  );
}
