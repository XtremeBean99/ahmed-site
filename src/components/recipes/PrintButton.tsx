'use client'

import { DARK } from '@/components/recipes/theme'
import { useT } from '@/lib/i18n/client'
import { useMounted } from '@/lib/recipes/use-cookbook'

/** Opens the browser's print dialog. Shown once mounted: without script it would do nothing. */
export function PrintButton({ className = '' }: { className?: string }) {
  const t = useT().recipes
  const mounted = useMounted()
  if (!mounted) return null
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`no-print inline-flex min-h-[40px] items-center border-2 px-4 text-[16px] font-bold hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)] ${className}`}
      style={DARK}
    >
      {t.print}
    </button>
  )
}
