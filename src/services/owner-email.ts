import { Resend } from 'resend'

/**
 * Email to the site's owner through Resend: feature requests, guestbook entries and recipe comments. All go to
 * FEATURE_REQUEST_TO_EMAIL, from FEATURE_REQUEST_FROM_EMAIL when that is set. Resend's shared sender only
 * delivers to the account owner, which is exactly who this goes to.
 */
export async function emailOwner({ sender, ...message }: { sender: string; subject: string; text: string; replyTo?: string }): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.FEATURE_REQUEST_TO_EMAIL
  if (!apiKey || !to) throw new Error('Owner email is not configured')
  const from = process.env.FEATURE_REQUEST_FROM_EMAIL || `${sender} <onboarding@resend.dev>`
  const { error } = await new Resend(apiKey).emails.send({ from, to, ...message })
  if (error) throw new Error(`Resend: ${error.name}`)
}

const MAX_WAIT_MS = 4000

/**
 * Tells the owner about a post that is already saved and public. Never throws, and stops waiting after a few
 * seconds, so a slow or broken email service cannot fail the visitor's post. Awaited rather than left running,
 * because a serverless function may be frozen once it has replied.
 */
export async function notifyOwner(post: { kind: string; name: string; message: string; at: number; url: string }): Promise<void> {
  if (!process.env.RESEND_API_KEY || !process.env.FEATURE_REQUEST_TO_EMAIL) return
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      emailOwner({
        sender: 'ahmedyhussain.com',
        subject: `${post.kind} from ${post.name}`,
        text: `${post.message}\n\nFrom: ${post.name}\nAt: ${new Date(post.at).toISOString()}\n${post.url}`,
      }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timed out')), MAX_WAIT_MS) }),
    ])
  } catch (e) {
    console.error('[owner-email] notification failed', e)
  } finally {
    clearTimeout(timer)
  }
}
