import { getStore } from '@netlify/blobs'
import type { Config, Context } from '@netlify/functions'
import { parseBoard } from '../../src/lib/validate.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const MAX_BYTES = 2_000_000

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** The random board id works like an unguessable link: whoever has it can see and change the board. */
export default async (req: Request, context: Context) => {
  const { id } = context.params
  if (!UUID.test(id)) return json({ error: 'Invalid board id' }, 400)
  const store = getStore({ name: 'boards', consistency: 'strong' })
  const read = async () => {
    const found = await store.getWithMetadata(id, { type: 'json' })
    return { board: found?.data ?? null, etag: found?.etag ?? null }
  }

  if (req.method === 'GET') return json(await read())

  const text = await req.text()
  if (Buffer.byteLength(text) > MAX_BYTES) return json({ error: 'Board is too large' }, 413)
  let body: { board?: unknown; etag?: unknown } | null
  try {
    body = JSON.parse(text)
  } catch {
    return json({ error: 'Body is not valid JSON' }, 400)
  }
  const board = parseBoard(body?.board)
  if (!board) return json({ error: 'Body is not a valid board' }, 422)

  // Write only if nobody has saved since the sender last read the board.
  const condition = typeof body?.etag === 'string' ? { onlyIfMatch: body.etag } : { onlyIfNew: true as const }
  const { modified, etag } = await store.setJSON(id, board, condition)
  return modified ? json({ etag }) : json(await read(), 409)
}

export const config: Config = {
  path: '/api/boards/:id',
  method: ['GET', 'PUT'],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
