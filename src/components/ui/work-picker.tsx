import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Work } from '@/database/work-types';
import { SecondaryButton } from '@/components/ui/primary-button';
import { useAndroidBack } from '@/services/back';
import { colors } from '@/theme/minha-obra';
import { matchesSearch } from '@/utils/form';

// Com poucas obras, todas ficam à vista. Acima disso, só a escolhida.
const SHOW_ALL_UP_TO = 3;

export function WorkPicker({ works, value, onChange, disabled = false }: {
  works: Work[]; value: number | null; onChange: (id: number) => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  useAndroidBack(() => { if (!open) return false; setOpen(false); return true; });
  const long = works.length > SHOW_ALL_UP_TO;
  const selected = works.find(w => w.id === value);
  const option = (w: Work) => {
    const checked = w.id === value;
    return <Pressable key={w.id} accessibilityRole="radio" accessibilityState={{ checked, disabled }} disabled={disabled}
      onPress={() => { onChange(w.id); setOpen(false); setSearch(''); }} style={[styles.option, checked && styles.selected]}>
      <Text style={styles.title}>{checked ? '✓ ' : ''}{w.title}</Text>
      <Text style={styles.client}>{w.client_name}</Text>
    </Pressable>;
  };
  if (!long) return <>{works.map(option)}</>;
  if (!open) return <>
    {selected ? option(selected) : null}
    <SecondaryButton title={selected ? 'Trocar obra' : 'Escolher obra'} disabled={disabled} onPress={() => setOpen(true)} />
  </>;
  const found = works.filter(w => matchesSearch(w.title + ' ' + w.client_name, search));
  return <View style={styles.list}>
    <TextInput accessibilityLabel="Buscar obra" placeholder="Buscar obra ou cliente" placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} style={styles.input} />
    {found.map(option)}
    {found.length === 0 ? <Text style={styles.client}>Nenhuma obra encontrada.</Text> : null}
    <SecondaryButton title="Fechar lista" onPress={() => { setOpen(false); setSearch(''); }} />
  </View>;
}
const styles = StyleSheet.create({
  list: { gap: 8, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.line },
  option: { minHeight: 48, borderRadius: 12, padding: 12, backgroundColor: colors.surface, justifyContent: 'center' },
  selected: { backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.primary },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  client: { fontSize: 16, lineHeight: 23, color: colors.muted },
  input: { minHeight: 56, fontSize: 18, color: colors.text, borderBottomWidth: 1, borderColor: colors.muted, padding: 10 },
});
