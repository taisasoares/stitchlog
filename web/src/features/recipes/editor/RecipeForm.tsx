import { LoaderCircle, Save } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BackLink } from '../../../components/ui/BackLink'
import { CreateOptionDialog } from '../../../components/ui/CreateOptionDialog'
import { FIELD_LIMITS } from '../../../domain/limits'
import type { Category } from '../../../types/category'
import { isRecipeDifficulty, type RecipeInput } from '../../../types/recipe'
import type { Tag } from '../../../types/tag'
import { toFormValues, validate, valuesChanged, type FormErrors, type FormValues } from './recipeFormValues'
import { RecipeImagePicker } from './RecipeImagePicker'
import { RecipeInfoFields } from './RecipeInfoFields'

export interface RecipeFormSubmission {
  imageFile: File | null
  recipe: RecipeInput
  removeImage: boolean
  tagIds: number[]
}

interface RecipeFormProps {
  cancelTo: string
  categories: Category[]
  existingImageUrl?: string
  initialTagIds?: number[]
  initialValues?: RecipeInput
  isSubmitting: boolean
  onCreateCategory: (name: string) => Promise<Category>
  onCreateTag: (name: string) => Promise<Tag>
  onDirtyChange: (dirty: boolean) => void
  onSubmit: (input: RecipeFormSubmission) => Promise<void>
  submitLabel: string
  tags: Tag[]
}

export function RecipeForm({
  cancelTo,
  categories,
  existingImageUrl,
  initialTagIds = [],
  initialValues,
  isSubmitting,
  onCreateCategory,
  onCreateTag,
  onDirtyChange,
  onSubmit,
  submitLabel,
  tags,
}: RecipeFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<FormValues>(() => toFormValues(initialValues))
  const [errors, setErrors] = useState<FormErrors>({})
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(initialTagIds)
  const [dialogType, setDialogType] = useState<'categoria' | 'tag' | null>(null)

  const dirty = imageFile !== null
    || removeImage
    || valuesChanged(values, toFormValues(initialValues))
    || selectedTagIds.length !== initialTagIds.length
    || selectedTagIds.some((tagId) => !initialTagIds.includes(tagId))

  useEffect(() => { onDirtyChange(dirty) }, [dirty, onDirtyChange])

  function updateField(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      window.requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }

    if (!isRecipeDifficulty(values.difficulty)) return

    await onSubmit({
      imageFile,
      removeImage,
      recipe: {
        title: values.title.trim(),
        description: values.description.trim() || null,
        difficulty: values.difficulty,
        categoryId: values.categoryId ? Number(values.categoryId) : null,
      },
      tagIds: selectedTagIds,
    })
  }

  async function createCategory(name: string) {
    const category = await onCreateCategory(name)
    updateField('categoryId', String(category.id))
  }

  async function createTag(name: string) {
    const tag = await onCreateTag(name)
    setSelectedTagIds((current) => current.includes(tag.id) ? current : [...current, tag.id])
  }

  return (
    <>
      <form className="recipe-form" noValidate onSubmit={handleSubmit} ref={formRef}>
        <div className="recipe-form-layout">
          <RecipeInfoFields
            categories={categories}
            errors={errors}
            onChange={updateField}
            onRequestCategory={() => setDialogType('categoria')}
            onRequestTag={() => setDialogType('tag')}
            onTagsChange={setSelectedTagIds}
            selectedTagIds={selectedTagIds}
            tags={tags}
            values={values}
          />
          <RecipeImagePicker
            existingImageUrl={existingImageUrl}
            file={imageFile}
            onChange={setImageFile}
            onRemovedChange={setRemoveImage}
            removed={removeImage}
          />
        </div>

        <div className="recipe-form-actions">
          <BackLink className="secondary-action" fallback={cancelTo}>Cancelar</BackLink>
          <button className="primary-button editor-submit" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? <><LoaderCircle aria-hidden="true" className="spin-icon" size={19} strokeWidth={2} />Salvando…</>
              : <><Save aria-hidden="true" size={19} strokeWidth={2} />{submitLabel}</>}
          </button>
        </div>
      </form>
      <CreateOptionDialog
        label="categoria"
        maxLength={FIELD_LIMITS.categoryName}
        onClose={() => setDialogType(null)}
        onCreate={createCategory}
        open={dialogType === 'categoria'}
      />
      <CreateOptionDialog
        label="tag"
        maxLength={FIELD_LIMITS.tagName}
        onClose={() => setDialogType(null)}
        onCreate={createTag}
        open={dialogType === 'tag'}
      />
    </>
  )
}
