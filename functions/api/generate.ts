import { ASSISTANT_MAX_TOKENS, ASSISTANT_MODEL, DirectorError, MAX_TOKENS, MODEL, buildAssistantMessages, buildMessages, buildProduction, normalizePlan, MIN_AI_SHOTS, parseRequest, readAiResponse } from '../../shared/director'
import { consume, today } from '../../server/auth'
import { HttpError, guard, json, readJson, saveProject } from '../../server/lib'

// POST /api/generate — GLM เขียนบท แล้ว Gemma กำกับภาพ (อย่างละหนึ่งครั้ง ไม่ retry อัตโนมัติ)
export const onRequestPost = guard(async ({ request, env, user, waitUntil }, db) => {
  const req = parseRequest(await readJson(request, 4_000))
  if (!env.AI) throw new HttpError(503, 'not_configured', 'ยังไม่ได้ผูก Workers AI (binding ชื่อ AI)')

  const refund = await consume(db, user!, request, 'ai')
  const cap = Math.max(1, Number(env.DAILY_LIMIT) || 100) // เพดาน AI รวมทั้งระบบ
  if (!(await db.prepare('INSERT INTO usage (day,count) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET count=count+1 WHERE count < ? RETURNING count').bind(today(), cap).first())) {
    await refund()
    throw new HttpError(429, 'daily_limit', 'ระบบ AI ครบโควตารวมของวันนี้แล้ว')
  }
  // สตรีมคำตอบ: กัน timeout (3046) และส่งความคืบหน้าให้หน้าเว็บทีละบรรทัด (NDJSON)
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>()
  const writer = writable.getWriter()
  const enc = new TextEncoder()
  // ผู้ใช้ปิดหน้าไปแล้วก็ยังเขียนบทและบันทึกต่อ
  const send = (o: unknown) => { writer.write(enc.encode(JSON.stringify(o) + '\n')).catch(() => {}) }

  const work = async () => {
    try {
      let result: unknown = await env.AI!.run(MODEL, {
        messages: buildMessages(req),
        response_format: { type: 'json_object' }, // schema บังคับตอนถอดรหัสทำให้ช้ามาก ใช้ json_object แล้วให้ normalizePlan ตรวจแทน
        chat_template_kwargs: { enable_thinking: false },
        max_completion_tokens: MAX_TOKENS,
        max_tokens: MAX_TOKENS,
        temperature: 0.6,
        stream: true,
      })
      if (result instanceof ReadableStream) result = { response: await readStream(result, (shots) => send({ shots })) }
      const raw = readAiResponse(result)
      const { plan } = normalizePlan(raw, MIN_AI_SHOTS, req.brief, true) // ตรวจบทก่อน จะได้ไม่เสีย Neurons กับบทที่ใช้ไม่ได้
      let direction: unknown = {}
      try {
        direction = readAiResponse(await withTimeout(env.AI!.run(ASSISTANT_MODEL, {
          messages: buildAssistantMessages(plan),
          response_format: { type: 'json_object' },
          chat_template_kwargs: { enable_thinking: false },
          max_completion_tokens: ASSISTANT_MAX_TOKENS,
          max_tokens: ASSISTANT_MAX_TOKENS,
          temperature: 0.4,
        }), 45_000))
      } catch (e) {
        console.error('Assistant Director', e) // บทของ GLM ยังใช้ได้
      }
      const { production, warnings } = buildProduction(raw, req, MIN_AI_SHOTS, direction, true)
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
      send({ done: { id, saved, production, warnings } })
    } catch (e) {
      console.error('Workers AI', e)
      await refund()
      const detail = String(e instanceof Error ? e.message : e).slice(0, 200)
      send({ error: e instanceof DirectorError ? e.message : `เรียก Workers AI ไม่สำเร็จ: ${detail}` })
    } finally {
      writer.close().catch(() => {})
    }
  }
  waitUntil(work())
  return new Response(readable, { headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' } })
})

/** อ่าน SSE ของ Workers AI รวมเป็นข้อความเดียว และนับจำนวนช็อตที่เขียนแล้ว
 *  ถ้าสตรีมนิ่งเกิน STALL_MS หรือนานเกิน TOTAL_MS จะหยุดรอ แล้วใช้ส่วนที่ได้มาแล้ว (readAiResponse กู้ช็อตที่จบแล้วให้) */
const STALL_MS = 40_000
const TOTAL_MS = 150_000
async function readStream(stream: ReadableStream, onShots: (n: number) => void) {
  const reader = stream.getReader()
  const dec = new TextDecoder()
  const t0 = Date.now()
  let buf = '', text = '', shots = 0, thinkChars = 0
  for (;;) {
    const left = Math.max(1, Math.min(STALL_MS, TOTAL_MS - (Date.now() - t0)))
    let timer: ReturnType<typeof setTimeout> | undefined
    const next = await Promise.race([
      reader.read(),
      new Promise<'stall'>((res) => { timer = setTimeout(() => res('stall'), left) }),
    ])
    clearTimeout(timer)
    if (next === 'stall') {
      reader.cancel().catch(() => {})
      console.error('AI stream stalled', { ms: Date.now() - t0, shots, thinkChars })
      return text
    }
    const { done, value } = next
    buf += done ? '\n' : dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop()!
    for (const line of lines) {
      const data = line.replace(/^data:\s*/, '').trim()
      if (!data || data === '[DONE]') continue
      try {
        const j = JSON.parse(data)
        const d = j.choices?.[0]?.delta
        if (d?.reasoning_content || d?.reasoning) thinkChars += (d.reasoning_content ?? d.reasoning).length // โมเดลคิดอยู่ ไม่นับเป็นช็อต
        text += j.response ?? d?.content ?? ''
      } catch { /* บรรทัดขาด ข้ามไป */ }
    }
    const n = text.match(/"say"\s*:/g)?.length ?? 0
    if (n > shots) onShots((shots = n))
    if (done) return text
  }
}

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])
