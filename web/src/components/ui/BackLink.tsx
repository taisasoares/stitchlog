import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'

interface Props {
  children: ReactNode
  className?: string
  fallback: string
  fallbackLabel?: string
}

export function BackLink({ children, className, fallback, fallbackLabel }: Props) {
  const navigate = useNavigate()
  const hasPrevious = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0

  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    if (!hasPrevious || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    void navigate(-1)
  }

  return (
    <Link className={className} onClick={goBack} to={fallback}>
      {children}
      {fallbackLabel && (hasPrevious ? 'Voltar' : fallbackLabel)}
    </Link>
  )
}
