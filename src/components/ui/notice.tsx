import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/minha-obra';

export function Notice({ text }: { text: string }) {
  if (!text) return null;
  return <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.box}>
    <Text accessible={false} style={styles.mark}>✓</Text>
    <Text style={styles.text}>{text}</Text>
  </View>;
}
const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 14, backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.accent },
  mark: { fontSize: 24, fontWeight: '700', color: colors.accent },
  text: { flex: 1, fontSize: 17, fontWeight: '600', color: colors.text },
});
