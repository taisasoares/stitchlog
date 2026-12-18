import { Check, ChevronDown, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { runAfterModalClose } from './modalTiming';
import type { SelectOption } from './SelectField';

interface Props {
  label: string;
  options: SelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  summary?: string;
  action?: { label: string; onSelect: () => void };
  emptyText?: string;
}

export function MultiSelect({ label, options, values, onChange, placeholder, summary, action, emptyText }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  function toggle(value: string) {
    onChange(values.includes(value) ? values.filter((current) => current !== value) : [...values, value]);
  }

  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityLabel={`${label}: ${summary ?? placeholder ?? 'nenhuma'}`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[styles.field, { backgroundColor: colors.bgField, borderColor: colors.border }]}
      >
        <AppText style={{ flex: 1, color: summary ? colors.text : colors.textMuted }}>{summary ?? placeholder ?? label}</AppText>
        <ChevronDown color={colors.textMuted} size={18} />
      </Pressable>
      <BottomSheet onClose={() => setOpen(false)} open={open}>
        <AppText variant="heading">{label}</AppText>
        <ScrollView>
          {options.length === 0 && <AppText variant="muted">{emptyText ?? 'Nada cadastrado ainda.'}</AppText>}
          {options.map((option) => {
            const selected = values.includes(option.value);
            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                key={option.value}
                onPress={() => toggle(option.value)}
                style={styles.option}
              >
                <AppText style={{ flex: 1 }}>{option.label}</AppText>
                <View style={styles.check}>{selected && <Check color={colors.bgPrimary} size={20} />}</View>
              </Pressable>
            );
          })}
          {action && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setOpen(false);
                runAfterModalClose(action.onSelect);
              }}
              style={styles.option}
            >
              <Plus color={colors.textLink} size={20} />
              <AppText style={{ flex: 1, color: colors.textLink }} variant="label">{action.label}</AppText>
            </Pressable>
          )}
        </ScrollView>
        <Button label="Concluir" onPress={() => setOpen(false)} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8 },
  check: { width: 24, alignItems: 'center' },
});
