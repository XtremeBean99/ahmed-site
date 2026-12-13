/** The cookbook's colours and link style. The values, light and dark, are the --cb-* variables in globals.css. No imports, so client components can use them without the recipes. */
export const BOOK = {
  ink: 'var(--cb-ink)',
  soft: 'var(--cb-soft)',
  rule: 'var(--cb-rule)',
  rust: 'var(--cb-rust)',
  paper: 'var(--cb-paper)',
} as const

/** Dark buttons and bars, drawn like the room's speech bubbles. */
export const DARK = { backgroundColor: 'var(--cb-btn)', borderColor: 'var(--cb-btn-edge)', color: 'var(--cb-btn-text)' } as const

export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'
export const LINK = `${FOCUS} focus-visible:outline-[color:var(--cb-rust)] hover:text-[color:var(--cb-rust)]`
