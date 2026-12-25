import { OPTION_LETTERS, type OptionLetter, type SampleQuestion } from '../sample-questions';

/** Kararlı sözde rastgele sayı üreteci: aynı soru her zaman aynı şık sırasıyla görünür. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], next: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Format = 'full' | 'cloze' | 'untyped';

/**
 * "|" ile ayrılmış satırları soruya çevirir.
 * - full: konu|soru|doğru|4 yanlış|açıklama
 * - cloze: konu|doğru|4 yanlış|açıklama (soru metni boşluk numarasından üretilir)
 * - untyped: soru|doğru|4 yanlış|açıklama (konu parametreden gelir)
 * Her 5 soruluk grupta doğru cevap A–E'nin her birine bir kez düşer.
 */
export function parseQuestions(prefix: string, raw: string, format: Format, label = ''): SampleQuestion[] {
  const out: SampleQuestion[] = [];
  let seed = 0;
  for (const c of prefix) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  const next = random(seed);
  let passage: string | undefined;
  let blank = 0;
  let positions: OptionLetter[] = [];

  for (const line of raw.split('\n').map((l) => l.trim())) {
    if (!line) continue;
    if (line.startsWith('# ')) {
      passage = line.slice(2);
      blank = 0;
      continue;
    }
    const f = line.split('|');
    blank++;
    if (format === 'cloze') f.splice(1, 0, `(${blank}) numaralı boşluğa uygun ifadeyi seçin.`);
    if (format === 'untyped') f.unshift(label);
    if (f.length !== 8) throw new Error(`${prefix}: hatalı soru satırı (${f.length} alan): ${line}`);

    const [topic, body, answer, w1, w2, w3, w4, explanation] = f;
    if (positions.length === 0) positions = shuffle(OPTION_LETTERS, next);
    const correct = positions.pop()!;
    const wrong = shuffle([w1, w2, w3, w4], next);
    const options = Object.fromEntries(
      OPTION_LETTERS.map((l) => [l, l === correct ? answer : wrong.pop()!]),
    ) as Record<OptionLetter, string>;

    out.push({
      id: `${prefix}-${String(out.length + 1).padStart(3, '0')}`,
      typeLabel: label && label !== topic ? `${label} · ${topic}` : topic,
      body,
      options,
      correct,
      explanation,
      ...(passage && { passage }),
    });
  }
  return out;
}
