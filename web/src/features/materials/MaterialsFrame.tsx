import { Box } from 'lucide-react'
import type { ReactNode } from 'react'
import { EmptyState } from '../../components/ui/EmptyState'
import { RecipeSection } from '../../components/ui/RecipeSection'

interface Props {
  action?: ReactNode
  children: ReactNode
  count: number
  emptyHint?: string
}

export function MaterialsFrame({ action, children, count, emptyHint }: Props) {
  return (
    <RecipeSection
      action={action}
      icon={Box}
      kicker="Prepare sua bancada"
      summary={`${count} ${count === 1 ? 'item necessário' : 'itens necessários'}`}
      title="Materiais"
      titleId="materials-title"
    >
      {emptyHint && <EmptyState hint={emptyHint} icon={Box} title="Nenhum material associado" />}
      {children}
    </RecipeSection>
  )
}
