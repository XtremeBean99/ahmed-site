/**
 * The comments route, run against a stand-in for Upstash's REST API that holds
 * its sorted sets in memory, and for Resend's. Nothing here can reach the real database or send an email.
 */
import assert from 'node:assert/strict'
import { createServer, type Server } from 'node:http'
import { after, before, test } from 'node:test'
import { NextRequest } from 'next/server'

const sets = new Map<string, { score: number; member: string }[]>()
const counts = new Map<string, number>()
const sorted = (key: string) => (sets.get(key) ?? []).sort((a, b) => a.score - b.score)

function run([name, key, ...args]: string[]): unknown {
  switch (name.toLowerCase()) {
    case 'zadd':
      sets.set(key, [...sorted(key), { score: Number(args[0]), member: args[1] }])
      return 1
    case 'zcard':
      return sorted(key).length
    case 'zrange': {
      const all = sorted(key).map((e) => e.member)
      if (args.includes('rev')) all.reverse()
      const end = Number(args[1])
      return all.slice(Number(args[0]), end < 0 ? undefined : end + 1)
    }
    case 'zrem':
      sets.set(key, sorted(key).filter((e) => e.member !== args[0]))
      return 1
    case 'zremrangebyrank':
      sets.set(key, sorted(key).filter((_, i) => i < Number(args[0]) || i > Number(args[1])))
      return 1
    case 'incr':
      counts.set(key, (counts.get(key) ?? 0) + 1)
      return counts.get(key)
    case 'expire':
      return 1
    default:
      throw new Error(`fake redis has no ${name}`)
  }
}

const emails: { to: string; subject: string; text: string }[] = []
let emailDown = false

let server: Server
let route: typeof import('../../app/api/recipe-comments/route')
let guestbook: typeof import('../../app/api/guestbook/route')
let service: typeof import('../../services/recipe-comments')

before(async () => {
  server = createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    if (req.url === '/emails') {
      res.setHeader('content-type', 'application/json')
      if (emailDown) { res.statusCode = 500; res.end('{"name":"internal_server_error","message":"down"}'); return }
      emails.push(JSON.parse(body))
      res.end('{"id":"1"}')
      return
    }
    const base64 = req.headers['upstash-encoding'] === 'base64'
    const encode = (v: unknown): unknown =>
      Array.isArray(v) ? v.map(encode) : typeof v === 'string' && base64 ? Buffer.from(v).toString('base64') : v
    const command = JSON.parse(body)
    const reply = req.url === '/pipeline'
      ? command.map((c: string[]) => ({ result: encode(run(c)) }))
      : { result: encode(run(command)) }
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(reply))
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  process.env.UPSTASH_REDIS_REST_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test'
  process.env.GUESTBOOK_ADMIN_KEY = 'admin-test'
  process.env.RESEND_BASE_URL = process.env.UPSTASH_REDIS_REST_URL
  process.env.RESEND_API_KEY = 'test'
  process.env.FEATURE_REQUEST_TO_EMAIL = 'owner@example.com'
  route = await import('../../app/api/recipe-comments/route')
  guestbook = await import('../../app/api/guestbook/route')
  service = await import('../../services/recipe-comments')
})

after(() => server.close())

const URL_BASE = 'http://localhost/api/recipe-comments'

/** Each call gets its own visitor unless told otherwise, so limits do not leak between tests. */
let visitor = 0
const post = (body: Record<string, unknown>, ip = `10.0.0.${++visitor}`) =>
  route.POST(new NextRequest(URL_BASE, { method: 'POST', headers: { 'x-real-ip': ip }, body: JSON.stringify(body) }))

const list = async (recipe: string) => {
  const res = await route.GET(new NextRequest(`${URL_BASE}?recipe=${recipe}`))
  return ((await res.json()) as { comments: { id: string; name: string; message: string; at: number }[] }).comments
}

test('a comment is saved under its recipe, newest first', async () => {
  const res = await post({ recipe: 'pizza', name: 'Sam', message: 'First' })
  assert.equal(res.status, 200)
  const { comment } = (await res.json()) as { comment: { id: string; name: string; at: number } }
  assert.equal(comment.name, 'Sam')
  assert.ok(comment.id && comment.at)
  await new Promise((done) => setTimeout(done, 5))
  await post({ recipe: 'pizza', name: 'Sam', message: 'Second' })
  assert.deepEqual((await list('pizza')).map((c) => c.message), ['Second', 'First'])
  assert.deepEqual(await list('brownies'), [])
})

test('tags and control characters are stripped, and lines are joined with spaces', async () => {
  await post({ recipe: 'naan', name: '<b>Al</b>', message: 'Great\nwith <script>x</script>butter' })
  const [c] = await list('naan')
  assert.equal(c.name, 'Al')
  assert.equal(c.message, 'Great with xbutter')
})

test('junk is refused', async () => {
  assert.equal((await post({ recipe: 'no-such-dish', name: 'A', message: 'Hi' })).status, 400)
  assert.equal((await post({ recipe: 'brownies', name: '', message: 'Hi' })).status, 400)
  assert.equal((await post({ recipe: 'brownies', name: 'A', message: 'x'.repeat(501) })).status, 400)
  assert.equal((await post({ recipe: 'brownies', name: '<i></i>', message: 'Hi' })).status, 400)
  assert.equal((await route.GET(new NextRequest(`${URL_BASE}?recipe=nope`))).status, 400)
  assert.deepEqual(await list('brownies'), [])
})

test('swearing is not filtered', async () => {
  assert.equal((await post({ recipe: 'naan', name: 'A', message: 'well shit' })).status, 200)
})

test('the honeypot swallows a bot without saving', async () => {
  const res = await post({ recipe: 'brownies', name: 'Bot', message: 'Buy now', website: 'spam.example' })
  assert.equal(res.status, 200)
  assert.deepEqual(await list('brownies'), [])
})

test('one visitor can only post sixty times an hour', async () => {
  for (let i = 0; i < 60; i++) assert.equal((await post({ recipe: 'focaccia', name: 'A', message: `n${i}` }, '10.9.9.9')).status, 200)
  assert.equal((await post({ recipe: 'focaccia', name: 'A', message: 'again' }, '10.9.9.9')).status, 429)
})

test('Jaiyana and Xtreme names skip the limit, and nobody else does', async () => {
  const ip = '10.9.9.8'
  const status = async (name: unknown) => (await post({ recipe: 'focaccia', name, message: 'Hi' }, ip)).status
  for (let i = 0; i < 61; i++) assert.equal(await status('Jaiyana'), 200)
  // Exempt posts are not counted, so the address still has its full allowance.
  for (let i = 0; i < 60; i++) assert.equal(await status('A'), 200)
  for (const name of ['A', 'Jaiyana2', '', 7, null]) assert.equal(await status(name), 429)
  for (const name of ['jaiyana ', 'XtremeBean99', 'the xtreme one']) assert.equal(await status(name), 200)
})

test('a body that is not JSON is refused, and still counts towards the limit', async () => {
  const bad = async () => (await route.POST(new NextRequest(URL_BASE, { method: 'POST', headers: { 'x-real-ip': '10.9.9.7' }, body: '{' }))).status
  for (let i = 0; i < 60; i++) assert.equal(await bad(), 400)
  assert.equal(await bad(), 429)
})

test('only the admin key deletes, and only from a header', async () => {
  await post({ recipe: 'tiramisu', name: 'A', message: 'Remove me' })
  const [c] = await list('tiramisu')
  const remove = (headers: Record<string, string>, query = '') =>
    route.DELETE(new NextRequest(`${URL_BASE}?recipe=tiramisu&id=${c.id}${query}`, { method: 'DELETE', headers }))
  assert.equal((await remove({})).status, 401)
  assert.equal((await remove({}, '&key=admin-test')).status, 401)
  assert.equal((await list('tiramisu')).length, 1)
  assert.equal((await remove({ 'x-admin-key': 'admin-test' })).status, 200)
  assert.deepEqual(await list('tiramisu'), [])
})

test('the forum lists the newest comments across recipes, and drops a deleted one', async () => {
  const pause = () => new Promise((done) => setTimeout(done, 5))
  await pause()
  await post({ recipe: 'apple-pie', name: 'A', message: 'Older' })
  await pause()
  await post({ recipe: 'profiteroles', name: 'B', message: 'Newer' })
  const latest = await service.listLatestComments()
  assert.equal(latest.length, 20)
  assert.deepEqual(latest.slice(0, 2).map((c) => [c.recipe, c.message]), [['profiteroles', 'Newer'], ['apple-pie', 'Older']])
  await service.deleteComment('profiteroles', latest[0].id)
  assert.equal((await service.listLatestComments())[0].message, 'Older')
})

test('each comment and guestbook entry is emailed to the owner, and refused ones are not', async () => {
  emails.length = 0
  await post({ recipe: 'apple-pie', name: 'Sam', message: 'Lovely crust' })
  await post({ recipe: 'apple-pie', name: 'Bot', message: 'Buy', website: 'spam.example' })
  await post({ recipe: 'apple-pie', name: '', message: 'Hi' })
  const sign = await guestbook.POST(new NextRequest('http://localhost/api/guestbook', { method: 'POST', headers: { 'x-real-ip': '10.1.1.1' }, body: JSON.stringify({ name: 'Kim', message: 'Nice room' }) }))
  assert.equal(sign.status, 200)
  assert.deepEqual(emails.map((e) => [e.to, e.subject]), [['owner@example.com', 'Comment on Apple pie from Sam'], ['owner@example.com', 'Guestbook entry from Kim']])
  assert.match(emails[0].text, /Lovely crust[^]*\/recipes\/apple-pie#comments/)
  assert.match(emails[1].text, /Nice room/)
})

test('a comment is still saved when the email fails', async () => {
  emailDown = true
  const res = await post({ recipe: 'apple-pie', name: 'Sam', message: 'Still here' })
  emailDown = false
  assert.equal(res.status, 200)
  assert.equal((await list('apple-pie'))[0].message, 'Still here')
})
