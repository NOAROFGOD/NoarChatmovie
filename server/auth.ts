import { HttpError, type Env } from './lib'

type DB = NonNullable<Env['DB']>
export type User = { id: string; name: string; plan: 'admin' | 'free' | 'plus'; quota: number; expires: string | null }

export const sha = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('')
export const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10) // เวลาไทย

export async function authenticate(env: Env, db: DB, request: Request): Promise<User> {
  for (const q of [
    'CREATE TABLE IF NOT EXISTS keys (id TEXT PRIMARY KEY, name TEXT NOT NULL, plan TEXT NOT NULL, quota INTEGER NOT NULL, expires TEXT, banned INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS quota (k TEXT PRIMARY KEY, count INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS owners (project TEXT PRIMARY KEY, user TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  ]) await db.prepare(q).run()
  const key = decodeURIComponent(request.headers.get('x-access-key') ?? '')
  if (!key) throw new HttpError(401, 'unauthorized', 'กรุณาเข้าสู่ระบบด้วย Access Key')
  if (key === env.ADMIN_KEY) return { id: 'admin', name: 'Admin', plan: 'admin', quota: 1000, expires: null }
  const u = await db.prepare('SELECT * FROM keys WHERE id=?').bind(await sha(key)).first<User & { banned: number }>()
  if (!u) throw new HttpError(401, 'unauthorized', 'Access Key ไม่ถูกต้อง')
  if (u.banned) throw new HttpError(403, 'banned', 'Key นี้ถูกระงับ')
  if (u.expires && u.expires < today()) throw new HttpError(403, 'expired', 'Key หมดอายุแล้ว')
  return u
}

/** หักโควตา 1 คลิป (atomic ต่อแถว) คืนฟังก์ชันคืนโควตา */
export async function consume(db: DB, u: User, request: Request, kind: 'ai' | 'clip' = 'clip') {
  if (u.plan === 'admin') return async () => {}
  const device = request.headers.get('x-device-id') ?? ''
  if (!/^[0-9a-f-]{36}$/.test(device)) throw new HttpError(400, 'bad_request', 'ไม่พบรหัสอุปกรณ์')
  const day = today()
  const rows: [string, number][] = [[`${day}:${kind}:u:${u.id}`, u.plan === 'plus' ? u.quota : 3]]
  if (u.plan === 'free') {
    const ip = request.headers.get('cf-connecting-ip')
    rows.push([`${day}:${kind}:d:${device}`, 3])
    if (ip) rows.push([`${day}:${kind}:ip:${await sha(ip)}`, 6]) // กันล้างข้อมูลเบราว์เซอร์ (เผื่อเน็ตที่ใช้ร่วมกัน)
  }
  const taken: string[] = []
  const refund = async () => { for (const k of taken) await db.prepare('UPDATE quota SET count=count-1 WHERE k=?').bind(k).run() }
  for (const [k, max] of rows) {
    const ok = max > 0 && (await db.prepare('INSERT INTO quota (k,count) VALUES (?,1) ON CONFLICT(k) DO UPDATE SET count=count+1 WHERE count < ? RETURNING count').bind(k, max).first())
    if (!ok) { await refund(); throw new HttpError(429, 'daily_limit', `ครบโควตา ${max} คลิปของวันนี้แล้ว`) }
    taken.push(k)
  }
  return refund
}
