import type { LucideIcon } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

interface Props extends PropsWithChildren {
  icon: LucideIcon;
  kicker: string;
  title: string;
  summary?: string;
}

export function SectionBlock({ icon: Icon, kicker, title, summary, children }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.block, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
      <View style={styles.heading}>
        <View style={[styles.icon, { backgroundColor: colors.bgChip }]}>
          <Icon color={colors.textChip} size={22} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow">{kicker}</AppText>
          <AppText accessibilityRole="header" variant="heading">{title}</AppText>
          {summary && <AppText variant="muted">{summary}</AppText>}
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
