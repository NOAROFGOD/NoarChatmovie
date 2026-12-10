import { guard, json } from '../../../server/lib'

export const onRequestGet = guard(async (_ctx, db) => {
  const { results } = await db
    .prepare('SELECT id,title,genre,shots,updated FROM projects ORDER BY updated DESC LIMIT 50')
    .all()
  return json({ projects: results })
})
