import { ListChecks } from 'lucide-react-native';
import { View } from 'react-native';
import { STITCH_CATALOG, usedStitchIds, type RecipeContent } from '@web/domain/recipeContent';

import { AppText } from '../../components/ui/AppText';
import { SectionBlock } from '../../components/ui/SectionBlock';
import { useAsync } from '../../hooks/useAsync';
import { useReloadOnFocus } from '../../hooks/useReloadOnFocus';
import { getRecipeContent } from '../../services/contentApi';
import { ContentSectionCard } from './ContentSectionCard';

export function RecipeContentSection({ recipeId }: { recipeId: number }) {
  const { data, error, reload } = useAsync((signal) => getRecipeContent(recipeId, signal), recipeId);
  useReloadOnFocus(reload);
  const content = data?.content;
  const sections = content?.sections ?? [];

  return (
    <SectionBlock
      icon={ListChecks}
      kicker="Siga o fio"
      summary={content && sections.length > 0 ? `${sections.length} ${sections.length === 1 ? 'seção' : 'seções'}` : undefined}
      title="Passo a passo"
    >
      {error !== '' && <AppText accessibilityRole="alert" variant="error">{error}</AppText>}
      {!content && !error && <AppText variant="muted">Carregando passo a passo…</AppText>}
      {content && sections.length === 0 && (
        <View>
          <AppText variant="label">Nenhum passo a passo cadastrado</AppText>
          <AppText variant="muted">Edite a receita para criar as seções e carreiras.</AppText>
        </View>
      )}
      {content && sections.length > 0 && (
        <>
          <Legend content={content} />
          {sections.map((section) => <ContentSectionCard glossary={content.glossary} key={section.key} section={section} />)}
        </>
      )}
    </SectionBlock>
  );
}

function Legend({ content }: { content: RecipeContent }) {
  const used = usedStitchIds(content);
  const entries = [
    ...STITCH_CATALOG.filter(({ id }) => used.has(id)).map(({ abbreviation, name }) => ({ key: abbreviation, term: abbreviation, meaning: name, definition: null as string | null })),
    ...content.glossary.map(({ key, abbreviation, term, definition }) => ({ key, term: abbreviation ?? term, meaning: abbreviation ? term : null, definition })),
  ];
  if (entries.length === 0) return null;
  return (
    <View style={{ gap: 8 }}>
      <AppText variant="label">Abreviações e pontos</AppText>
      {entries.map((entry) => (
        <View key={entry.key}>
          <AppText>
            <AppText variant="label">{entry.term}</AppText>
            {entry.meaning ? `: ${entry.meaning}` : ''}
          </AppText>
          {entry.definition && <AppText variant="muted">{entry.definition}</AppText>}
        </View>
      ))}
    </View>
  );
}
