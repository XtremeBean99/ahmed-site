/** Star ratings as drawn SVG, since the cookbook's font has no star of its own. Works on the server and in the browser. */
const PATH = 'M8 1.2l2.1 4.4 4.8.6-3.5 3.3.9 4.8L8 11.9l-4.3 2.4.9-4.8L1.1 6.2l4.8-.6z'

export function Star({ on, size = 18 }: { on: boolean; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" width={size} height={size} fill={on ? 'var(--cb-rust)' : 'none'} stroke="var(--cb-rust)" strokeWidth="1.2" strokeLinejoin="round" className="shrink-0">
      <path d={PATH} />
    </svg>
  )
}

/** One to five stars, read out as `label`. An average is shown to the nearest whole star beside its figure. */
export function Stars({ rating, label, size }: { rating: number; label: string; size?: number }) {
  return (
    <span role="img" aria-label={label} className="inline-flex gap-[2px] align-[-3px]">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} on={n <= Math.round(rating)} size={size} />)}
    </span>
  )
}
