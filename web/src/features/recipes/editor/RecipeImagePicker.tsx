import { ImagePlus, RefreshCw, Trash2, Undo2, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { formatFileSize } from '../../../domain/format'
import { IMAGE_ACCEPT, imageFileError, MAX_IMAGE_LABEL } from '../../../domain/image'

interface Props {
  existingImageUrl?: string
  file: File | null
  onChange: (file: File | null) => void
  onRemovedChange: (removed: boolean) => void
  removed: boolean
}

export function RecipeImagePicker({ existingImageUrl, file, onChange, onRemovedChange, removed }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [existingImageFailed, setExistingImageFailed] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const savedImageUrl = existingImageFailed ? undefined : existingImageUrl
  const visibleImageUrl = previewUrl || (removed ? undefined : savedImageUrl)

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  function select(selected: File | undefined) {
    setError('')
    if (!selected) return
    const invalid = imageFileError(selected)
    if (invalid) {
      setError(invalid)
      return
    }
    setPreviewUrl(URL.createObjectURL(selected))
    onRemovedChange(false)
    onChange(selected)
  }

  function discard() {
    onChange(null)
    setPreviewUrl(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  function removeSaved() {
    discard()
    onRemovedChange(true)
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)
    select(event.dataTransfer.files[0])
  }

  return (
    <aside className="recipe-image-panel" aria-labelledby="recipe-image-title">
      <div className="form-section-heading compact">
        <span aria-hidden="true"><ImagePlus size={21} strokeWidth={2} /></span>
        <div>
          <h2 id="recipe-image-title">Imagem de capa</h2>
          <p>Opcional</p>
        </div>
      </div>

      <div className={`image-picker${isDragging ? ' is-dragging' : ''}${error ? ' has-error' : ''}`}>
        <input
          accept={IMAGE_ACCEPT}
          aria-describedby={error ? 'recipe-image-error' : 'recipe-image-help'}
          className="image-input"
          id="recipe-image"
          onChange={(event) => select(event.target.files?.[0])}
          ref={inputRef}
          type="file"
        />
        <label
          className="image-dropzone"
          htmlFor="recipe-image"
          onDragEnter={(event) => { event.preventDefault(); setIsDragging(true) }}
          onDragLeave={(event) => { event.preventDefault(); setIsDragging(false) }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
        >
          {visibleImageUrl ? (
            <img
              alt="Pré-visualização da capa da receita"
              onError={() => { if (!previewUrl) setExistingImageFailed(true) }}
              src={visibleImageUrl}
            />
          ) : (
            <div className="image-placeholder">
              <ImagePlus aria-hidden="true" size={40} strokeWidth={1.6} />
              <strong>Adicione uma imagem</strong>
              <span>Arraste para cá ou clique para escolher</span>
            </div>
          )}
        </label>
        {file && (
          <button aria-label="Descartar imagem selecionada" className="image-overlay-button discard-image" onClick={discard} type="button">
            <X aria-hidden="true" size={18} strokeWidth={2} />
          </button>
        )}
        {visibleImageUrl && (
          <div className="image-overlay-actions">
            <button
              aria-label="Trocar imagem"
              className="image-overlay-button"
              onClick={() => inputRef.current?.click()}
              title="Trocar imagem"
              type="button"
            >
              <RefreshCw aria-hidden="true" size={18} strokeWidth={2} />
            </button>
            {!file && (
              <button
                aria-label="Remover imagem"
                className="image-overlay-button danger-text"
                onClick={removeSaved}
                title="Remover imagem"
                type="button"
              >
                <Trash2 aria-hidden="true" size={18} strokeWidth={2} />
              </button>
            )}
          </div>
        )}
      </div>

      {file ? (
        <div className="selected-image-meta">
          <Upload aria-hidden="true" size={17} strokeWidth={2} />
          <span><strong>{file.name}</strong><small>{formatFileSize(file.size)}</small></span>
        </div>
      ) : (
        <small className="field-help" id="recipe-image-help">JPEG, PNG ou WebP, com até {MAX_IMAGE_LABEL}.</small>
      )}
      {error && <small className="field-error" id="recipe-image-error">{error}</small>}
      {removed && <small className="field-help" role="status">A imagem será removida ao salvar.</small>}
      {removed && (
        <button className="secondary-action" onClick={() => onRemovedChange(false)} type="button">
          <Undo2 aria-hidden="true" size={17} />Desfazer
        </button>
      )}
    </aside>
  )
}
