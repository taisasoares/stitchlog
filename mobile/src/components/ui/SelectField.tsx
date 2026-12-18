import { Check, ChevronDown, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { runAfterModalClose } from './modalTiming';

export interface SelectOption {
  label: string;
  value: string;
}

interface Props {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  variant?: 'chip' | 'field';
  error?: string;
  action?: { label: string; onSelect: () => void };
}

export function SelectField({ label, options, value, onChange, placeholder, variant = 'chip', error, action }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const active = value !== '';

  const sheet = (
    <BottomSheet onClose={() => setOpen(false)} open={open}>
      <AppText variant="heading">{label}</AppText>
      <ScrollView>
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              key={option.value}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              style={styles.option}
            >
              <AppText style={{ flex: 1 }}>{option.label}</AppText>
              <View style={styles.check}>{isSelected && <Check color={colors.bgPrimary} size={20} />}</View>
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
    </BottomSheet>
  );

  if (variant === 'field') {
    return (
      <View style={{ gap: 6 }}>
        <AppText variant="label">{label}</AppText>
        <Pressable
          accessibilityLabel={`${label}: ${selected?.label ?? placeholder ?? 'nenhum'}`}
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          style={[styles.field, { backgroundColor: colors.bgField, borderColor: error ? colors.borderError : colors.border }]}
        >
          <AppText style={{ flex: 1, color: selected ? colors.text : colors.textMuted }}>{selected?.label ?? placeholder ?? label}</AppText>
          <ChevronDown color={colors.textMuted} size={18} />
        </Pressable>
        {error && <AppText accessibilityRole="alert" variant="error">{error}</AppText>}
        {sheet}
      </View>
    );
  }

  return (
    <>
      <Pressable
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder ?? 'nenhum'}`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[styles.button, { backgroundColor: active ? colors.bgChip : colors.bgField, borderColor: active ? colors.borderFocus : colors.border }]}
      >
        <AppText style={{ fontSize: 14, color: active ? colors.textChip : colors.text }}>{active ? selected?.label : placeholder ?? label}</AppText>
        <ChevronDown color={active ? colors.textChip : colors.textMuted} size={16} />
      </Pressable>
      {sheet}
    </>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8 },
  check: { width: 24, alignItems: 'center' },
});
