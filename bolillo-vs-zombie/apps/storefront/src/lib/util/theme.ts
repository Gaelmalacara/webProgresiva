export const themes = ["military", "light", "night"] as const
export type Theme = (typeof themes)[number]

export const defaultTheme: Theme = "military"
export const themeKey = "bolillo-storefront-theme"

// Run before paint so a saved palette is already applied when CSS renders.
export const initializeTheme = `try {
  var saved = localStorage.getItem(${JSON.stringify(themeKey)});
  if (${JSON.stringify(themes)}.includes(saved)) {
    document.documentElement.dataset.theme = saved;
  }
} catch {}`
