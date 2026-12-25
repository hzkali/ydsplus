import { StyleSheet } from 'react-native';
import { colors, radii } from '@ydsplus/shared';

export { colors, radii };

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  h1: { fontSize: 28, fontWeight: '800', color: colors.ink },
  h2: { fontSize: 20, fontWeight: '800', color: colors.ink },
  muted: { fontSize: 14, color: colors.ink, opacity: 0.65, lineHeight: 20 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.primary[200],
    padding: 18,
    gap: 8,
  },
  btn: {
    backgroundColor: colors.primary[600],
    borderRadius: radii.button,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  btnPressed: { backgroundColor: colors.primary[700] },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  input: {
    borderWidth: 1,
    borderColor: colors.primary[200],
    borderRadius: radii.button,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  error: { color: colors.error, fontWeight: '600' },
  success: { color: colors.success, fontWeight: '600' },
});
