'use client';

// Günlük ilerleme — pratik API'si gelene kadar tarayıcıda tutulur.
import { useCallback, useEffect, useState } from 'react';

export interface DayProgress {
  answered: number;
  correct: number;
}

const key = () => `ydsplus:progress:${new Date().toISOString().slice(0, 10)}`;
const EVENT = 'ydsplus:progress';

function read(): DayProgress {
  try {
    return JSON.parse(localStorage.getItem(key()) ?? '') as DayProgress;
  } catch {
    return { answered: 0, correct: 0 };
  }
}

export function recordAnswer(correct: boolean) {
  const p = read();
  localStorage.setItem(key(), JSON.stringify({ answered: p.answered + 1, correct: p.correct + (correct ? 1 : 0) }));
  window.dispatchEvent(new Event(EVENT));
}

export function useDayProgress(): DayProgress {
  const [p, setP] = useState<DayProgress>({ answered: 0, correct: 0 });
  const update = useCallback(() => setP(read()), []);
  useEffect(() => {
    update();
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, [update]);
  return p;
}
