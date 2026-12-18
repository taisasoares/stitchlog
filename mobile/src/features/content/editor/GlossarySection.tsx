import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { upsert } from '@web/features/content/contentEdits';
import { plural } from '@web/domain/format';
import { CONTENT_LIMITS, glossaryLabel, glossaryUsage, type GlossaryEntry, type RecipeContent } from '@web/domain/recipeContent';

import { AppText } from '../../../components/ui/AppText';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { EditorModal } from '../../../components/ui/EditorSheet';
import { notify } from '../../../services/notify';
import { useTheme } from '../../../theme/useTheme';
import { GlossaryPage } from './GlossaryPage';

interface Props {
  content: RecipeContent;
  onChange: (glossary: GlossaryEntry[]) => void;
}

export function GlossarySection({ content, onChange }: Props) {
  const { colors } = useTheme();
  const { glossary } = content;
  const [target, setTarget] = useState<string | null>(null);
  const [removal, setRemoval] = useState<GlossaryEntry | null>(null);
  const editing = glossary.find(({ key }) => key === target);

  function askRemoval(entry: GlossaryEntry) {
    const uses = glossaryUsage(content, entry.key);
    if (uses === 0) setRemoval(entry);
    else notify.error(`“${entry.term}” é usado em ${plural(uses, 'instrução', 'instruções')}. Troque o ponto antes de excluir.`);
  }

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <AppText variant="label">Pontos personalizados</AppText>
          <AppText style={{ fontSize: 13 }} variant="muted">Pontos e termos desta receita que não estão no catálogo.</AppText>
        </View>
        <Pressable
          accessibilityLabel="Adicionar ponto personalizado"
          accessibilityRole="button"
          disabled={glossary.length >= CONTENT_LIMITS.glossaryEntries}
          onPress={() => setTarget('new')}
          style={[styles.add, { backgroundColor: colors.bgPrimary }]}
        >
          <Plus color={colors.textOnPrimary} size={20} />
        </Pressable>
      </View>

      {glossary.map((entry) => {
        const uses = glossaryUsage(content, entry.key);
        return (
          <View key={entry.key} style={[styles.row, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
            <View style={{ flex: 1 }}>
              <AppText variant="label">{glossaryLabel(entry)}</AppText>
              {entry.definition && <AppText variant="muted">{entry.definition}</AppText>}
              <AppText style={{ fontSize: 13 }} variant="muted">{uses === 0 ? 'Sem uso' : `Usado em ${plural(uses, 'instrução', 'instruções')}`}</AppText>
            </View>
            <Pressable accessibilityLabel={`Editar ponto ${entry.term}`} accessibilityRole="button" hitSlop={6} onPress={() => setTarget(entry.key)} style={styles.icon}>
              <Pencil color={colors.textMuted} size={19} />
            </Pressable>
            <Pressable accessibilityLabel={`Excluir ponto ${entry.term}`} accessibilityRole="button" hitSlop={6} onPress={() => askRemoval(entry)} style={styles.icon}>
              <Trash2 color={colors.textError} size={19} />
            </Pressable>
          </View>
        );
      })}

      {target !== null && (
        <EditorModal onRequestClose={() => setTarget(null)}>
          <GlossaryPage
            entry={editing}
            glossary={glossary}
            onCancel={() => setTarget(null)}
            onSave={(saved) => {
              onChange(upsert(glossary, saved));
              setTarget(null);
            }}
          />
        </EditorModal>
      )}
      <ConfirmDialog
        confirmLabel="Excluir"
        message={`“${removal?.term ?? ''}” sairá da receita quando você salvar.`}
        onCancel={() => setRemoval(null)}
        onConfirm={() => {
          if (removal) onChange(glossary.filter(({ key }) => key !== removal.key));
          setRemoval(null);
        }}
        open={Boolean(removal)}
        title="Excluir ponto personalizado?"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  add: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 12, borderRadius: 12, borderWidth: 1 },
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
