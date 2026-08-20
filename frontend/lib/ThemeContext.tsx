"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import type { ReactNode } from "react";

export interface Theme {
  id: string;
  label: string;
  icon: string;
  description: string;
}

export const THEMES: Theme[] = [
  {
    id: "neubrutalist",
    label: "Brutalist",
    icon: "🎨",
    description: "Flat green + black borders",
  },
  {
    id: "broadcast",
    label: "Broadcast",
    icon: "📺",
    description: "Dark navy + yellow accent (Sky Sports)",
  },

  {
    id: "floodlight",
    label: "Floodlight",
    icon: "🏟️",
    description: "Deep green + neon glow",
  },
  {
    id: "report",
    label: "Report",
    icon: "📰",
    description: "Cream + muted editorial",
  },
];

interface ThemeContextValue {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSavedTheme(): Theme {
  if (typeof window === "undefined") return THEMES[0];
  try {
    const saved = localStorage.getItem("xg-model-theme");
    if (saved) {
      const parsed = JSON.parse(saved) as Theme;
      if (parsed && parsed.id && THEMES.some((t) => t.id === parsed.id)) {
        return parsed;
      }
    }
  } catch {
    /* ignore */
  }
  return THEMES[0];
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(THEMES[0]);

  // Restore saved theme on mount
  useEffect(() => {
    const saved = getSavedTheme();
    setThemeState(saved);
    document.documentElement.setAttribute("data-theme", saved.id);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    document.documentElement.setAttribute("data-theme", t.id);
    try {
      localStorage.setItem("xg-model-theme", JSON.stringify(t));
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
