import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

export interface LinkTab {
  active: boolean
  count?: number
  icon: LucideIcon
  label: string
  to: string
}

export function LinkTabs({ label, tabs }: { label: string; tabs: LinkTab[] }) {
  return (
    <nav aria-label={label} className="link-tabs">
      {tabs.map(({ active, count, icon: Icon, label: text, to }) => (
        <Link aria-current={active ? 'page' : undefined} key={to} replace to={to}>
          <Icon aria-hidden="true" size={18} />
          {text}
          {count !== undefined && <span className="link-tabs-count">{count}</span>}
        </Link>
      ))}
    </nav>
  )
}
