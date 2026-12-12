import type { ReactNode } from 'react'
import { TimerAlarm, TimerBar } from '@/components/recipes/TimerBar'

export default function RecipesLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <TimerAlarm />
      <TimerBar />
    </>
  )
}
