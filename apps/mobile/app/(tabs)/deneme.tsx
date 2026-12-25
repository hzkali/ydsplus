import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ui } from '../../src/theme';

export default function MockExamScreen() {
  return (
    <SafeAreaView style={ui.screen} edges={['top']}>
      <View style={ui.content}>
        <Text style={ui.h1}>Deneme sınavı</Text>
        <View style={ui.card}>
          <Text style={ui.h2}>Yakında ⏱️</Text>
          <Text style={ui.muted}>
            80 soru, 180 dakika, ÖSYM dağılımı. Son 10 dakikada süre uyarısı. Ücretsiz katmanda ayda 1 deneme.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
