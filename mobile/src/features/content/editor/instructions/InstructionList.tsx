import { StyleSheet, View } from 'react-native';
import { CONTENT_LIMITS, type GlossaryEntry, type Instruction } from '@web/domain/recipeContent';
import { newDraft, type DraftErrors, type InstructionDraft } from '@web/features/content/instructions/instructionDrafts';

import { Button } from '../../../../components/ui/Button';
import { moveItem } from '../../../../components/ui/moveItem';
import { useTheme } from '../../../../theme/useTheme';
import { InstructionItem } from './InstructionItem';
import { stitchLabelFor } from './stitchLabel';

interface Props {
  drafts: InstructionDraft[];
  errors: DraftErrors;
  glossary: GlossaryEntry[];
  onChange: (drafts: InstructionDraft[]) => void;
  onPickStitch: (draftKey: string) => void;
  prefix: string;
}

const KINDS = [
  ['stitch', 'Ponto'],
  ['action', 'Ação'],
  ['group', 'Grupo'],
] as const;

export function InstructionList({ drafts, errors, glossary, onChange, onPickStitch, prefix }: Props) {
  const { colors } = useTheme();
  const nested = prefix !== '';
  const full = drafts.length >= CONTENT_LIMITS.instructionsPerList;
  const numberOf = (index: number) => `${prefix}${index + 1}`;
  const update = (key: string, changes: Partial<InstructionDraft>) => {
    onChange(drafts.map((draft) => (draft.key === key ? { ...draft, ...changes } : draft)));
  };

  return (
    <View style={styles.list}>
      {drafts.map((draft, index) => (
        <InstructionItem
          count={drafts.length}
          draft={draft}
          error={errors[draft.key]}
          index={index}
          key={draft.key}
          number={numberOf(index)}
          onChange={(changes) => update(draft.key, changes)}
          onMove={(delta) => onChange(moveItem(drafts, index, delta))}
          onPickStitch={() => onPickStitch(draft.key)}
          onRemove={() => onChange(drafts.filter(({ key }) => key !== draft.key))}
          stitchLabel={stitchLabelFor(draft.stitch, glossary)}
        >
          {draft.kind === 'group' && (
            <View style={[styles.group, { borderLeftColor: colors.borderFocus }]}>
              <InstructionList
                drafts={draft.children}
                errors={errors}
                glossary={glossary}
                onChange={(children) => update(draft.key, { children })}
                onPickStitch={onPickStitch}
                prefix={`${numberOf(index)}.`}
              />
            </View>
          )}
        </InstructionItem>
      ))}
      <View style={styles.add}>
        {KINDS.filter(([kind]) => !(nested && kind === 'group')).map(([kind, label]) => (
          <View key={kind} style={{ flex: 1 }}>
            <Button
              disabled={full}
              label={`+ ${label}`}
              onPress={() => onChange([...drafts, newDraft(kind as Instruction['kind'])])}
              variant="secondary"
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  group: { gap: 10, marginLeft: 4, paddingLeft: 10, borderLeftWidth: 2 },
  add: { flexDirection: 'row', gap: 8 },
});
