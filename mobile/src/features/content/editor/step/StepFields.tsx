import { CONTENT_LIMITS, type GlossaryEntry } from '@web/domain/recipeContent';

import { AppText } from '../../../../components/ui/AppText';
import { CheckField } from '../../../../components/ui/CheckField';
import { TextField } from '../../../../components/ui/TextField';
import { formatInstructions } from '@web/domain/recipeContent';
import { buildInstructions } from '@web/features/content/instructions/instructionDrafts';
import { View } from 'react-native';
import { InstructionList } from '../instructions/InstructionList';
import type { useBlockStepForm } from './useBlockStepForm';
import type { useGuidanceStepForm } from './useGuidanceStepForm';
import type { useRowStepForm } from './useRowStepForm';

function ConditionField({ error, onChange, value }: { error?: string; onChange: (value: string) => void; value: string }) {
  return (
    <TextField error={error} label="Condição *" maxLength={CONTENT_LIMITS.condition} onChangeText={onChange} placeholder="Ex.: atingir 20 cm" value={value} />
  );
}

interface RowProps {
  firstRow: number | null;
  form: ReturnType<typeof useRowStepForm>;
  glossary: GlossaryEntry[];
  insideBlock: boolean;
  onPickStitch: (draftKey: string) => void;
}

export function RowStepFields({ firstRow, form, glossary, insideBlock, onPickStitch }: RowProps) {
  const { errors } = form;
  const preview = formatInstructions(buildInstructions(form.drafts).instructions, glossary);
  return (
    <>
      {!insideBlock && <CheckField label="Repetir esta carreira até atingir uma condição" onChange={form.setUntilMode} value={form.untilMode} />}
      {form.untilMode ? (
        <ConditionField error={errors.condition} onChange={form.setCondition} value={form.condition} />
      ) : (
        <TextField
          error={errors.rows}
          help={firstRow === null ? 'A numeração depende de uma repetição anterior.' : 'Preencha só para carreiras iguais em sequência. A numeração é automática.'}
          keyboardType="number-pad"
          label={`${firstRow === null ? 'Quantidade de carreiras iguais' : `${firstRow}ª Carreira, até a`} (opcional)`}
          onChangeText={form.setRows}
          placeholder={firstRow === null ? '1' : `Ex.: ${firstRow + 4}`}
          value={form.rows}
        />
      )}
      <TextField
        error={errors.stitches}
        keyboardType="number-pad"
        label="Quantidade total de pontos da Carreira (opcional)"
        onChangeText={form.setStitches}
        placeholder="Ex.: 66"
        value={form.stitches}
      />
      <View style={{ gap: 8 }}>
        <AppText variant="label">Instruções *</AppText>
        <InstructionList
          drafts={form.drafts}
          errors={form.draftErrors}
          glossary={glossary}
          onChange={form.changeDrafts}
          onPickStitch={onPickStitch}
          prefix=""
        />
        {errors.instructions && <AppText accessibilityRole="alert" variant="error">{errors.instructions}</AppText>}
        <AppText variant="muted"><AppText variant="label">Prévia:</AppText> {preview || 'as instruções aparecem aqui'}</AppText>
      </View>
    </>
  );
}

export function BlockStepFields({ form }: { form: ReturnType<typeof useBlockStepForm> }) {
  const { errors } = form;
  return (
    <>
      <AppText variant="muted">Uma sequência de carreiras que se repete. Depois de criar o bloco, use o “+” dele para incluir as carreiras.</AppText>
      <CheckField label="Repetir até atingir uma condição" onChange={form.setUntilMode} value={form.untilMode} />
      {form.untilMode ? (
        <ConditionField error={errors.condition} onChange={form.setCondition} value={form.condition} />
      ) : (
        <TextField
          error={errors.passes}
          help="“Repita mais 2 vezes” são 3."
          keyboardType="number-pad"
          label="Feito quantas vezes no total *"
          onChangeText={form.setPasses}
          value={form.passes}
        />
      )}
    </>
  );
}

export function GuidanceStepFields({ form }: { form: ReturnType<typeof useGuidanceStepForm> }) {
  return (
    <>
      <TextField
        error={form.errors.text}
        label="Orientação *"
        maxLength={CONTENT_LIMITS.guidanceText}
        multiline
        onChangeText={form.setText}
        placeholder="Ex.: Coloque os olhos entre a 10ª e a 11ª carreira."
        style={{ minHeight: 90, paddingTop: 12, textAlignVertical: 'top' }}
        value={form.text}
      />
      <CheckField label="Precisa ser marcada como feita durante a execução" onChange={form.setRequiresCompletion} value={form.requiresCompletion} />
    </>
  );
}
