import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from '../src/auth';
import { ProgressProvider } from '../src/progress';
import { colors } from '../src/theme';

function Gate() {
  const { ready, user } = useAuth();
  const segments = useSegments();

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary[600]} />
      </View>
    );
  }
  const onLogin = segments[0] === 'giris';
  if (!user && !onLogin) return <Redirect href="/giris" />;
  if (user && onLogin) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ProgressProvider>
        <StatusBar style="dark" />
        <Gate />
      </ProgressProvider>
    </AuthProvider>
  );
}
