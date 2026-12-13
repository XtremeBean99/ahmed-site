/**
 * Light or dark for the cookbook. With no choice saved it follows the device (CSS alone, in globals.css).
 * A choice is one word in localStorage, copied to data-cookbook on <html>.
 */
export type ThemeChoice = 'light' | 'dark'

export const THEME_KEY = 'room-recipes-theme-v1'

/** Anything but the two words is no choice. */
export const asTheme = (value: unknown): ThemeChoice | null => (value === 'light' || value === 'dark' ? value : null)

/** Runs before the page is painted (recipes/layout.tsx), so a saved choice never flashes the other colours. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.cookbook=t}catch(e){}`
