import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { onRequestPost as admin } from '../functions/api/admin'
import { onRequestGet as me } from '../functions/api/me'
import { consume, authenticate } from '../server/auth'

const s = new DatabaseSync(':memory:')
const stmt = (q: string, a: any[] = []): any => ({ bind: (...v: any[]) => stmt(q, v), run: async () => s.prepare(q).run(...a), first: async () => s.prepare(q).get(...a) ?? null, all: async () => ({ results: s.prepare(q).all(...a) }) })
const DB = { prepare: (q: string) => stmt(q) }
const env: any = { DB, ADMIN_KEY: 'boss' }
const req = (key: string, body?: unknown, dev = '11111111-1111-1111-1111-111111111111') =>
  new Request('http://x/api/admin', { method: body ? 'POST' : 'GET', headers: { 'x-access-key': key, 'x-device-id': dev }, body: body ? JSON.stringify(body) : undefined })
const make = async (name: string) => ((await (await admin({ env, params: {}, request: req('boss', { action: 'create', name }) })).json()) as any).key as string

const a = await make('a'), b = await make('b')
assert.equal((await me({ env, params: {}, request: req('wrong') })).status, 401)
assert.equal((await admin({ env, params: {}, request: req(a, { action: 'create' }) })).status, 403)
const ua = await authenticate(env, DB, req(a))
for (let i = 0; i < 3; i++) await consume(DB, ua, req(a))
await assert.rejects(consume(DB, ua, req(a)), /ครบโควตา/)
await assert.rejects(consume(DB, await authenticate(env, DB, req(b)), req(b)), /ครบโควตา/) // อุปกรณ์เดียวกัน
await admin({ env, params: {}, request: req('boss', { action: 'update', id: ua.id, name: 'a', plan: 'free', banned: 1 }) })
assert.equal((await me({ env, params: {}, request: req(a) })).status, 403)
console.log('auth/quota/admin ok')
