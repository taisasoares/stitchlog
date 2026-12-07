const initialsOf = (name: string) => name
  .trim()
  .split(/\s+/)
  .slice(0, 2)
  .map((part) => part.charAt(0).toLocaleUpperCase('pt-BR'))
  .join('')

export function Avatar({ name }: { name: string }) {
  return <span aria-hidden="true" className="settings-avatar">{initialsOf(name)}</span>
}
