import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  action?: ReactNode
  children: ReactNode
  icon: LucideIcon
  iconClassName?: string
  kicker: string
  summary?: ReactNode
  title: string
  titleId: string
}

export function RecipeSection({ action, children, icon: Icon, iconClassName, kicker, summary, title, titleId }: Props) {
  return (
    <section className="recipe-section details-content-section" aria-labelledby={titleId}>
      <div className="details-section-heading">
        <div className={`details-section-icon${iconClassName ? ` ${iconClassName}` : ''}`} aria-hidden="true">
          <Icon size={23} strokeWidth={1.9} />
        </div>
        <div>
          <p className="details-section-kicker">{kicker}</p>
          <h2 id={titleId}>{title}</h2>
          {summary && <p>{summary}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
