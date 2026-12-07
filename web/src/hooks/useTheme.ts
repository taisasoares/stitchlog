import { useSyncExternalStore } from 'react'
import { getTheme, subscribeTheme } from '../services/themeStorage'

export const useTheme = () => useSyncExternalStore(subscribeTheme, getTheme)
