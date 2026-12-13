'use client'

import { useSyncExternalStore } from 'react'
import { useT } from '@/lib/i18n/client'
import { THEME_KEY, asTheme } from '@/lib/recipes/theme-choice'
import { DARK, FOCUS } from './theme'

const listeners = new Set<() => void>()
const root = () => document.documentElement
const device = () => window.matchMedia('(prefers-color-scheme: dark)')
const isDark = () => (asTheme(root().dataset.cookbook) ?? (device().matches ? 'dark' : 'light')) === 'dark'

/** Takes up a choice made in another tab, or before this page came back out of the back/forward cache. */
function reread() {
  try {
    const choice = asTheme(localStorage.getItem(THEME_KEY))
    if (choice) root().dataset.cookbook = choice
    else delete root().dataset.cookbook
  } catch { /* storage blocked: keep what is showing */ }
  listeners.forEach((l) => l())
}

function subscribe(changed: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === THEME_KEY || e.key === null) reread() }
  const onShow = (e: PageTransitionEvent) => { if (e.persisted) reread() }
  const media = device()
  listeners.add(changed)
  media.addEventListener('change', changed)
  window.addEventListener('storage', onStorage)
  window.addEventListener('pageshow', onShow)
  return () => {
    listeners.delete(changed)
    media.removeEventListener('change', changed)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('pageshow', onShow)
  }
}

/** Light or dark pages. Says what a click does. Invisible until it can work, holding its place so nothing moves. */
export function ThemeToggle() {
  const t = useT().recipes.theme
  const dark = useSyncExternalStore<boolean | null>(subscribe, isDark, () => null)
  function toggle() {
    const next = dark ? 'light' : 'dark'
    root().dataset.cookbook = next
    try { localStorage.setItem(THEME_KEY, next) } catch { /* it still works until the page closes */ }
    listeners.forEach((l) => l())
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className={`no-print inline-flex min-h-[40px] cursor-pointer items-center border-2 px-3 text-[15px] font-bold hover:brightness-125 ${FOCUS} focus-visible:outline-[#e8d5b0] ${dark === null ? 'invisible' : ''}`}
      style={DARK}
    >
      {dark ? t.light : t.dark}
    </button>
  )
}
