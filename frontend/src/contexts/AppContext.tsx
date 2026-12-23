import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { ThemeProvider } from "@solvfast/ui";
import { type Language, type Direction, getDirection, translations } from "@/lib/i18n";

type Theme = "light" | "dark";

interface AppContextValue {
  language: Language;
  direction: Direction;
  theme: Theme;
  setLanguage: (l: Language) => void;
  toggleLanguage: () => void;
  toggleTheme: () => void;
  setTheme: (th: Theme) => void;
  t: (key: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = "sewar_lang_en"; // bumped so the English default takes effect over any stale value
const THEME_KEY = "app_theme";

// Sewar: English-first + LTR is the opening default (per the user); Arabic/RTL fully supported via the toggle.
const DEFAULT_LANG: Language = "en";

function readLang(): Language {
  const v = sessionStorage.getItem(LANG_KEY);
  return v === "ar" || v === "en" ? v : DEFAULT_LANG;
}
function readTheme(): Theme {
  const v = sessionStorage.getItem(THEME_KEY);
  if (v === "light" || v === "dark") return v;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLang] = useState<Language>(readLang);
  const [theme, setTheme] = useState<Theme>(readTheme);
  const direction = getDirection(language);

  useEffect(() => {
    const el = document.documentElement;
    el.lang = language;
    el.dir = direction;
    sessionStorage.setItem(LANG_KEY, language);
  }, [language, direction]);

  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("dark", theme === "dark");
    sessionStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const setLanguage = useCallback((l: Language) => setLang(l), []);
  const toggleLanguage = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  const t = useCallback((key: string) => translations[language][key] ?? translations.en[key] ?? key, [language]);

  return (
    <AppContext.Provider value={{ language, direction, theme, setLanguage, toggleLanguage, toggleTheme, setTheme, t }}>
      {/* Radix direction for the design system's primitives is set by its ThemeProvider (DesignSystemBridge). */}
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within <AppProvider>");
  return ctx;
}

/**
 * Drives the design system's ThemeProvider (@solvfast/ui) from this context, so the app stays the single owner
 * of theme + language and nothing is stored twice. Mount it inside <AppProvider>, around everything that renders
 * package components (toasts included).
 */
export function DesignSystemBridge({ children }: { children: React.ReactNode }) {
  const { theme, language, setLanguage, toggleTheme } = useApp();
  return (
    <ThemeProvider
      theme={theme}
      language={language}
      // The package's own toggles (e.g. in the AppShell top bar) report back here.
      onThemeChange={(next) => { if (next !== theme) toggleTheme(); }}
      onLanguageChange={setLanguage}
      storageKeys={null}
    >
      {children}
    </ThemeProvider>
  );
}
