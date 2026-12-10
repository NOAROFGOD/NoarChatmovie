import { guard, json, readJson } from '../../../server/lib'
import { voiceSynthesize } from '../../../server/audio'

// POST /api/voice/synthesize — สร้างเสียง 1 บรรทัด (ใช้ cache ก่อนเสมอ)
export const onRequestPost = guard(async ({ request, env }, db) => json(await voiceSynthesize(env, db, await readJson(request, 2_000))))
