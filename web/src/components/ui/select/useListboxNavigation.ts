import { useState, type KeyboardEvent } from 'react'

interface Options {
  count: number
  onChoose: (index: number) => void
  onOpen: () => void
  open: boolean
}

export function useListboxNavigation({ count, onChoose, onOpen, open }: Options) {
  const [activeIndex, setActiveIndex] = useState(0)

  function move(direction: 1 | -1) {
    if (count > 0) setActiveIndex((current) => (current + direction + count) % count)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) onOpen()
      else move(event.key === 'ArrowDown' ? 1 : -1)
      return
    }
    if (!open) return
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      setActiveIndex(event.key === 'Home' ? 0 : Math.max(0, count - 1))
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (activeIndex < count) onChoose(activeIndex)
    }
  }

  return { activeIndex, setActiveIndex, handleKeyDown }
}
