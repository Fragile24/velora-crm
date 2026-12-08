"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "velora:color-scheme";

export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var v=localStorage.getItem(k);var m=document.querySelector('meta[name="color-scheme"]');if(v==="dark"||v==="light"){document.documentElement.dataset.colorScheme=v;if(m)m.content=v;}else{document.documentElement.dataset.colorScheme="system";if(m)m.content="light dark";}}catch(e){}})();`;

interface ThemeContextValue {
  theme: ThemePreference;
  systemTheme: ResolvedTheme;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const themeListeners = new Set<() => void>();
let inMemoryTheme: ThemePreference | null = null;

function notifyThemeListeners() {
  for (const listener of themeListeners) {
    listener();
  }
}

function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  if (typeof window === "undefined") {
    return () => themeListeners.delete(listener);
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    inMemoryTheme = null;
    const next = getClientThemeSnapshot();
    applyThemeToDocument(next, true);
    listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    themeListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getClientThemeSnapshot(): ThemePreference {
  if (inMemoryTheme) return inMemoryTheme;
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark") return raw;
  } catch {
    // Storage may be unavailable in restricted contexts
  }
  return "system";
}

function getServerThemeSnapshot(): ThemePreference {
  return "system";
}

function subscribeSystemTheme(listener: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  // Never clear a pinned user override when OS theme shifts on a schedule
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

function getClientSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getServerSystemTheme(): ResolvedTheme {
  return "light";
}

function applyThemeToDocument(theme: ThemePreference, animate: boolean) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  if (animate) {
    root.setAttribute("data-theme-transition", "");
    window.setTimeout(() => {
      root.removeAttribute("data-theme-transition");
    }, 240);
  }

  root.dataset.colorScheme = theme;
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (meta) {
    meta.content = theme === "system" ? "light dark" : theme;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getClientThemeSnapshot,
    getServerThemeSnapshot,
  );
  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getClientSystemTheme,
    getServerSystemTheme,
  );

  const resolvedTheme: ResolvedTheme =
    theme === "system" ? systemTheme : theme;

  useEffect(() => {
    applyThemeToDocument(theme, false);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    inMemoryTheme = next;
    applyThemeToDocument(next, true);
    try {
      if (next === "system") {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      }
    } catch {
      // Theme still applies in-memory when storage is blocked
    }
    notifyThemeListeners();
  }, []);

  const toggleTheme = useCallback(() => {
    const currentSystem = getClientSystemTheme();
    const currentlyRendered: ResolvedTheme =
      theme === "system" ? currentSystem : theme;
    const target: ResolvedTheme =
      currentlyRendered === "dark" ? "light" : "dark";
    // Reverting to match the OS removes the stored override so system following resumes
    const nextPref: ThemePreference =
      target === currentSystem ? "system" : target;
    setTheme(nextPref);
  }, [setTheme, theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      systemTheme,
      resolvedTheme,
      setTheme,
      toggleTheme,
    }),
    [theme, systemTheme, resolvedTheme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}
