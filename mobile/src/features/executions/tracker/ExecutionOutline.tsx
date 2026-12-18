import { Check, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  occurrenceKey,
  occurrenceTitle,
  unitKey,
  type ExecutionAction,
  type StepPlace,
  type TrackedExecution,
} from '@web/domain/execution';
import { formatInstructions } from '@web/domain/recipeContent';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

interface Props {
  onAction: (action: ExecutionAction) => void;
  onRestart: (action: ExecutionAction) => Promise<void>;
  places: Map<string, StepPlace>;
  state: TrackedExecution;
}

export function ExecutionOutline({ onAction, onRestart, places, state }: Props) {
  const { colors } = useTheme();
  const { content, cursor, occurrences } = state;
  const currentUnit = cursor ? unitKey(cursor.sectionKey, cursor.unit) : '';
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [restart, setRestart] = useState<{ sectionKey: string; unit: number; name: string } | null>(null);

  const byUnit = new Map<string, typeof occurrences>();
  for (const item of occurrences) {
    const key = unitKey(item.sectionKey, item.unit);
    const list = byUnit.get(key);
    if (list) list.push(item);
    else byUnit.set(key, [item]);
  }

  return (
    <View style={[styles.outline, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
      <AppText accessibilityRole="header" variant="heading">Roteiro</AppText>
      {content.sections.flatMap((section) =>
        Array.from({ length: section.units }, (_, index) => {
          const unit = index + 1;
          const key = unitKey(section.key, unit);
          const items = byUnit.get(key) ?? [];
          const required = items.filter((item) => item.type === 'row' || item.requiresCompletion);
          const done = required.filter((item) => item.completed).length;
          const open = toggled[key] ?? key === currentUnit;
          const unitLabel = section.units > 1 ? `Unidade ${unit} de ${section.units}` : null;
          const name = unitLabel ? `${section.name} (${unitLabel.toLowerCase()})` : section.name;

          return (
            <View key={key} style={{ gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => setToggled((current) => ({ ...current, [key]: !open }))}
                style={styles.unitHeader}
              >
                <ChevronRight color={colors.textMuted} size={20} style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }} />
                <View style={{ flex: 1 }}>
                  <AppText numberOfLines={2} variant="label">{section.name}</AppText>
                  {unitLabel && <AppText variant="muted">{unitLabel}</AppText>}
                </View>
                <AppText variant="muted">{done} de {required.length}</AppText>
              </Pressable>
              {open && (
                <>
                  {items.map((item) => {
                    const step = places.get(item.stepKey)!.step;
                    const current = cursor !== null && occurrenceKey(item) === occurrenceKey(cursor);
                    return (
                      <Pressable
                        accessibilityLabel={`${occurrenceTitle(item, places)}${item.completed ? ', concluída' : ''}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: current }}
                        key={occurrenceKey(item)}
                        onPress={() =>
                          onAction({
                            type: 'goto',
                            to: { stepKey: item.stepKey, unit: item.unit, pass: item.pass, row: item.type === 'row' ? item.row : null },
                          })
                        }
                        style={[styles.item, { borderColor: current ? colors.borderFocus : colors.borderSubtle, backgroundColor: current ? colors.bgChip : 'transparent' }]}
                      >
                        <View style={[styles.mark, { borderColor: colors.border, backgroundColor: item.completed ? colors.bgPrimary : 'transparent' }]}>
                          {item.completed && <Check color={colors.textOnPrimary} size={14} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <AppText variant="label">{occurrenceTitle(item, places)}</AppText>
                          <AppText numberOfLines={2} variant="muted">
                            {step.kind === 'guidance' ? step.text : step.kind === 'row' ? formatInstructions(step.instructions, content.glossary) : ''}
                          </AppText>
                        </View>
                      </Pressable>
                    );
                  })}
                  <Button
                    label={`Reiniciar ${section.units > 1 ? 'esta unidade' : 'esta seção'}`}
                    onPress={() => setRestart({ sectionKey: section.key, unit, name })}
                    variant="link"
                  />
                </>
              )}
            </View>
          );
        }),
      )}

      <ConfirmDialog
        autoClose
        confirmLabel="Reiniciar"
        message={`O progresso de “${restart?.name ?? ''}” será apagado: carreiras e orientações. As demais partes não mudam.`}
        onCancel={() => setRestart(null)}
        onConfirm={async () => {
          if (restart) await onRestart({ type: 'restart_unit', sectionKey: restart.sectionKey, unit: restart.unit });
        }}
        open={Boolean(restart)}
        pendingLabel="Reiniciando…"
        title="Reiniciar do começo?"
        tone="danger"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outline: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  unitHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 10, borderWidth: 1 },
  mark: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
