import { useCallback, useEffect, useRef, useState } from 'react'
import { blockedEmailKey } from '../domain/loginBlock'

interface Block {
  email: string
  until: number
}

export function useLoginBlock(email: string, onExpire?: () => void) {
  const [block, setBlock] = useState<Block | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const onExpireRef = useRef(onExpire)

  useEffect(() => {
    onExpireRef.current = onExpire
  })

  useEffect(() => {
    if (!block) return
    const id = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= block.until) {
        setBlock(null)
        onExpireRef.current?.()
      }
    }, 1000)
    return () => clearInterval(id)
  }, [block])

  const start = useCallback((blockedEmail: string, seconds: number) => {
    const current = Date.now()
    setNow(current)
    setBlock({ email: blockedEmailKey(blockedEmail), until: current + seconds * 1000 })
  }, [])

  const secondsLeft = block && blockedEmailKey(email) === block.email
    ? Math.max(0, Math.ceil((block.until - now) / 1000))
    : 0

  return { blocked: secondsLeft > 0, secondsLeft, start }
}
