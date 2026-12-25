import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '../../src/theme';

const icon = (emoji: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
  };

/** Alt navigasyon (taslak): Ana sayfa, Dersler, Kelime, Deneme, Profil */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary[600],
        tabBarInactiveTintColor: colors.ink,
        tabBarLabelStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ana sayfa', tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="dersler" options={{ title: 'Dersler', tabBarIcon: icon('✏️') }} />
      <Tabs.Screen name="kelime" options={{ title: 'Kelime', tabBarIcon: icon('🔤') }} />
      <Tabs.Screen name="deneme" options={{ title: 'Deneme', tabBarIcon: icon('⏱️') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
