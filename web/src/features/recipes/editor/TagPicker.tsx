import { Tag as TagIcon, X } from 'lucide-react'
import { MultiSelectControl } from '../../../components/ui/SelectControl'
import { plural } from '../../../domain/format'
import type { Tag } from '../../../types/tag'

interface Props {
  onChange: (tagIds: number[]) => void
  onRequestCreate: () => void
  selectedIds: number[]
  tags: Tag[]
}

export function TagPicker({ onChange, onRequestCreate, selectedIds, tags }: Props) {
  const selected = selectedIds
    .map((tagId) => tags.find((tag) => tag.id === tagId))
    .filter((tag): tag is Tag => Boolean(tag))

  return (
    <div className="form-field">
      <label htmlFor="recipe-tags">Tags <span>(opcional)</span></label>
      <MultiSelectControl
        action={{ label: 'Adicionar nova tag', onSelect: onRequestCreate }}
        id="recipe-tags"
        onValuesChange={(values) => onChange(values.map(Number))}
        options={tags.map((tag) => ({ label: tag.name, value: String(tag.id) }))}
        placeholder="Selecione uma tag"
        selectedLabel={selectedIds.length > 0 ? plural(selectedIds.length, 'tag selecionada', 'tags selecionadas') : undefined}
        values={selectedIds.map(String)}
      />
      {selected.length > 0 ? (
        <ul aria-label="Tags selecionadas" className="selected-tags">
          {selected.map((tag) => (
            <li key={tag.id}>
              <TagIcon aria-hidden="true" size={15} />
              <span>{tag.name}</span>
              <button
                aria-label={`Remover tag ${tag.name}`}
                onClick={() => onChange(selectedIds.filter((id) => id !== tag.id))}
                type="button"
              >
                <X aria-hidden="true" size={15} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <small className="field-help">Adicione uma ou mais tags para facilitar a descoberta.</small>
      )}
    </div>
  )
}
