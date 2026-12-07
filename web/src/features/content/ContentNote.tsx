import { StickyNote } from 'lucide-react'

export function ContentNote({ text }: { text: string }) {
  return (
    <p className="content-step-note">
      <StickyNote aria-hidden="true" size={15} />
      <span><strong>Observação:</strong> {text}</span>
    </p>
  )
}
