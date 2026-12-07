import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function ItemActions({ children }: { children: ReactNode }) {
  return <div className="resource-card-actions icon-only-actions">{children}</div>
}

interface ActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  danger?: boolean
  icon: LucideIcon
  iconSize?: number
  label: string
}

export function IconAction({ danger, icon: Icon, iconSize = 18, label, title = label, ...button }: ActionProps) {
  return (
    <button {...button} aria-label={label} className={danger ? 'danger-text' : undefined} title={title} type="button">
      <Icon aria-hidden="true" size={iconSize} />
    </button>
  )
}
