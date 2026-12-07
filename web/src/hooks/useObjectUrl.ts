import { useEffect, useRef, useState } from 'react'

export function useObjectUrl(key: string | null, load: (signal: AbortSignal) => Promise<Blob>) {
  const [file, setFile] = useState<{ key: string; url: string | null } | null>(null)
  const loadRef = useRef(load)

  useEffect(() => { loadRef.current = load })

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    let objectUrl: string | null = null

    loadRef.current(controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setFile({ key, url: objectUrl })
      })
      .catch(() => {
        if (!controller.signal.aborted) setFile({ key, url: null })
      })

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [key])

  const loaded = key !== null && file?.key === key
  return { url: loaded ? file.url : null, loading: key !== null && !loaded }
}
