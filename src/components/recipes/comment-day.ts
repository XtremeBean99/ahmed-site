// A fixed locale and time zone, so the server and the browser write the same date.
const day = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney' })

export const commentDay = (at: number) => day.format(at)
