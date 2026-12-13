import type { ReactNode } from 'react'
import { headers } from 'next/headers'
import { TimerAlarm, TimerBar } from '@/components/recipes/TimerBar'
import { THEME_SCRIPT } from '@/lib/recipes/theme-choice'

export default async function RecipesLayout({ children }: { children: ReactNode }) {
  // The page's CSP only runs scripts that carry its nonce (src/middleware.ts).
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    <>
      {/* Browsers hide the nonce once the page has loaded, so hydration would see a difference. */}
      <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      {children}
      <TimerAlarm />
      <TimerBar />
    </>
  )
}
