/**
 * Baking tins. A recipe names the tin it was written for, and a visitor can give
 * theirs: the amounts then scale by the ratio of the two floors. Sizes are cm.
 */
export type Tin = { shape: 'round'; across: number } | { shape: 'rect'; width: number; length: number }

const SIDE = String.raw`(\d+(?:\.\d+)?)`
const SIZE = new RegExp(`^${SIDE}(?:\\s*[xX×]\\s*${SIDE})?$`)

const fits = (n: number) => n >= 8 && n <= 60

/**
 * "20 x 30" is a rectangle whatever the shape says. A lone "20" is round only when
 * the shape says so, else square. Anything else, including a repeated key, is null.
 */
export function parseTin(size: unknown, shape: unknown): Tin | null {
  if (typeof size !== 'string') return null
  const m = SIZE.exec(size.trim())
  if (!m) return null
  const a = Number(m[1])
  if (!fits(a)) return null
  if (m[2] === undefined) return shape === 'round' ? { shape: 'round', across: a } : { shape: 'rect', width: a, length: a }
  const b = Number(m[2])
  return fits(b) ? { shape: 'rect', width: a, length: b } : null
}

const area = (t: Tin) => (t.shape === 'round' ? Math.PI * (t.across / 2) ** 2 : t.width * t.length)

/** How much more (or less) the second tin holds, to two places; null if it is too different to trust. */
export function tinScale(from: Tin, to: Tin): number | null {
  const ratio = Math.round((area(to) / area(from)) * 100) / 100
  return ratio >= 0.25 && ratio <= 4 ? ratio : null
}

export function tinName(t: Tin): string {
  return t.shape === 'round' ? `round ${t.across} cm` : `${t.width} x ${t.length} cm`
}
