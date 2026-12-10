import { HttpError, guard, json, readJson } from '../../server/lib'
import { sha, type User } from '../../server/auth'

const only = (u?: User) => { if (u?.plan !== 'admin') throw new HttpError(403, 'forbidden', 'เฉพาะผู้ดูแล') }

export const onRequestGet = guard(async ({ user }, db) => {
  only(user)
  const { results } = await db.prepare('SELECT * FROM keys ORDER BY name LIMIT 500').all()
  return json({ users: results })
})

export const onRequestPost = guard(async ({ user, request }, db) => {
  only(user)
  const b = (await readJson(request, 4000)) as Record<string, unknown>
  if (b.action === 'announce') {
    await db.prepare("INSERT OR REPLACE INTO settings (k,v) VALUES ('announce',?)").bind(String(b.text ?? '').slice(0, 500)).run()
    return json({ ok: true })
  }
  const plan = b.plan === 'plus' ? 'plus' : 'free'
  const quota = plan === 'plus' ? Math.min(1000, Math.max(1, Math.floor(Number(b.quota)) || 20)) : 3
  const expires = /^\d{4}-\d\d-\d\d$/.test(String(b.expires)) ? String(b.expires) : null
  const name = String(b.name ?? '').trim().slice(0, 60) || 'ผู้ใช้'
  if (b.action === 'create') {
    const key = 'NOAR-' + crypto.randomUUID().replace(/-/g, '').slice(0, 24)
    await db.prepare('INSERT INTO keys (id,name,plan,quota,expires,banned) VALUES (?,?,?,?,?,0)').bind(await sha(key), name, plan, quota, expires).run()
    return json({ key }) // แสดงครั้งเดียว เก็บเฉพาะ hash
  }
  if (b.action === 'update') {
    await db.prepare('UPDATE keys SET name=?,plan=?,quota=?,expires=?,banned=? WHERE id=?').bind(name, plan, quota, expires, b.banned ? 1 : 0, String(b.id)).run()
    return json({ ok: true })
  }
  throw new HttpError(400, 'bad_request', 'คำสั่งไม่ถูกต้อง')
})
