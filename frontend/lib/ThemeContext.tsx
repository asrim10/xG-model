'use client'

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'

export interface Theme {
  id: string
  label: string
  icon: string
}

export const THEMES: Theme[] = [
  { id: 'neubrutalist', label: 'Brutalist', icon: '🎨' },
  { id: 'broadcast',    label: 'Broadcast',  icon: '📺' },
  { id: 'whiteboard',   label: 'Whiteboard', icon: '📋' },
  { id: 'terminal',     label: 'Terminal',   icon: '💻' },
  { id: 'floodlight',   label: 'Floodlight', icon: '🏟️' },
  { id: 'report',       label: 'Report',     icon: '📰' },
]

interface ThemeContextValue {
  theme: Theme
  setTheme: (id: string) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: THEMES[0],
  setTheme: () => {},
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<string>('neubrutalist')

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('xg-theme')
    if (saved && THEMES.find((t) => t.id === saved)) {
      setThemeId(saved)
      document.documentElement.setAttribute('data-theme', saved)
    } else {
      document.documentElement.setAttribute('data-theme', 'neubrutalist')
    }
  }, [])

  const setTheme = useCallback((id: string) => {
    setThemeId(id)
    document.documentElement.setAttribute('data-theme', id)
    localStorage.setItem('xg-theme', id)
  }, [])

  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0]

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
