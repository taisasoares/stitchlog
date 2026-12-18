import { useState } from 'react';
import { CONTENT_LIMITS, newKey, type Section } from '@web/domain/recipeContent';
import { integerIn } from '@web/domain/number';

import { EditorModal, EditorPage } from '../../../components/ui/EditorSheet';
import { TextField } from '../../../components/ui/TextField';

interface Props {
  onClose: () => void;
  onSave: (section: Section) => void;
  section?: Section;
}

export function SectionSheet({ onClose, onSave, section }: Props) {
  const [name, setName] = useState(section?.name ?? '');
  const [units, setUnits] = useState(String(section?.units ?? 1));
  const [note, setNote] = useState(section?.note ?? '');
  const [errors, setErrors] = useState<{ name?: string; units?: string }>({});

  function submit() {
    const count = integerIn(units, 1, CONTENT_LIMITS.units);
    const next = {
      name: name.trim() ? undefined : 'Informe o nome da seção.',
      units: count !== null ? undefined : `Informe um número inteiro de 1 a ${CONTENT_LIMITS.units}.`,
    };
    setErrors(next);
    if (next.name || count === null) return;
    onSave({ ...(section ?? { key: newKey(), steps: [] }), name: name.trim(), units: count, note: note.trim() || null });
  }

  return (
    <EditorModal onRequestClose={onClose}>
      <EditorPage doneLabel={section ? 'Concluir' : 'Adicionar'} kicker="Passo a passo" onCancel={onClose} onDone={submit} title={section ? `Editar ${section.name}` : 'Adicionar seção'}>
        <TextField
          autoFocus={!section}
          error={errors.name}
          label="Nome *"
          maxLength={CONTENT_LIMITS.sectionName}
          onChangeText={setName}
          placeholder="Ex.: Asas"
          value={name}
        />
        <TextField
          error={errors.units}
          help="Use 2 ou mais unidades para peças repetidas, como um par de asas."
          keyboardType="number-pad"
          label="Unidades"
          onChangeText={setUnits}
          value={units}
        />
        <TextField
          label="Observações (opcional)"
          maxLength={CONTENT_LIMITS.note}
          multiline
          onChangeText={setNote}
          style={{ minHeight: 70, paddingTop: 12, textAlignVertical: 'top' }}
          value={note}
        />
      </EditorPage>
    </EditorModal>
  );
}
