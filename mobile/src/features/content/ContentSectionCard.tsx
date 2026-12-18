import { StyleSheet, View } from 'react-native';
import { numberSection, type GlossaryEntry, type Section, type SectionNumbering } from '@web/domain/recipeContent';

import { AppText } from '../../components/ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { ContentNote } from './ContentNote';
import { StepList } from './StepList';

function sectionSummary(section: Section, { totalRows }: SectionNumbering): string {
  const rows =
    totalRows === null
      ? 'total de carreiras definido na execução'
      : totalRows > 0 && `${totalRows} ${totalRows === 1 ? 'carreira' : 'carreiras'}${section.units > 1 ? ' em cada' : ''}`;
  const units = section.units > 1 && `Faça ${section.units} unidades`;
  if (units && rows) return `${units} (${rows})`;
  return units || rows || '';
}

export function ContentSectionCard({ glossary, section }: { glossary: GlossaryEntry[]; section: Section }) {
  const { colors } = useTheme();
  const numbering = numberSection(section);
  const summary = sectionSummary(section, numbering);
  return (
    <View style={[styles.card, { backgroundColor: colors.bgField, borderColor: colors.borderSubtle }]}>
      <View>
        <AppText accessibilityRole="header" variant="heading">{section.name}</AppText>
        {summary !== '' && <AppText variant="muted">{summary}</AppText>}
      </View>
      {section.note && <ContentNote text={section.note} />}
      <StepList glossary={glossary} numbering={numbering} steps={section.steps} />
    </View>
  );
}

const styles = StyleSheet.create({ card: { gap: 12, padding: 14, borderRadius: 12, borderWidth: 1 } });
