import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'

interface Props {
  action?: ReactNode
  children: ReactNode
  className?: string
  description?: string
  icon: LucideIcon
  title: string
}

export function SettingsCard({ action, children, className = '', description, icon: Icon, title }: Props) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className={`settings-card ${className}`}>
      <div className="settings-card-heading">
        <span aria-hidden="true"><Icon size={20} /></span>
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
