"use client"

import { Moon, Sun } from "@medusajs/icons"
import { useSyncExternalStore } from "react"
import { defaultTheme, themeKey, type Theme } from "@lib/util/theme"

const themes = [
  { id: "military", label: "Militar", Icon: Sun, color: "bg-[#29301e] text-[#b4bd8c]" },
  { id: "light", label: "Claro", Icon: Sun, color: "bg-[#42483d] text-white" },
  { id: "night", label: "Nocturno", Icon: Moon, color: "bg-[#242e42] text-[#c9d8f5]" },
] as const

let transitionTimer: number | undefined
const themeEvent = "storefront-theme-change"

function subscribe(listener: () => void) {
  window.addEventListener(themeEvent, listener)
  return () => window.removeEventListener(themeEvent, listener)
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (root.dataset.theme === theme) return

  root.dataset.themeChanging = ""
  root.dataset.theme = theme
  window.clearTimeout(transitionTimer)
  transitionTimer = window.setTimeout(() => delete root.dataset.themeChanging, 220)

  try {
    localStorage.setItem(themeKey, theme)
  } catch {
    // The current page can still use the selected theme when storage is blocked.
  }
  window.dispatchEvent(new Event(themeEvent))
}

export default function ThemeSelector({ className = "" }: { className?: string }) {
  const selected = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme ?? defaultTheme,
    () => defaultTheme
  )

  return (
    <div role="group" aria-label="Tema de color" className={`flex shrink-0 items-center gap-1 ${className}`}>
      {themes.map(({ id, label, Icon, color }) => (
        <button
          key={id}
          type="button"
          aria-label={`Tema ${label.toLowerCase()}`}
          aria-pressed={selected === id}
          title={label}
          onClick={() => applyTheme(id)}
          className={`grid h-11 w-11 place-items-center rounded-base border border-store-line hover:border-store-accent aria-pressed:border-store-accent aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-store-accent ${color}`}
        >
          <Icon aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
