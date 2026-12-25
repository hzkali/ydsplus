'use client';

import Link from 'next/link';
import { MIXED_MODULE, questionCount, STUDY_MODULES } from '@ydsplus/shared';
import { AdSlot } from '@/components/ui';

export default function PracticePage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold">Pratik</h1>
        <p className="mt-1 text-sm opacity-60">Bir YDS modülü seç; her sorudan sonra açıklamalı çözümü gör.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {[...STUDY_MODULES, MIXED_MODULE].map((m) => (
          <Link
            key={m.slug}
            href={`/pratik/${m.slug}`}
            className="card flex items-start gap-4 transition hover:border-primary-500 hover:bg-primary-50"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-50 text-2xl" aria-hidden>
              {m.icon}
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold">{m.title}</h2>
              <p className="mt-1 text-sm opacity-70">{m.description}</p>
              <span className="mt-2 block text-xs font-semibold text-primary-700">{questionCount(m)} soru{m.sets.length > 1 && ` · ${m.sets.length} set`}</span>
            </div>
          </Link>
        ))}
      </div>
      <AdSlot />
    </div>
  );
}
