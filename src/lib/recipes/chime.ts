/** The alarm: three rising triangle notes, three times over. Synthesized, so there is no file to fetch. */

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext }

let ctx: AudioContext | null = null

/**
 * Call inside a tap or key press: browsers only let a page start sound after one. Call it on later ones too:
 * a phone call or another app can stop the sound again ("suspended", or "interrupted" on iOS).
 * Safe anywhere else, it just does nothing.
 */
export async function unlockChime(): Promise<void> {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext
      if (!Ctor) return
      ctx = new Ctor()
    }
    if (ctx.state !== 'running' && ctx.state !== 'closed') await ctx.resume()
  } catch {
    // No audio here; the bar still shows the timer as done.
  }
}

const NOTES = [660, 830, 990]

/** Rings if sound was unlocked by a tap, and stays quiet (without a console warning) if not. */
export function playChime(): void {
  try {
    if (!ctx || ctx.state !== 'running') return
    const start = ctx.currentTime + 0.05
    for (let round = 0; round < 3; round++) {
      NOTES.forEach((hz, n) => {
        if (!ctx) return
        const at = start + round * 0.9 + n * 0.17
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.value = hz
        gain.gain.setValueAtTime(0.0001, at)
        gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16)
        osc.connect(gain).connect(ctx.destination)
        osc.start(at)
        osc.stop(at + 0.18)
      })
    }
  } catch {
    // Same as above: never let a sound failure break the page.
  }
}
