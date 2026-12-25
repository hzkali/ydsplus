import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { findStudyModule, MIXED_MODULE, questionCount, STUDY_MODULES } from '@ydsplus/shared';
import { QuestionPlayer } from '../../src/QuestionPlayer';
import { colors, ui } from '../../src/theme';

export default function LessonsScreen() {
  const router = useRouter();
  const { modul, set } = useLocalSearchParams<{ modul?: string; set?: string }>();
  const studyModule = findStudyModule(modul);
  const singleSet = studyModule?.sets.length === 1;
  const setNo = singleSet ? 1 : Number(set);
  const questions = studyModule?.sets[setNo - 1];

  return (
    <SafeAreaView style={ui.screen} edges={['top']}>
      {/* key: modül ya da set değişince sayfa en üstten başlar */}
      <ScrollView key={`${studyModule?.slug ?? 'liste'}-${questions ? setNo : 0}`} contentContainerStyle={ui.content}>
        {studyModule ? (
          <>
            <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.setParams(questions && !singleSet ? { set: '' } : { modul: '', set: '' })}>
              <Text style={{ color: colors.primary[600], fontWeight: '700' }}>← {questions && !singleSet ? 'Tüm setler' : 'Tüm modüller'}</Text>
            </Pressable>
            <Text style={ui.h1}>
              {studyModule.title}
              {questions && !singleSet ? ` · Set ${setNo}` : ''}
            </Text>
            {questions ? (
              <QuestionPlayer questions={questions} />
            ) : (
              studyModule.sets.map((s, i) => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  onPress={() => router.setParams({ set: String(i + 1) })}
                  style={({ pressed }) => [
                    ui.card,
                    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
                    pressed && { backgroundColor: colors.primary[50] },
                  ]}
                >
                  <Text style={ui.h2}>Set {i + 1}</Text>
                  <Text style={ui.muted}>{s.length} soru</Text>
                </Pressable>
              ))
            )}
          </>
        ) : (
          <>
            <Text style={ui.h1}>Pratik</Text>
            <Text style={ui.muted}>Bir YDS modülü seç; her sorudan sonra açıklamalı çözümü gör.</Text>
            {[...STUDY_MODULES, MIXED_MODULE].map((m) => (
              <Pressable
                key={m.slug}
                accessibilityRole="button"
                onPress={() => router.setParams({ modul: m.slug, set: '' })}
                style={({ pressed }) => [
                  ui.card,
                  { flexDirection: 'row', alignItems: 'center', gap: 14 },
                  pressed && { backgroundColor: colors.primary[50] },
                ]}
              >
                <Text style={{ fontSize: 28 }}>{m.icon}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={ui.h2}>{m.title}</Text>
                  <Text style={ui.muted}>{m.description}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary[700] }}>{questionCount(m)} soru</Text>
                </View>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
