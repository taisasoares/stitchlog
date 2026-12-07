const THEME_KEY = 'stitchlog.theme'
const THEME_CHANGED_EVENT = 'stitchlog:theme-changed'

export type Theme = 'light' | 'dark'

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

export function getTheme(): Theme {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'light' || chosen === 'dark') return chosen
  return systemDark().matches ? 'dark' : 'light'
}

export function storeTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
  }
  window.dispatchEvent(new Event(THEME_CHANGED_EVENT))
}

export function subscribeTheme(onChange: () => void) {
  const media = systemDark()
  media.addEventListener('change', onChange)
  window.addEventListener(THEME_CHANGED_EVENT, onChange)
  return () => {
    media.removeEventListener('change', onChange)
    window.removeEventListener(THEME_CHANGED_EVENT, onChange)
  }
}
