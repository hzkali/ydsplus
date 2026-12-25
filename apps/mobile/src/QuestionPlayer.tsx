import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { OPTION_LETTERS, type OptionLetter, type SampleQuestion } from '@ydsplus/shared';
import { Button } from './components';
import { useProgress } from './progress';
import { colors, radii, ui } from './theme';

/** Soru ekranı: üstte ilerleme, ortada soru, altta A–E, cevap sonrası geri bildirim ve açıklama. */
export function QuestionPlayer({ questions }: { questions: SampleQuestion[] }) {
  const { record } = useProgress();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<OptionLetter | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const q = questions[index];

  function choose(letter: OptionLetter) {
    if (selected) return;
    setSelected(letter);
    const ok = letter === q.correct;
    if (ok) setCorrect((c) => c + 1);
    record(ok);
  }

  function next() {
    if (index + 1 >= questions.length) return setDone(true);
    setIndex(index + 1);
    setSelected(null);
  }

  if (done) {
    return (
      <View style={[ui.card, { alignItems: 'center', gap: 12 }]}>
        <Text style={{ fontSize: 48 }}>{correct === questions.length ? '🏆' : '💪'}</Text>
        <Text style={ui.h2}>Set tamamlandı</Text>
        <Text style={ui.muted}>
          {questions.length} sorudan {correct} doğru
        </Text>
        <Button
          title="Tekrar çöz"
          onPress={() => {
            setIndex(0);
            setSelected(null);
            setCorrect(0);
            setDone(false);
          }}
        />
      </View>
    );
  }

  const answeredRight = selected === q.correct;

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.progressRow}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${((index + (selected ? 1 : 0)) / questions.length) * 100}%` }]} />
        </View>
        <Text style={ui.muted}>
          {index + 1}/{questions.length}
        </Text>
      </View>

      <View style={ui.card}>
        <Text style={styles.type}>{q.typeLabel}</Text>
        {q.passage && <Text style={styles.passage}>{q.passage}</Text>}
        <Text style={styles.body}>{q.body}</Text>
      </View>

      {OPTION_LETTERS.map((letter) => {
        const isCorrect = letter === q.correct;
        const isPicked = letter === selected;
        const state = !selected ? 'idle' : isCorrect ? 'right' : isPicked ? 'wrong' : 'dim';
        return (
          <Pressable
            key={letter}
            accessibilityRole="button"
            accessibilityLabel={`${letter}: ${q.options[letter]}`}
            onPress={() => choose(letter)}
            disabled={!!selected}
            style={({ pressed }) => [
              styles.option,
              pressed && { backgroundColor: colors.primary[50] },
              state === 'right' && { borderColor: colors.success, backgroundColor: '#E9F9EF' },
              state === 'wrong' && { borderColor: colors.error, backgroundColor: '#FDECEC' },
              state === 'dim' && { opacity: 0.5 },
            ]}
          >
            <View
              style={[
                styles.letter,
                state === 'right' && { backgroundColor: colors.success },
                state === 'wrong' && { backgroundColor: colors.error },
              ]}
            >
              <Text style={[styles.letterText, (state === 'right' || state === 'wrong') && { color: colors.white }]}>{letter}</Text>
            </View>
            <Text style={styles.optionText}>{q.options[letter]}</Text>
          </Pressable>
        );
      })}

      {selected && (
        <View style={[ui.card, { borderWidth: 2, borderColor: answeredRight ? colors.success : colors.error }]}>
          <Text style={answeredRight ? ui.success : ui.error}>
            {answeredRight ? '✓ Doğru!' : `✗ Yanlış — doğru cevap ${q.correct}`}
          </Text>
          <Text style={[ui.muted, { opacity: 0.85 }]}>{q.explanation}</Text>
          <Button title={index + 1 >= questions.length ? 'Sonucu gör' : 'Sıradaki soru'} onPress={next} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.primary[50], overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary[600], borderRadius: 5 },
  type: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary[50],
    color: colors.primary[700],
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  passage: { fontSize: 15, lineHeight: 23, color: colors.ink, backgroundColor: colors.primary[50], borderRadius: radii.button, padding: 12 },
  body: { fontSize: 17, lineHeight: 25, color: colors.ink },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: colors.primary[200],
    borderRadius: radii.button,
    padding: 12,
    backgroundColor: colors.white,
  },
  letter: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center' },
  letterText: { fontWeight: '800', color: colors.primary[700] },
  optionText: { flex: 1, fontSize: 16, color: colors.ink },
});
