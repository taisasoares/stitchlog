import { LoaderCircle } from 'lucide-react'
import { useEffect, useRef } from 'react'

interface Props {
  error: string
  hasMore: boolean
  loading: boolean
  onLoadMore: () => void
}

export function InfiniteScroll({ error, hasMore, loading, onLoadMore }: Props) {
  const endRef = useRef<HTMLDivElement>(null)
  const loadRef = useRef(onLoadMore)

  useEffect(() => { loadRef.current = onLoadMore })

  useEffect(() => {
    if (!hasMore || loading || error) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadRef.current() },
      { rootMargin: '400px' },
    )
    observer.observe(endRef.current!)
    return () => observer.disconnect()
  }, [error, hasMore, loading])

  if (!hasMore) return null

  return (
    <div className="infinite-scroll" ref={endRef}>
      {error && <p className="error-message" role="alert">{error}</p>}
      <button className="secondary-action" disabled={loading} onClick={onLoadMore} type="button">
        {loading && <LoaderCircle aria-hidden="true" className="spin-icon" size={18} />}
        {loading ? 'Carregando…' : error ? 'Tentar de novo' : 'Carregar mais'}
      </button>
    </div>
  )
}
