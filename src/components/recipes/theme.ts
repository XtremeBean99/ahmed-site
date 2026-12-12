/** The cookbook's colours and link style. No imports, so client components can use them without the recipes. */
export const BOOK = {
  ink: '#3a3028',
  soft: '#75644f',
  rule: '#d8c8b0',
  rust: '#a2382b',
  paper: '#fffaf0',
} as const

/** Dark buttons and bars, drawn like the room's speech bubbles. */
export const DARK = { backgroundColor: '#3d2e1e', borderColor: '#5a4430', color: '#e8d5b0' } as const

export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'
export const LINK = `${FOCUS} focus-visible:outline-[#a2382b] hover:text-[#a2382b]`
