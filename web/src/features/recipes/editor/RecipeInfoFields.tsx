import { FileText } from 'lucide-react'
import { SelectControl } from '../../../components/ui/SelectControl'
import { FIELD_LIMITS } from '../../../domain/limits'
import type { Category } from '../../../types/category'
import { RECIPE_DIFFICULTIES } from '../../../types/recipe'
import type { Tag } from '../../../types/tag'
import type { FormErrors, FormValues } from './recipeFormValues'
import { TagPicker } from './TagPicker'

interface Props {
  categories: Category[]
  errors: FormErrors
  onChange: (field: keyof FormValues, value: string) => void
  onRequestCategory: () => void
  onRequestTag: () => void
  onTagsChange: (tagIds: number[]) => void
  selectedTagIds: number[]
  tags: Tag[]
  values: FormValues
}

export function RecipeInfoFields({
  categories,
  errors,
  onChange,
  onRequestCategory,
  onRequestTag,
  onTagsChange,
  selectedTagIds,
  tags,
  values,
}: Props) {
  return (
    <section className="recipe-form-card" aria-labelledby="recipe-information-title">
      <div className="form-section-heading">
        <span aria-hidden="true"><FileText size={22} strokeWidth={2} /></span>
        <div>
          <h2 id="recipe-information-title">Informações da receita</h2>
          <p>Conte o essencial para que seu projeto seja fácil de encontrar e acompanhar.</p>
        </div>
      </div>

      <div className="form-field">
        <div className="field-label-row">
          <label htmlFor="recipe-title">Título <span aria-hidden="true" className="field-required">*</span></label>
          <small>{values.title.length}/{FIELD_LIMITS.recipeTitle}</small>
        </div>
        <input
          aria-describedby={errors.title ? 'recipe-title-help recipe-title-error' : 'recipe-title-help'}
          aria-invalid={Boolean(errors.title)}
          id="recipe-title"
          maxLength={FIELD_LIMITS.recipeTitle}
          onChange={(event) => onChange('title', event.target.value)}
          placeholder="Ex.: Bolsa de crochê para o verão"
          required
          value={values.title}
        />
        <small className="field-help" id="recipe-title-help">Use um nome claro e fácil de reconhecer.</small>
        {errors.title && <small className="field-error" id="recipe-title-error">{errors.title}</small>}
      </div>

      <div className="form-fields-row">
        <div className="form-field">
          <label htmlFor="recipe-category">Categoria <span>(opcional)</span></label>
          <SelectControl
            action={{ label: 'Adicionar nova categoria', onSelect: onRequestCategory }}
            id="recipe-category"
            onValueChange={(value) => onChange('categoryId', value)}
            options={[
              { label: 'Sem categoria', value: '' },
              ...categories.map((category) => ({ label: category.name, value: String(category.id) })),
            ]}
            placeholder="Sem categoria"
            value={values.categoryId}
          />
        </div>

        <div className="form-field">
          <label htmlFor="recipe-difficulty">Dificuldade <span aria-hidden="true" className="field-required">*</span></label>
          <SelectControl
            aria-describedby={errors.difficulty ? 'recipe-difficulty-error' : undefined}
            aria-invalid={Boolean(errors.difficulty)}
            id="recipe-difficulty"
            onValueChange={(value) => onChange('difficulty', value)}
            options={RECIPE_DIFFICULTIES.map((difficulty) => ({ label: difficulty, value: difficulty }))}
            placeholder="Selecione a dificuldade"
            required
            value={values.difficulty}
          />
          {errors.difficulty && <small className="field-error" id="recipe-difficulty-error">{errors.difficulty}</small>}
        </div>
      </div>

      <TagPicker onChange={onTagsChange} onRequestCreate={onRequestTag} selectedIds={selectedTagIds} tags={tags} />

      <div className="form-field">
        <div className="field-label-row">
          <label htmlFor="recipe-description">Descrição <span>(opcional)</span></label>
          <small>{values.description.length}/{FIELD_LIMITS.recipeDescription}</small>
        </div>
        <textarea
          id="recipe-description"
          maxLength={FIELD_LIMITS.recipeDescription}
          onChange={(event) => onChange('description', event.target.value)}
          placeholder="Descreva o resultado, os detalhes e o que torna esta receita especial."
          rows={7}
          value={values.description}
        />
        <small className="field-help">Detalhe o resultado e, abaixo, organize os materiais e o passo a passo.</small>
      </div>
    </section>
  )
}
