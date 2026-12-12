/** What the store keeps for a typed note: whitespace only is no note. */
const kept = (text: string) => (text.trim() === '' ? '' : text)

/**
 * The text typed into one dish's note box. While some of it is unsaved it is the truth. After a save it is
 * only kept for display, so the box does not change under someone still typing; it never writes again until
 * more is typed, and it gives way to a newer note from elsewhere.
 */
export function createNoteDraft(write: (text: string) => void) {
  let text: string | null = null
  let unsaved = false
  return {
    type(value: string) {
      text = value
      unsaved = true
    },
    /** Writes the unsaved text, once. */
    flush() {
      if (!unsaved || text === null) return
      unsaved = false
      write(text)
    },
    /** Saves what is unsaved and lets go of the text, so the saved note shows. */
    blur() {
      this.flush()
      text = null
    },
    /** What the box shows, given the note saved now. */
    shown(saved: string): string {
      if (text === null) return saved
      if (unsaved) return text
      return kept(text) === saved ? text : saved
    },
  }
}
