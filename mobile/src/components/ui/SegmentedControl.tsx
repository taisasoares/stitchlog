import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

export interface Segment<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface Props<T extends string> {
  label: string;
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ label, segments, value, onChange }: Props<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityLabel={label} accessibilityRole="tablist" style={[styles.row, { backgroundColor: colors.bgSubtle }]}>
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={segment.value}
            onPress={() => onChange(segment.value)}
            style={[styles.segment, selected && { backgroundColor: colors.bgCard }]}
          >
            <AppText numberOfLines={1} style={{ fontSize: 14, color: selected ? colors.textChip : colors.textMuted }} variant="label">
              {segment.label}{segment.count !== undefined ? ` (${segment.count})` : ''}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', padding: 4, borderRadius: 12, gap: 4 },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9, paddingHorizontal: 8 },
});
