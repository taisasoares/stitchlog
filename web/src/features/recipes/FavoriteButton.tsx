import { Heart } from 'lucide-react'

interface Props {
  className: string
  disabled: boolean
  isFavorite: boolean
  onToggle: () => void
  size: number
  title: string
}

export function FavoriteButton({ className, disabled, isFavorite, onToggle, size, title }: Props) {
  return (
    <button
      aria-label={isFavorite ? `Remover ${title} dos favoritos` : `Favoritar ${title}`}
      aria-pressed={isFavorite}
      className={className}
      disabled={disabled}
      onClick={onToggle}
      type="button"
    >
      <Heart aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} size={size} strokeWidth={2} />
    </button>
  )
}
