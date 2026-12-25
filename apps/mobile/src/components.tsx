import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import { TIER_LABELS_TR, type Tier } from '@ydsplus/shared';
import { useAuth } from './auth';
import { colors, radii, ui } from './theme';

export function Button({ title, disabled, ...rest }: PressableProps & { title: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [ui.btn, pressed && ui.btnPressed, disabled && { opacity: 0.5 }]}
      {...rest}
    >
      <Text style={ui.btnText}>{title}</Text>
    </Pressable>
  );
}

export function TierBadge({ tier }: { tier: Tier }) {
  const bg = tier === 'plus' ? '#FDF0C2' : tier === 'premium' ? '#D3F8F0' : colors.primary[50];
  const fg = tier === 'plus' ? '#8A6700' : tier === 'premium' ? '#0B6B58' : colors.primary[700];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{TIER_LABELS_TR[tier]}</Text>
    </View>
  );
}

/** Günlük hedef çubuğu */
export function GoalBar({ value, goal }: { value: number; goal: number }) {
  const pct = Math.min(1, goal ? value / goal : 0);
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: pct >= 1 ? colors.success : colors.primary[600] }]} />
      </View>
      <Text style={ui.muted}>
        {value} / {goal} soru {pct >= 1 ? '· hedef tamam 🎉' : ''}
      </Text>
    </View>
  );
}

/**
 * Reklam alanı — yalnızca API ads_enabled=true dediğinde.
 * Gerçek AdMob banner'ı (react-native-google-mobile-ads) geliştirme derlemesinde (dev build) eklenecek;
 * Premium kullanıcıda reklam SDK'si hiç başlatılmaz.
 */
export function AdBanner() {
  const { entitlement } = useAuth();
  if (!entitlement?.ads_enabled) return null;
  return (
    <View style={styles.ad}>
      <Text style={[ui.muted, { fontSize: 12 }]}>Reklam alanı (AdMob) · Premium ile reklamsız</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radii.pill, paddingHorizontal: 12, paddingVertical: 4, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '800' },
  track: { height: 12, borderRadius: 6, backgroundColor: colors.primary[50], overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6 },
  ad: {
    height: 60,
    borderRadius: radii.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
