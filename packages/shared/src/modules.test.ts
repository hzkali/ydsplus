import { describe, expect, it } from 'vitest';
import { findStudyModule, MIXED_MODULE, questionCount, SET_SIZE, STUDY_MODULES } from './modules';
import { OPTION_LETTERS } from './sample-questions';

const all = [MIXED_MODULE, ...STUDY_MODULES].flatMap((m) => m.sets.flat());

describe('çalışma modülleri', () => {
  it('5 modül, benzersiz slug ve soru kimlikleri', () => {
    expect(STUDY_MODULES).toHaveLength(5);
    expect(new Set(STUDY_MODULES.map((m) => m.slug)).size).toBe(5);
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
  });

  it.each(STUDY_MODULES)('$title: 6 + 100 soru, 10 soruluk setler', (m) => {
    expect(questionCount(m)).toBe(106);
    expect(m.sets.map((s) => s.length)).toEqual([6, ...Array(10).fill(SET_SIZE)]);
  });

  it('her sorunun dolu, 5 farklı seçeneği ve açıklaması var', () => {
    for (const x of all) {
      const opts = OPTION_LETTERS.map((l) => x.options[l]?.trim());
      expect(opts.every(Boolean), x.id).toBe(true);
      expect(new Set(opts).size, x.id).toBe(5);
      expect(x.explanation.trim(), x.id).toBeTruthy();
    }
  });

  it('aynı soru iki kez yazılmamış', () => {
    const keys = all.map((x) => `${x.passage ?? ''}|${x.body}|${x.options[x.correct]}`);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  it.each(STUDY_MODULES)('$title: 10 soruluk setlerde doğru cevaplar A–E arasında dengeli', (m) => {
    for (const set of m.sets.slice(1)) {
      for (const l of OPTION_LETTERS) expect(set.filter((x) => x.correct === l)).toHaveLength(2);
    }
  });

  it('gramer ve cümle tamamlama sorularında tek boşluk var', () => {
    for (const slug of ['gramer', 'cumle-tamamlama']) {
      for (const x of findStudyModule(slug)!.sets.flat()) expect(x.body.split('----'), x.id).toHaveLength(2);
    }
  });

  it('cloze metinlerinde sorulan her boşluk var; okuma sorularının metni var', () => {
    for (const x of findStudyModule('cloze-test')!.sets.flat()) {
      expect(x.passage, x.id).toContain(`${/^\(\d\)/.exec(x.body)![0]}----`);
    }
    for (const x of findStudyModule('okuma')!.sets.flat()) expect(x.passage, x.id).toBeTruthy();
  });

  it('kelime sorularında geçen sözcük metinde var', () => {
    for (const x of findStudyModule('okuma')!.sets.flat()) {
      const w = /^The (?:word|phrase) "([^"]+)"/.exec(x.body);
      if (w) expect(x.passage, x.id).toContain(w[1]);
    }
  });

  it('slug ile bulur, bilinmeyende undefined döner', () => {
    expect(findStudyModule('okuma')?.title).toBe('Okuma Parçası');
    expect(findStudyModule('yok')).toBeUndefined();
  });
});
