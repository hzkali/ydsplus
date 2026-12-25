import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@ydsplus/shared';
import { API_URL, useAuth } from '../src/auth';
import { Button } from '../src/components';
import { colors, ui } from '../src/theme';

export default function LoginScreen() {
  const { api, signIn } = useAuth();
  const [mode, setMode] = useState<'giris' | 'kayit'>('giris');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const r =
        mode === 'giris'
          ? await api.login({ email, password })
          : await api.register({ email, password, name: name || undefined, referralCode: referralCode || undefined });
      await signIn(r);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `Sunucuya ulaşılamadı (${API_URL}).`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[ui.screen, { backgroundColor: colors.primary[50] }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[ui.content, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled">
          <Text style={{ fontSize: 34, fontWeight: '800', color: colors.primary[600] }}>
            YDS<Text style={{ color: colors.ink }}>Plus</Text>
          </Text>
          <Text style={ui.muted}>YDS, e-YDS ve YÖKDİL’e her gün 20 dakikayla hazırlan.</Text>

          <View style={[ui.card, { gap: 12, marginTop: 12 }]}>
            <View style={{ flexDirection: 'row', backgroundColor: colors.primary[50], borderRadius: 12, padding: 4 }}>
              {(['giris', 'kayit'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setMode(m)}
                  style={{ flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', backgroundColor: mode === m ? colors.white : 'transparent' }}
                >
                  <Text style={{ fontWeight: '700', color: mode === m ? colors.primary[700] : colors.ink, opacity: mode === m ? 1 : 0.6 }}>
                    {m === 'giris' ? 'Giriş yap' : 'Kayıt ol'}
                  </Text>
                </Pressable>
              ))}
            </View>

            {mode === 'kayit' && <TextInput style={ui.input} placeholder="Ad soyad" value={name} onChangeText={setName} autoComplete="name" />}
            <TextInput
              style={ui.input}
              placeholder="E-posta"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <TextInput
              style={ui.input}
              placeholder={mode === 'kayit' ? 'Şifre (en az 8 karakter)' : 'Şifre'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'kayit' ? 'new-password' : 'current-password'}
            />
            {mode === 'kayit' && (
              <TextInput
                style={ui.input}
                placeholder="Davet kodu (isteğe bağlı)"
                value={referralCode}
                onChangeText={setReferralCode}
                autoCapitalize="characters"
              />
            )}
            {error && <Text style={ui.error}>{error}</Text>}
            <Button
              title={busy ? 'Lütfen bekle…' : mode === 'giris' ? 'Giriş yap' : 'Hesap oluştur'}
              onPress={submit}
              disabled={busy || !email || !password}
            />
          </View>
          <Text style={[ui.muted, { textAlign: 'center', fontSize: 12 }]}>Google ve Apple ile giriş yakında.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
