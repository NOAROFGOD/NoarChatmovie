import { MAX_TOKENS, MODEL, PLAN_SCHEMA, buildMessages, buildProduction, parseRequest, readAiResponse } from '../../shared/director'
import { HttpError, guard, json, readJson, saveProject } from '../../server/lib'

// POST /api/generate — เรียก AI หนึ่งครั้งต่อคำขอ ไม่ retry อัตโนมัติ
export const onRequestPost = guard(async ({ request, env }, db) => {
  const req = parseRequest(await readJson(request, 4_000))
  if (!env.AI) throw new HttpError(503, 'not_configured', 'ยังไม่ได้ผูก Workers AI (binding ชื่อ AI)')

  const limit = Math.max(1, Math.floor(Number(env.DAILY_LIMIT)) || 10)
  const used = await db
    .prepare(
      'INSERT INTO usage (day,count) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET count=count+1 WHERE count < ? RETURNING count',
    )
    .bind(new Date().toISOString().slice(0, 10), limit)
    .first<{ count: number }>()
  if (!used) throw new HttpError(429, 'daily_limit', `ครบโควตา ${limit} ครั้งของวันนี้แล้ว (รีเซ็ต 07:00 น.)`)

  let result: unknown
  try {
    result = await env.AI.run(MODEL, {
      messages: buildMessages(req),
      guided_json: PLAN_SCHEMA,
      max_tokens: MAX_TOKENS,
      temperature: 0.5,
    })
  } catch (e) {
    console.error('Workers AI', e)
    throw new HttpError(502, 'ai_failed', 'เรียก Workers AI ไม่สำเร็จ (โมเดลไม่พร้อม หรือ Neurons หมด)')
  }

  const { production, warnings } = buildProduction(readAiResponse(result), req)
  const id = crypto.randomUUID()
  let saved = true
  try {
    await saveProject(db, id, production)
  } catch (e) {
    console.error('save', e)
    saved = false // ยังคืนบทให้ผู้ใช้ จะได้ไม่เสีย Neurons ฟรี
    warnings.push('บันทึกโปรเจกต์ไม่สำเร็จ ให้กดบันทึกอีกครั้งที่หน้า Story Setup')
  }
  return json({ id, saved, production, warnings, used: used.count, limit })
})
