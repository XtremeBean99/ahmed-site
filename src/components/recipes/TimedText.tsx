'use client'

import { unlockChime } from '@/lib/recipes/chime'
import { cookbook } from '@/lib/recipes/store'
import { startTimer } from '@/lib/recipes/timers'
import { splitTimes, type StepTime } from '@/lib/recipes/times'
import { useMounted } from '@/lib/recipes/use-cookbook'
import { useT } from '@/lib/i18n/client'

/** Over plain http a phone has no crypto.randomUUID. */
function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/**
 * A step with its times as buttons. The server and the first client render show plain text,
 * so without JavaScript there is nothing to tap and nothing dead.
 */
export function TimedText({ text, slug, label }: { text: string; slug: string; label: string }) {
  const t = useT().recipes
  const live = useMounted()
  if (!live) return <>{text}</>

  const begin = (time: StepTime) => {
    unlockChime()
    const timer = startTimer({ slug, label, time }, Date.now(), newId())
    cookbook.update((save) => ({ ...save, timers: [...save.timers, timer] }))
  }

  return (
    <>
      {splitTimes(text).map((part, i) =>
        typeof part === 'string' ? (
          part
        ) : (
          <button
            key={i}
            type="button"
            onClick={() => begin(part)}
            aria-label={t.timers.start.replace('{time}', part.text)}
            className="timed inline cursor-pointer px-[2px] py-[10px] font-bold underline decoration-dotted decoration-2 underline-offset-4 hover:text-[color:var(--cb-rust)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]"
          >
            {part.text}
          </button>
        ),
      )}
    </>
  )
}
