import { Plus } from 'lucide-react'

interface Props {
  disabled?: boolean
  label: string
  onClick: () => void
}

export function SectionAddButton({ disabled, label, onClick }: Props) {
  return (
    <button aria-label={label} className="section-add-button" disabled={disabled} onClick={onClick} title={label} type="button">
      <Plus aria-hidden="true" size={22} strokeWidth={2.4} />
    </button>
  )
}
