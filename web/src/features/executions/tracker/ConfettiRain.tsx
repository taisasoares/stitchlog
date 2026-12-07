import { useEffect, useState } from 'react'
import Confetti from 'react-confetti'

const PIECES = 2000
const LAUNCH_MS = 3000
const COLORS = ['#26ccff', '#a25afd', '#ff5e7e', '#88ff5a', '#fcff42', '#ffa62d', '#ff36ff']

function windowSize() {
  return { width: window.innerWidth, height: window.innerHeight }
}

export function ConfettiRain({ onDone }: { onDone: () => void }) {
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [size, setSize] = useState(windowSize)

  useEffect(() => {
    const resize = () => setSize(windowSize())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  if (reducedMotion) return null

  return (
    <Confetti
      aria-hidden="true"
      colors={COLORS}
      height={size.height}
      numberOfPieces={PIECES}
      onConfettiComplete={onDone}
      recycle={false}
      style={{ position: 'fixed', zIndex: 100 }}
      tweenDuration={LAUNCH_MS}
      width={size.width}
    />
  )
}
