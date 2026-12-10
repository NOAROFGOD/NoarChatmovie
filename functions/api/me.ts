import { guard, json } from '../../server/lib'
import { today } from '../../server/auth'

export const onRequestGet = guard(async ({ user }, db) => {
  const used = await db.prepare('SELECT count FROM quota WHERE k=?').bind(`${today()}:clip:u:${user!.id}`).first<{ count: number }>()
  const news = await db.prepare("SELECT v FROM settings WHERE k='announce'").first<{ v: string }>()
  return json({ name: user!.name, plan: user!.plan, limit: user!.plan === 'free' ? 3 : user!.quota, used: used?.count ?? 0, expires: user!.expires, announce: news?.v ?? '' })
})
