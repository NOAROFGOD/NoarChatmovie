import { DirectorError, MAX_TOKENS, MODEL, PLAN_SCHEMA, buildMessages, buildProduction, parseRequest, readAiResponse } from '../../shared/director'
import { consume, today } from '../../server/auth'
import { HttpError, guard, json, readJson, saveProject } from '../../server/lib'

// POST /api/generate — เรียก AI หนึ่งครั้งต่อคำขอ ไม่ retry อัตโนมัติ
export const onRequestPost = guard(async ({ request, env, user }, db) => {
  const req = parseRequest(await readJson(request, 4_000))
  if (!env.AI) throw new HttpError(503, 'not_configured', 'ยังไม่ได้ผูก Workers AI (binding ชื่อ AI)')

  const refund = await consume(db, user!, request, 'ai')
  const cap = Math.max(1, Number(env.DAILY_LIMIT) || 100) // เพดาน AI รวมทั้งระบบ
  if (!(await db.prepare('INSERT INTO usage (day,count) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET count=count+1 WHERE count < ? RETURNING count').bind(today(), cap).first())) {
    await refund()
    throw new HttpError(429, 'daily_limit', 'ระบบ AI ครบโควตารวมของวันนี้แล้ว')
  }
  let result: unknown
  let built: ReturnType<typeof buildProduction>
  try {
    result = await env.AI.run(MODEL, {
      messages: buildMessages(req),
      guided_json: PLAN_SCHEMA,
      max_tokens: MAX_TOKENS,
      temperature: 0.5,
    })
  } catch (e) {
    console.error('Workers AI', e)
    await refund()
    const detail = String(e instanceof Error ? e.message : e).slice(0, 200)
    throw new HttpError(502, 'ai_failed', `เรียก Workers AI ไม่สำเร็จ: ${detail}`)
  }
  try {
    built = buildProduction(readAiResponse(result), req)
  } catch (e) {
    console.error('AI plan', e)
    await refund()
    if (e instanceof DirectorError) throw new HttpError(502, 'ai_bad_plan', e.message)
    throw e
  }

  const { production, warnings } = built
  const id = crypto.randomUUID()
  let saved = true
  try {
    await saveProject(db, id, production)
    await db.prepare('INSERT INTO owners (project,user) VALUES (?,?)').bind(id, user!.id).run()
  } catch (e) {
    console.error('save', e)
    saved = false // ยังคืนบทให้ผู้ใช้ จะได้ไม่เสีย Neurons ฟรี
    warnings.push('บันทึกโปรเจกต์ไม่สำเร็จ ให้กดบันทึกอีกครั้งที่หน้า Story Setup')
  }
  return json({ id, saved, production, warnings })
})
