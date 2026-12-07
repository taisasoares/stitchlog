import { ListChecks } from 'lucide-react'
import type { ReactNode } from 'react'
import { EmptyState } from '../../components/ui/EmptyState'
import { RecipeSection } from '../../components/ui/RecipeSection'

interface Props {
  action?: ReactNode
  children: ReactNode
  count?: number
  empty: { hint: string; title: string }
}

export function ContentFrame({ action, children, count, empty }: Props) {
  return (
    <RecipeSection
      action={action}
      icon={ListChecks}
      iconClassName="steps"
      kicker="Siga o fio"
      summary={count ? `${count} ${count === 1 ? 'seção' : 'seções'}` : undefined}
      title="Passo a passo"
      titleId="steps-title"
    >
      {count === 0 && <EmptyState hint={empty.hint} icon={ListChecks} title={empty.title} />}
      {children}
    </RecipeSection>
  )
}
