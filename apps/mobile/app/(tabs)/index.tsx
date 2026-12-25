import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { formatDateTr, SOURCE_LABELS_TR } from '@ydsplus/shared';
import { useAuth } from '../../src/auth';
import { AdBanner, Button, GoalBar, TierBadge } from '../../src/components';
import { DAILY_QUESTION_GOAL, useProgress } from '../../src/progress';
import { colors, ui } from '../../src/theme';

export default function TodayScreen() {
  const { user, entitlement, refreshEntitlement } = useAuth();
  const progress = useProgress();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const firstName = user?.name?.split(' ')[0];

  async function onRefresh() {
    setRefreshing(true);
    await refreshEntitlement();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={ui.screen} edges={['top']}>
      <ScrollView contentContainerStyle={ui.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={ui.h1}>Merhaba{firstName ? `, ${firstName}` : ''} 👋</Text>
          {entitlement && <TierBadge tier={entitlement.tier} />}
        </View>
        {entitlement?.source && (
          <Text style={ui.muted}>
            {SOURCE_LABELS_TR[entitlement.source]} · bitiş: {formatDateTr(entitlement.ends_at)}
          </Text>
        )}

        <View style={ui.card}>
          <Text style={ui.h2}>Günlük hedef</Text>
          <GoalBar value={progress.answered} goal={DAILY_QUESTION_GOAL} />
        </View>

        <View style={[ui.card, { backgroundColor: colors.primary[50], borderColor: colors.primary[200] }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary[700], letterSpacing: 0.5 }}>SIRADAKİ DERS</Text>
          <Text style={ui.h2}>Karışık pratik seti · 5 soru</Text>
          <Text style={ui.muted}>Kelime, gramer ve bağlaç — her sorudan sonra açıklamalı çözüm.</Text>
          <Button title="Başla" onPress={() => router.push({ pathname: '/dersler', params: { modul: 'karisik', set: '' } })} />
        </View>

        <AdBanner />

        <View style={ui.card}>
          <Text style={ui.h2}>Günün kelimeleri</Text>
          {[
            ['replicate', 'tekrarlamak'],
            ['versatile', 'çok yönlü'],
            ['put off', 'ertelemek'],
          ].map(([w, m]) => (
            <View key={w} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{w}</Text>
              <Text style={ui.muted}>{m}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
