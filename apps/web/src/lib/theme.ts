import { META_THEME_COLORS } from "@/constants/site";
import { readStorage, writeStorage } from "@/lib/storage";

// Light/dark mode. The choice lives in localStorage; nothing stored follows
// the OS setting until the visitor toggles.

export const THEME_KEY = "theme";

export type ThemeMode = "light" | "dark" | "system";

// `theme-color` (browser chrome) is created by `themeScript`, not route head
// metadata, so React never re-renders it with a stale color.
export const setThemeColor = (dark: boolean) => {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      dark ? META_THEME_COLORS.dark : META_THEME_COLORS.light
    );
};

const themeListeners = new Set<() => void>();

const notifyTheme = () => {
  for (const onChange of themeListeners) {
    onChange();
  }
};

/**
 * Stores the choice. One the browser refuses to store goes on `<html>`, where
 * `themeScript` can read it: it re-runs on navigation and OS theme changes.
 */
export const storeThemeMode = (mode: ThemeMode) => {
  const root = document.documentElement;
  if (writeStorage(THEME_KEY, mode === "system" ? null : mode)) {
    delete root.dataset.unstoredTheme;
  } else {
    root.dataset.unstoredTheme = mode;
  }
};

// Explicit choice; `system` clears the stored value so the OS setting (and
// the `themeScript` media listener) takes over again.
export const setTheme = (mode: ThemeMode) => {
  storeThemeMode(mode);
  const dark =
    mode === "dark" ||
    (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  setThemeColor(dark);
  notifyTheme();
};

/** The stored choice; no stored value reads as following the system. */
export const getThemeMode = (): ThemeMode => {
  const stored = readStorage(THEME_KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
};

/** Follows the stored choice, including changes made elsewhere in the UI. */
export const subscribeThemeMode = (onChange: () => void) => {
  themeListeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    themeListeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
};

// Inlined in <head> so the right theme is applied before first paint. Keep in
// sync with `setThemeColor` and the toggle.
export const themeScript = `(() => {
  const media = matchMedia("(prefers-color-scheme: dark)");
  // Reused if present: the head re-runs this script on client navigation.
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  const apply = () => {
    let theme = document.documentElement.dataset.unstoredTheme;
    try {
      theme ??= localStorage.getItem("${THEME_KEY}");
    } catch {
      // Storage is blocked: follow the OS setting.
    }
    const dark = theme === "dark" || (theme !== "light" && media.matches);
    document.documentElement.classList.toggle("dark", dark);
    meta.content = dark ? "${META_THEME_COLORS.dark}" : "${META_THEME_COLORS.light}";
  };
  apply();
  media.addEventListener("change", apply);
})()`;
