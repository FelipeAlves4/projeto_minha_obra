import { Pressable, Text, StyleSheet } from 'react-native';
import { colors } from '@/theme/minha-obra';

export function PrimaryButton({ title, onPress, disabled = false, light = false }: {
  title: string; onPress: () => void; disabled?: boolean; light?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.button, light && styles.light, (pressed || disabled) && styles.dim]}>
    <Text style={[styles.label, light && styles.darkText]}>{title}</Text>
  </Pressable>;
}
export function SecondaryButton({ title, onPress, disabled = false, expanded }: {
  title: string; onPress: () => void; disabled?: boolean; expanded?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, expanded }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.secondary, (pressed || disabled) && styles.dim]}>
    <Text style={styles.secondaryLabel}>{title}</Text>
  </Pressable>;
}
const styles = StyleSheet.create({
  secondary: { minHeight: 48, borderRadius: 32, borderWidth: 1.5, borderColor: colors.accent, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 16 },
  secondaryLabel: { fontSize: 17, fontWeight: '600', color: colors.accent, textAlign: 'center' },
  button: { minHeight: 56, borderRadius: 32, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', padding: 16 },
  label: { fontSize: 17, fontWeight: '600', color: colors.white, textAlign: 'center' },
  light: { backgroundColor: colors.white }, darkText: { color: colors.primary }, dim: { opacity: 0.6 },
});
