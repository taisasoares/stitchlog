import { View } from 'react-native';
import { plural } from '@web/domain/format';
import type { Tag } from '@web/types/tag';

import { AppText } from '../../../components/ui/AppText';
import { Chip } from '../../../components/ui/Chip';
import { MultiSelect } from '../../../components/ui/MultiSelect';

interface Props {
  tags: Tag[];
  selectedIds: number[];
  onChange: (tagIds: number[]) => void;
  onRequestCreate: () => void;
}

export function TagPicker({ tags, selectedIds, onChange, onRequestCreate }: Props) {
  const selected = selectedIds.map((id) => tags.find((tag) => tag.id === id)).filter((tag): tag is Tag => Boolean(tag));

  return (
    <View style={{ gap: 8 }}>
      <MultiSelect
        action={{ label: 'Adicionar nova tag', onSelect: onRequestCreate }}
        emptyText="Nenhuma tag cadastrada ainda."
        label="Tags (opcional)"
        onChange={(values) => onChange(values.map(Number))}
        options={tags.map((tag) => ({ label: tag.name, value: String(tag.id) }))}
        placeholder="Selecione uma tag"
        summary={selectedIds.length > 0 ? plural(selectedIds.length, 'tag selecionada', 'tags selecionadas') : undefined}
        values={selectedIds.map(String)}
      />
      {selected.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {selected.map((tag) => (
            <Chip key={tag.id} label={tag.name} onRemove={() => onChange(selectedIds.filter((id) => id !== tag.id))} removeLabel={`Remover tag ${tag.name}`} />
          ))}
        </View>
      ) : (
        <AppText variant="muted" style={{ fontSize: 13 }}>Adicione uma ou mais tags para facilitar a descoberta.</AppText>
      )}
    </View>
  );
}
