import { HttpError, guard, json, readJson } from '../../server/lib'
import { sha, today, type User } from '../../server/auth'

const only = (u?: User) => { if (u?.plan !== 'admin') throw new HttpError(403, 'forbidden', 'เฉพาะผู้ดูแล') }
const bad = (m: string) => new HttpError(400, 'bad_request', m)
const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10)

function newKey() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n, i) => (i && i % 4 === 0 ? '-' : '') + abc[n % abc.length]).join('')
}

export const onRequestGet = guard(async ({ user }, db) => {
  only(user)
  const { results: users } = await db.prepare('SELECT * FROM keys ORDER BY COALESCE(created,\'\') DESC, name LIMIT 500').all()
  const { results: notices } = await db.prepare('SELECT * FROM notices ORDER BY t DESC LIMIT 50').all()
  return json({ users, notices, today: today() })
})

export const onRequestPost = guard(async ({ user, request, env }, db) => {
  only(user)
  const b = (await readJson(request, 4000)) as Record<string, unknown>
  const id = String(b.id ?? '')
  const plan = b.plan === 'plus' ? 'plus' : 'free'
  const quota = plan === 'plus' ? Math.min(1000, Math.max(1, Math.floor(Number(b.quota)) || 20)) : 3
  const name = text(b.name, 40) || 'ผู้ใช้'
  const days = Math.min(3650, Math.max(0, Math.floor(Number(b.days)) || 0))
  const find = async () => {
    const row = await db.prepare('SELECT expires FROM keys WHERE id=?').bind(id).first<{ expires: string | null }>()
    if (!row) throw new HttpError(404, 'not_found', 'ไม่พบคีย์ (อาจถูกลบไปแล้ว)')
    return row
  }

  switch (b.action) {
    case 'create': {
      const custom = text(b.key, 65).toUpperCase()
      if (custom && !/^[A-Z0-9-]{8,64}$/.test(custom)) throw bad('คีย์ต้องยาว 8-64 ตัว (A-Z, 0-9, -)')
      const key = custom || newKey()
      const hash = await sha(key)
      if (key === env.ADMIN_KEY!.toUpperCase() || (await db.prepare('SELECT 1 AS x FROM keys WHERE id=?').bind(hash).first()))
        throw new HttpError(409, 'duplicate', 'ใช้คีย์นี้ไม่ได้ ลองคีย์อื่น')
      const expires = days ? addDays(today(), days) : null
      await db.prepare('INSERT INTO keys (id,name,plan,quota,expires,banned,hint,note,created) VALUES (?,?,?,?,?,0,?,?,?)')
        .bind(hash, name, plan, quota, expires, `${key.slice(0, 4)}••••${key.slice(-4)}`, text(b.note, 80), new Date().toISOString())
        .run()
      return json({ key, expires }) // คีย์เต็มแสดงครั้งเดียว เก็บเฉพาะ hash
    }
    case 'update':
      await find()
      await db.prepare('UPDATE keys SET name=?,note=?,plan=?,quota=?,banned=? WHERE id=?').bind(name, text(b.note, 80), plan, quota, b.banned ? 1 : 0, id).run()
      return json({ ok: true })
    case 'extend': {
      const { expires } = await find()
      if (!days) throw bad('ระบุจำนวนวัน')
      if (!expires) throw bad('คีย์นี้ใช้ได้ตลอดชีพอยู่แล้ว')
      const next = addDays(expires > today() ? expires : today(), days) // ต่อจากวันเดิมถ้ายังไม่หมด
      await db.prepare('UPDATE keys SET expires=? WHERE id=?').bind(next, id).run()
      return json({ expires: next })
    }
    case 'delete':
      await find()
      await db.prepare('DELETE FROM keys WHERE id=?').bind(id).run()
      await db.prepare('DELETE FROM sessions WHERE user=?').bind(id).run() // เตะออกทันที
      await db.prepare('DELETE FROM notices WHERE target=?').bind(id).run()
      return json({ ok: true })
    case 'notice': {
      const body = text(b.text, 500)
      if (!body) throw bad('พิมพ์ข้อความก่อน')
      const target = String(b.target ?? 'all')
      if (target !== 'all') await db.prepare('SELECT 1 AS x FROM keys WHERE id=?').bind(target).first().then((r) => { if (!r) throw bad('ไม่พบผู้ใช้ปลายทาง') })
      const level = ['info', 'warn', 'promo'].includes(String(b.level)) ? String(b.level) : 'info'
      await db.prepare('INSERT INTO notices (id,t,title,text,level,target) VALUES (?,?,?,?,?,?)')
        .bind(crypto.randomUUID(), new Date().toISOString(), text(b.title, 60) || 'ประกาศ', body, level, target)
        .run()
      return json({ ok: true })
    }
    case 'deleteNotice':
      await db.prepare('DELETE FROM notices WHERE id=?').bind(id).run()
      return json({ ok: true })
    default:
      throw bad('คำสั่งไม่ถูกต้อง')
  }
})
