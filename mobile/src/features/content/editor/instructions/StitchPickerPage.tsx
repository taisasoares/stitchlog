import { Check, Plus } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { CONTENT_LIMITS, glossaryLabel, STITCH_CATALOG, type GlossaryEntry } from '@web/domain/recipeContent';

import { AppText } from '../../../../components/ui/AppText';
import { EditorPage } from '../../../../components/ui/EditorSheet';
import { useTheme } from '../../../../theme/useTheme';

interface Props {
  glossary: GlossaryEntry[];
  selected: string;
  onBack: () => void;
  onSelect: (value: string) => void;
  onNewStitch: () => void;
}

export function StitchPickerPage({ glossary, selected, onBack, onSelect, onNewStitch }: Props) {
  const { colors } = useTheme();
  const options = [
    ...STITCH_CATALOG.map(({ id, abbreviation, name }) => ({ label: glossaryLabel({ abbreviation, term: name }), value: `s:${id}` })),
    ...glossary.map((entry) => ({ label: glossaryLabel(entry), value: `g:${entry.key}` })),
  ];
  return (
    <EditorPage cancelLabel="Voltar" doneLabel="" onCancel={onBack} onDone={onBack} title="Selecione o ponto">
      <View>
        {options.map((option) => (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: option.value === selected }}
            key={option.value}
            onPress={() => onSelect(option.value)}
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8 }}
          >
            <AppText style={{ flex: 1 }}>{option.label}</AppText>
            {option.value === selected && <Check color={colors.bgPrimary} size={20} />}
          </Pressable>
        ))}
        {glossary.length < CONTENT_LIMITS.glossaryEntries && (
          <Pressable accessibilityRole="button" onPress={onNewStitch} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8 }}>
            <Plus color={colors.textLink} size={20} />
            <AppText style={{ color: colors.textLink }} variant="label">Adicionar ponto personalizado</AppText>
          </Pressable>
        )}
      </View>
    </EditorPage>
  );
}
