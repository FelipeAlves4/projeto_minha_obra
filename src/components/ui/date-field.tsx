import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { displayDate, maskDate, today, yesterday } from '@/database/purchase-types';
import { colors } from '@/theme/minha-obra';

export function DateField({ accessibilityLabel = 'Data', value, onChange, disabled = false }: {
  accessibilityLabel?: string; value: string; onChange: (value: string) => void; disabled?: boolean;
}) {
  const shortcuts = [{ label: 'Hoje', date: displayDate(today()) }, { label: 'Ontem', date: displayDate(yesterday()) }];
  return <View style={styles.field}>
    <Text style={styles.label}>Quando?</Text>
    <View style={styles.row}>{shortcuts.map(shortcut => {
      const checked = value === shortcut.date;
      return <Pressable key={shortcut.label} accessibilityRole="radio" accessibilityState={{ checked, disabled }} disabled={disabled}
        onPress={() => onChange(shortcut.date)} style={[styles.shortcut, checked && styles.selected]}>
        <Text style={styles.label}>{checked ? '✓ ' : ''}{shortcut.label}</Text>
      </Pressable>;
    })}</View>
    <TextInput accessibilityLabel={accessibilityLabel} keyboardType="number-pad" selectTextOnFocus editable={!disabled} maxLength={10}
      value={value} onChangeText={text => onChange(maskDate(text))} placeholder="dia/mês/ano" placeholderTextColor={colors.muted} style={styles.input} />
  </View>;
}
const styles = StyleSheet.create({
  field: { gap: 8 }, row: { flexDirection: 'row', gap: 8 },
  label: { fontSize: 17, fontWeight: '600', color: colors.text },
  shortcut: { flex: 1, minHeight: 48, borderRadius: 12, padding: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surface },
  selected: { backgroundColor: colors.soft, borderColor: colors.primary },
  input: { minHeight: 56, fontSize: 18, color: colors.text, borderBottomWidth: 1, borderColor: colors.muted, padding: 10 },
});
