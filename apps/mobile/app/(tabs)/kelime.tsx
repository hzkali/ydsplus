import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ui } from '../../src/theme';

export default function VocabScreen() {
  return (
    <SafeAreaView style={ui.screen} edges={['top']}>
      <View style={ui.content}>
        <Text style={ui.h1}>Kelime</Text>
        <View style={ui.card}>
          <Text style={ui.h2}>Yakında 🔤</Text>
          <Text style={ui.muted}>
            Akademik kelime listeleri, sesli telaffuz ve aralıklı tekrar (FSRS) kartları. Ücretsiz katmanda günde 20 kart.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
