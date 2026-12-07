import { useState } from 'react'
import { PiYarn } from 'react-icons/pi'
import { useRecipeImage } from '../../hooks/useRecipeImage'

interface Props {
  alt?: string
  recipeId: number
  variant?: 'recipe' | 'execution'
}

export function RecipeCover({ alt = '', recipeId, variant = 'recipe' }: Props) {
  const image = useRecipeImage(recipeId)
  const [failed, setFailed] = useState(false)
  const execution = variant === 'execution'

  if (image.url && !failed) {
    return <img alt={alt} loading={execution ? 'lazy' : undefined} onError={() => setFailed(true)} src={image.url} />
  }
  if (image.loading) {
    return execution ? <span className="execution-card-image-loading" aria-hidden="true" /> : null
  }
  return execution ? (
    <div className="execution-card-fallback" aria-hidden="true">
      <PiYarn className="yarn-icon" />
      <span>StitchLog</span>
    </div>
  ) : (
    <div className="recipe-image-fallback" aria-hidden="true">
      <PiYarn className="yarn-icon yarn-icon-card" />
      <strong>StitchLog</strong>
    </div>
  )
}
