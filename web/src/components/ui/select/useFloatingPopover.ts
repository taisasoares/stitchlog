import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

interface Options {
  enabled: boolean
  open: boolean
  optionCount: number
  popoverRef: RefObject<HTMLDivElement | null>
  triggerRef: RefObject<HTMLButtonElement | null>
}

export function useFloatingPopover({ enabled, open, optionCount, popoverRef, triggerRef }: Options) {
  const [style, setStyle] = useState<CSSProperties>()

  useLayoutEffect(() => {
    if (!open || !enabled) return

    const popover = popoverRef.current
    const trigger = triggerRef.current
    if (!popover || !trigger) return

    if (typeof popover.showPopover === 'function' && !popover.matches(':popover-open')) {
      popover.showPopover()
    }

    function updatePosition() {
      if (!popover || !trigger) return

      const viewportPadding = 8
      const gap = 6
      const triggerRect = trigger.getBoundingClientRect()
      const width = Math.min(triggerRect.width, window.innerWidth - viewportPadding * 2)
      const left = Math.min(
        Math.max(triggerRect.left, viewportPadding),
        window.innerWidth - viewportPadding - width,
      )
      const naturalHeight = Math.min(
        popover.scrollHeight,
        window.innerHeight - viewportPadding * 2,
      )
      const spaceBelow = window.innerHeight - triggerRect.bottom - gap - viewportPadding
      const spaceAbove = triggerRect.top - gap - viewportPadding
      const openAbove = spaceBelow < Math.min(naturalHeight, 256) && spaceAbove > spaceBelow
      const availableHeight = Math.max(0, openAbove ? spaceAbove : spaceBelow)
      const height = Math.min(naturalHeight, availableHeight)
      const top = openAbove
        ? Math.max(viewportPadding, triggerRect.top - gap - height)
        : triggerRect.bottom + gap

      setStyle({ left, maxHeight: availableHeight, top, width })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      if (popover.matches(':popover-open')) popover.hidePopover()
    }
  }, [enabled, open, optionCount, popoverRef, triggerRef])

  return style
}
