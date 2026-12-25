import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, formatDateTr, SOURCE_LABELS_TR, TIER_LABELS_TR } from '@ydsplus/shared';
import { useAuth } from '../../src/auth';
import { Button, TierBadge } from '../../src/components';
import { colors, ui } from '../../src/theme';

export default function ProfileScreen() {
  const { api, user, entitlement, refreshEntitlement, signOut } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function redeem() {
    setBusy(true);
    setMessage(null);
    try {
      const r = await api.redeemGiftCode(code);
      setMessage({ ok: true, text: `🎉 ${TIER_LABELS_TR[r.tier]} tanımlandı · bitiş: ${formatDateTr(r.ends_at)}` });
      setCode('');
      await refreshEntitlement();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof ApiError ? err.message : 'Bir hata oluştu.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={ui.screen} edges={['top']}>
      <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        <Text style={ui.h1}>Profil</Text>

        <View style={ui.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', fontSize: 16, color: colors.ink }}>{user?.name ?? user?.email}</Text>
              <Text style={ui.muted}>{user?.email}</Text>
            </View>
            {entitlement && <TierBadge tier={entitlement.tier} />}
          </View>
          {entitlement?.source && (
            <Text style={[ui.muted, { backgroundColor: colors.primary[50], padding: 10, borderRadius: 10, overflow: 'hidden' }]}>
              Paket: {SOURCE_LABELS_TR[entitlement.source]} · bitiş: {formatDateTr(entitlement.ends_at)}
            </Text>
          )}
          {entitlement?.tier === 'free' && (
            // Mağaza kuralı: dijital abonelik uygulama içi satın alma ile satılır (RevenueCat paywall'ı eklenecek)
            <Text style={ui.muted}>Premium’a geçiş yakında uygulama içinden yapılabilecek.</Text>
          )}
        </View>

        <View style={ui.card}>
          <Text style={ui.h2}>Hediye kodu</Text>
          <Text style={ui.muted}>Kurumundan veya bir kampanyadan aldığın kodu gir.</Text>
          <TextInput
            style={[ui.input, { fontFamily: 'monospace', letterSpacing: 1 }]}
            placeholder="YDSPLUS-ABCD-1234"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Button title={busy ? 'Kontrol ediliyor…' : 'Kodu kullan'} onPress={redeem} disabled={busy || !code.trim()} />
          {message && <Text style={message.ok ? ui.success : ui.error}>{message.text}</Text>}
        </View>

        <Pressable onPress={signOut} accessibilityRole="button" style={{ alignSelf: 'center', padding: 12 }}>
          <Text style={{ color: colors.primary[600], fontWeight: '700' }}>Çıkış yap</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
