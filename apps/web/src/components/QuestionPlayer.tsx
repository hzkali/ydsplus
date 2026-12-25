'use client';

import { useState } from 'react';
import { OPTION_LETTERS, type OptionLetter, type SampleQuestion } from '@ydsplus/shared';
import { recordAnswer } from '@/lib/progress';

/**
 * Soru ekranı (taslak): üstte ilerleme çubuğu, ortada soru, altta 5 seçenek (A–E),
 * cevap sonrası yeşil/kırmızı geri bildirim ve açıklama kartı.
 */
export function QuestionPlayer({ questions, onFinish }: { questions: SampleQuestion[]; onFinish?: (correct: number) => void }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<OptionLetter | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const q = questions[index];

  function choose(letter: OptionLetter) {
    if (selected) return;
    setSelected(letter);
    const ok = letter === q.correct;
    if (ok) setCorrectCount((c) => c + 1);
    recordAnswer(ok);
  }

  function next() {
    if (index + 1 >= questions.length) {
      setDone(true);
      onFinish?.(correctCount);
      return;
    }
    setIndex(index + 1);
    setSelected(null);
  }

  function restart() {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setDone(false);
  }

  if (done) {
    return (
      <div className="card mx-auto max-w-xl text-center">
        <div className="text-5xl">{correctCount === questions.length ? '🏆' : '💪'}</div>
        <h2 className="mt-3 text-2xl font-extrabold">Set tamamlandı</h2>
        <p className="mt-2 opacity-70">
          {questions.length} sorudan <b>{correctCount}</b> doğru
        </p>
        <button className="btn-primary mt-6" onClick={restart}>
          Tekrar çöz
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-primary-50">
          <div
            className="h-full rounded-full bg-primary-600 transition-all"
            style={{ width: `${((index + (selected ? 1 : 0)) / questions.length) * 100}%` }}
          />
        </div>
        <span className="text-sm font-semibold tabular-nums opacity-70">
          {index + 1}/{questions.length}
        </span>
      </div>

      <div className="card">
        <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">{q.typeLabel}</span>
        {q.passage && <p className="mt-4 rounded-xl bg-primary-50 p-4 leading-relaxed dark:bg-ink-dark">{q.passage}</p>}
        <p className="mt-4 text-lg leading-relaxed">{q.body}</p>
      </div>

      <div className="mt-4 grid gap-2.5">
        {OPTION_LETTERS.map((letter) => {
          const isCorrect = letter === q.correct;
          const isPicked = letter === selected;
          let style = 'border-primary-200 bg-white hover:border-primary-500 hover:bg-primary-50';
          if (selected) {
            if (isCorrect) style = 'border-success bg-success/10';
            else if (isPicked) style = 'border-error bg-error/10';
            else style = 'border-primary-200 bg-white opacity-60';
          }
          return (
            <button
              key={letter}
              onClick={() => choose(letter)}
              disabled={!!selected}
              className={`flex items-center gap-4 rounded-xl border-2 px-4 py-3 text-left transition ${style}`}
            >
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg font-bold ${
                  selected && isCorrect
                    ? 'bg-success text-white'
                    : selected && isPicked
                      ? 'bg-error text-white'
                      : 'bg-primary-50 text-primary-700'
                }`}
              >
                {letter}
              </span>
              <span>{q.options[letter]}</span>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className={`card mt-4 border-2 ${selected === q.correct ? 'border-success' : 'border-error'}`}>
          <div className={`font-bold ${selected === q.correct ? 'text-success' : 'text-error'}`}>
            {selected === q.correct ? '✓ Doğru!' : `✗ Yanlış — doğru cevap ${q.correct}`}
          </div>
          <p className="mt-2 leading-relaxed opacity-80">{q.explanation}</p>
          <div className="mt-4 flex justify-end">
            <button className="btn-primary" onClick={next}>
              {index + 1 >= questions.length ? 'Sonucu gör' : 'Sıradaki soru'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
