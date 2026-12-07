import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const positions = new Map<string, number>()
const GIVE_UP_MS = 4000
const USER_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const

const scrollToY = (top: number) => window.scrollTo({ top, behavior: 'instant' })

export function useScrollMemory() {
  const { key } = useLocation()
  const type = useNavigationType()

  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual'
  }, [])

  useLayoutEffect(() => {
    const target = type === 'POP' ? positions.get(key) : undefined
    if (type === 'PUSH') scrollToY(0)
    if (target === undefined) positions.set(key, window.scrollY)

    const remember = () => positions.set(key, window.scrollY)
    window.addEventListener('scroll', remember, { passive: true })

    let observer: ResizeObserver | undefined
    let timeout: number | undefined
    const stop = () => {
      observer?.disconnect()
      window.clearTimeout(timeout)
      USER_EVENTS.forEach((name) => window.removeEventListener(name, stop))
    }
    const restore = () => {
      if (target === undefined) return
      if (document.documentElement.scrollHeight - window.innerHeight < target) return
      stop()
      scrollToY(target)
    }

    if (target !== undefined) {
      USER_EVENTS.forEach((name) => window.addEventListener(name, stop, { passive: true }))
      timeout = window.setTimeout(() => {
        stop()
        scrollToY(target)
      }, GIVE_UP_MS)
      observer = new ResizeObserver(restore)
      observer.observe(document.body)
    }

    return () => {
      stop()
      window.removeEventListener('scroll', remember)
    }
  }, [key, type])
}
