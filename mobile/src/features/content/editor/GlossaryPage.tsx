import { useState } from 'react';
import { CONTENT_LIMITS, newKey, type GlossaryEntry } from '@web/domain/recipeContent';

import { EditorPage } from '../../../components/ui/EditorSheet';
import { TextField } from '../../../components/ui/TextField';

interface Props {
  entry?: GlossaryEntry;
  glossary: GlossaryEntry[];
  onCancel: () => void;
  onSave: (entry: GlossaryEntry) => void;
}

export function GlossaryPage({ entry, glossary, onCancel, onSave }: Props) {
  const [term, setTerm] = useState(entry?.term ?? '');
  const [abbreviation, setAbbreviation] = useState(entry?.abbreviation ?? '');
  const [definition, setDefinition] = useState(entry?.definition ?? '');
  const [error, setError] = useState('');

  function submit() {
    const name = term.trim();
    const repeated = glossary.some((other) => other.key !== entry?.key && other.term.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'));
    if (!name || repeated) {
      setError(repeated ? 'Já existe um ponto com este nome na receita.' : 'Informe o nome do ponto.');
      return;
    }
    onSave({ key: entry?.key ?? newKey(), term: name, abbreviation: abbreviation.trim() || null, definition: definition.trim() || null });
  }

  return (
    <EditorPage
      doneLabel={entry ? 'Concluir' : 'Adicionar'}
      kicker="Pontos personalizados"
      onCancel={onCancel}
      onDone={submit}
      title={entry ? `Editar ${entry.term}` : 'Novo ponto personalizado'}
    >
      <TextField
        autoFocus
        error={error}
        label="Nome *"
        maxLength={CONTENT_LIMITS.term}
        onChangeText={(value) => {
          setTerm(value);
          setError('');
        }}
        placeholder="Ex.: Ponto pipoca"
        value={term}
      />
      <TextField label="Abreviação" maxLength={CONTENT_LIMITS.abbreviation} onChangeText={setAbbreviation} placeholder="Ex.: pip" value={abbreviation} />
      <TextField
        label="Como fazer (opcional)"
        maxLength={CONTENT_LIMITS.definition}
        multiline
        onChangeText={setDefinition}
        style={{ minHeight: 90, paddingTop: 12, textAlignVertical: 'top' }}
        value={definition}
      />
    </EditorPage>
  );
}
