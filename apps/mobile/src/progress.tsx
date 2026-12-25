// Günlük ilerleme — pratik API'si gelene kadar uygulama belleğinde tutulur.
import { createContext, useCallback, useContext, useState } from 'react';

export const DAILY_QUESTION_GOAL = 20;

interface Progress {
  answered: number;
  correct: number;
  record: (correct: boolean) => void;
}

const Ctx = createContext<Progress | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState({ answered: 0, correct: 0 });
  const record = useCallback(
    (ok: boolean) => setState((s) => ({ answered: s.answered + 1, correct: s.correct + (ok ? 1 : 0) })),
    [],
  );
  return <Ctx.Provider value={{ ...state, record }}>{children}</Ctx.Provider>;
}

export function useProgress(): Progress {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useProgress yalnızca ProgressProvider içinde kullanılabilir');
  return ctx;
}
