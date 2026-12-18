import { ChevronRight, StickyNote, Trash2 } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CONTENT_LIMITS } from '@web/domain/recipeContent';
import type { InstructionDraft } from '@web/features/content/instructions/instructionDrafts';

import { AppText } from '../../../../components/ui/AppText';
import { CheckField } from '../../../../components/ui/CheckField';
import { MoveButtons } from '../../../../components/ui/MoveButtons';
import { TextField } from '../../../../components/ui/TextField';
import { radius } from '../../../../theme/tokens';
import { useTheme } from '../../../../theme/useTheme';

interface Props extends PropsWithChildren {
  draft: InstructionDraft;
  number: string;
  index: number;
  count: number;
  error?: string;
  stitchLabel: string;
  onChange: (changes: Partial<InstructionDraft>) => void;
  onMove: (delta: -1 | 1) => void;
  onPickStitch: () => void;
  onRemove: () => void;
}

const KIND_LABEL = { stitch: 'Ponto', action: 'Ação', group: 'Grupo' } as const;

export function InstructionItem({ draft, number, index, count, error, stitchLabel, onChange, onMove, onPickStitch, onRemove, children }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.item, { backgroundColor: colors.bgField, borderColor: error ? colors.borderError : colors.borderSubtle }]}>
      <View style={styles.top}>
        <AppText style={{ flex: 1 }} variant="label">{number}. {KIND_LABEL[draft.kind]}</AppText>
        <Pressable
          accessibilityLabel={`Observação, instrução ${number}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: draft.noteOpen }}
          hitSlop={6}
          onPress={() => onChange({ noteOpen: !draft.noteOpen || Boolean(draft.note.trim()) })}
          style={styles.icon}
        >
          <StickyNote color={draft.noteOpen ? colors.bgPrimary : colors.textMuted} size={19} />
        </Pressable>
        <MoveButtons count={count} index={index} label={`instrução ${number}`} onMove={onMove} />
        <Pressable accessibilityLabel={`Remover instrução ${number}`} accessibilityRole="button" hitSlop={6} onPress={onRemove} style={styles.icon}>
          <Trash2 color={colors.textError} size={19} />
        </Pressable>
      </View>

      {draft.kind === 'stitch' && (
        <>
          <TextField keyboardType="number-pad" label="Quantidade" onChangeText={(quantity) => onChange({ quantity })} placeholder="Qtd." value={draft.quantity} />
          <View style={{ gap: 6 }}>
            <AppText variant="label">Ponto</AppText>
            <Pressable
              accessibilityLabel={`Ponto, instrução ${number}: ${stitchLabel || 'selecione'}`}
              accessibilityRole="button"
              onPress={onPickStitch}
              style={[styles.picker, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            >
              <AppText style={{ flex: 1, color: stitchLabel ? colors.text : colors.textMuted }}>{stitchLabel || 'Selecione o ponto'}</AppText>
              <ChevronRight color={colors.textMuted} size={18} />
            </Pressable>
          </View>
        </>
      )}

      {draft.kind === 'action' && (
        <>
          <TextField keyboardType="number-pad" label="Quantidade (opcional)" onChangeText={(quantity) => onChange({ quantity })} placeholder="–" value={draft.quantity} />
          <TextField
            label="Texto da ação"
            maxLength={CONTENT_LIMITS.actionText}
            onChangeText={(text) => onChange({ text })}
            placeholder="Ex.: pb no anel mágico"
            value={draft.text}
          />
        </>
      )}

      {draft.kind === 'group' && (
        <>
          {draft.untilMode ? (
            <TextField
              label="Repetir até"
              maxLength={CONTENT_LIMITS.condition}
              onChangeText={(condition) => onChange({ condition })}
              placeholder="Ex.: acabar a carreira"
              value={draft.condition}
            />
          ) : (
            <TextField keyboardType="number-pad" label="Repetir (vezes)" onChangeText={(value) => onChange({ count: value })} value={draft.count} />
          )}
          <CheckField label="Repetir até uma condição" onChange={(untilMode) => onChange({ untilMode })} value={draft.untilMode} />
          <CheckField label="No mesmo ponto de base" onChange={(samePoint) => onChange({ samePoint })} value={draft.samePoint} />
        </>
      )}

      {draft.noteOpen && (
        <TextField
          label="Observação"
          maxLength={CONTENT_LIMITS.note}
          onChangeText={(note) => onChange({ note })}
          placeholder="Observação sobre esta instrução"
          value={draft.note}
        />
      )}
      {error && <AppText accessibilityRole="alert" variant="error">{error}</AppText>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { gap: 10, padding: 12, borderRadius: radius.md, borderWidth: 1 },
  top: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  picker: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
});
