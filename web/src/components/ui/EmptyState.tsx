import type { LucideIcon } from 'lucide-react'

interface Props {
  hint: string
  icon: LucideIcon
  title: string
}

export function EmptyState({ hint, icon: Icon, title }: Props) {
  return (
    <div className="details-empty-state">
      <Icon aria-hidden="true" size={30} strokeWidth={1.7} />
      <strong>{title}</strong>
      <span>{hint}</span>
    </div>
  )
}
