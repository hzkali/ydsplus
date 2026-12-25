// Soru bankası API'si (/practice) hazır olana kadar soru ekranını gösteren ÖRNEK sorular.
// Özgün olarak yazılmıştır; ÖSYM sorusu değildir.

export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export interface SampleQuestion {
  id: string;
  typeLabel: string;
  /** Okuma ve cloze sorularında sorunun üstünde gösterilen metin */
  passage?: string;
  body: string;
  options: Record<OptionLetter, string>;
  correct: OptionLetter;
  explanation: string;
}

export const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

export const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    id: 's1',
    typeLabel: 'Kelime',
    body: 'The researchers were unable to ---- the results of the earlier study, which raised doubts about its methodology.',
    options: { A: 'replicate', B: 'abandon', C: 'disguise', D: 'postpone', E: 'exaggerate' },
    correct: 'A',
    explanation:
      '"replicate" = (bir deneyi) tekrarlayıp aynı sonucu elde etmek. Önceki çalışmanın sonuçları tekrarlanamayınca yöntemine şüpheyle bakılır; anlam bütünlüğünü yalnızca A sağlar.',
  },
  {
    id: 's2',
    typeLabel: 'Gramer',
    body: 'By the time the new policy was announced, many companies ---- their pricing strategies.',
    options: { A: 'have changed', B: 'had already changed', C: 'will change', D: 'are changing', E: 'change' },
    correct: 'B',
    explanation:
      '"By the time + past simple" yapısı, ana cümlede geçmişteki bir andan önce tamamlanmış eylemi gösterir: past perfect (had + V3). Doğru cevap B.',
  },
  {
    id: 's3',
    typeLabel: 'Bağlaç',
    body: '---- the drug proved effective in laboratory tests, it caused serious side effects in clinical trials.',
    options: { A: 'Because', B: 'Unless', C: 'Although', D: 'As long as', E: 'Once' },
    correct: 'C',
    explanation:
      'İki cümle arasında zıtlık var: laboratuvarda etkili ↔ klinikte ciddi yan etki. Zıtlık bağlacı "Although" (-e rağmen) gerekir.',
  },
  {
    id: 's4',
    typeLabel: 'Edat / Phrasal verb',
    body: 'The committee decided to put ---- the final decision until more data became available.',
    options: { A: 'up', B: 'off', C: 'on', D: 'out', E: 'through' },
    correct: 'B',
    explanation: '"put off" = ertelemek. Daha fazla veri gelene kadar kararın ertelenmesi anlamı için B doğrudur.',
  },
  {
    id: 's5',
    typeLabel: 'Kelime',
    body: 'Despite its small size, the device is remarkably ----, capable of performing tasks that once required an entire computer lab.',
    options: { A: 'fragile', B: 'obsolete', C: 'versatile', D: 'redundant', E: 'reluctant' },
    correct: 'C',
    explanation:
      '"versatile" = çok yönlü, birçok işi yapabilen. "Despite its small size" ile kurulan zıtlık, cihazın beklenenden fazla iş yapabildiğini anlatır.',
  },
];
