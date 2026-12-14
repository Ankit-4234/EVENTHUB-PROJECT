import { createContext, Fragment, useContext, useEffect, useState } from "react";
import { setActiveLanguage, t } from "../utils/i18n";

// Theme (light / dark / match my device), text size and language.
// Saved in this browser, so they work even when you're not logged in.
const SettingsContext = createContext(null);

const read = (key, allowed, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
};
const prefersDark = () =>
  window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;

export const SettingsProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() =>
    read("theme", ["light", "dark", "system"], "system"),
  );
  const [textSize, setTextSizeState] = useState(() =>
    read("textSize", ["normal", "large"], "normal"),
  );
  const [language, setLanguageState] = useState(() =>
    read("lang", ["en", "ne"], "en"),
  );
  const [systemDark, setSystemDark] = useState(prefersDark);

  // follow the device when the theme is "system"
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!query) return;
    const onChange = (e) => setSystemDark(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  const resolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  // Set before the children render, so t() answers in the chosen language
  setActiveLanguage(language);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);
  useEffect(() => {
    document.documentElement.dataset.text = textSize;
  }, [textSize]);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const saver = (key, setter) => (value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // private mode: the setting still works until the tab closes
    }
    setter(value);
  };
  return (
    <SettingsContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme: saver("theme", setThemeState),
        textSize,
        setTextSize: saver("textSize", setTextSizeState),
        language,
        setLanguage: saver("lang", setLanguageState),
      }}
    >
      {/* a new key on language change redraws every screen in the new language */}
      <Fragment key={language}>{children}</Fragment>
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
// Components call this to get t(); using the context makes them redraw
// when the language changes.
export const useT = () => {
  useContext(SettingsContext);
  return t;
};
