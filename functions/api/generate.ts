import {
  ASSISTANT_MAX_TOKENS, ASSISTANT_MODEL, DirectorError, MAX_TOKENS, MIN_AI_SHOTS, MODEL, PLAN_SCHEMA,
  assertScriptIntact, buildAssistantMessages, buildMessages, buildProduction, buildScriptMessages, mergeScriptPlan,
  normalizePlan, parseRequest, readAiResponse, scriptSchema, splitScript,
} from '../../shared/director'
import { Budget, GENERATE_BUDGET, allot, messagesChars } from '../../shared/budget'
import { consume, today } from '../../server/auth'
import { HttpError, guard, readJson, saveProject } from '../../server/lib'
import { logAi } from '../../server/usage'

// POST /api/generate — ทุกโหมด: Gemma 4 (Creator) หนึ่งครั้ง แล้ว GLM (ผู้ช่วย) เกลางานภาพหนึ่งครั้ง ไม่ retry อัตโนมัติ
//   AI CREATOR  (source = ai):   Gemma เขียนบทและเนื้อเรื่องเอง
//   USER SCRIPT (source = user): บทผู้ใช้ถูกตัดเป็นช่วงด้วยโค้ด Gemma จัดฉาก/ตัวละคร/กล้อง/อารมณ์ อ้างด้วยเลขช่วง ห้ามแตะบท
// งบรวมต่อเรื่อง ≤ 1,000 Neurons (ขั้นถามรายละเอียด ≤ 60 + ขั้นนี้ ≤ 940) ดู shared/budget.ts
const CREATOR_SHARE = 0.62 // ส่วนของงบที่ให้ Creator ที่เหลือเป็นของผู้ช่วย
const ASSISTANT_MIN_OUT = 1500 // ถ้างบเหลือให้ผู้ช่วยตอบได้น้อยกว่านี้ ข้ามขั้นผู้ช่วย (บทยังใช้ได้)

export const onRequestPost = guard(async ({ request, env, user, waitUntil }, db) => {
  const req = parseRequest(await readJson(request, 16_000))
  if (!env.AI) throw new HttpError(503, 'not_configured', 'ยังไม่ได้ผูก Workers AI (binding ชื่อ AI)')
  const userMode = req.source === 'user'
  // ตรวจบทผู้ใช้ก่อนหักโควตา/เรียก AI (บทยาวเกินจะไม่เสีย Neurons)
  const segs = userMode ? splitScript(req.script!) : []

  const budget = new Budget(GENERATE_BUDGET)
  const creatorMsgs = userMode ? buildScriptMessages(req, segs) : buildMessages(req)
  const creatorIn = messagesChars(creatorMsgs)
  const creatorMax = allot(MODEL, budget.total * CREATOR_SHARE, creatorIn, MAX_TOKENS, userMode ? segs.length * 40 : 3000)
  if (!creatorMax) throw new HttpError(413, 'over_budget', 'บทยาวเกินงบ AI ต่อเรื่อง (1,000 Neurons) ลดความยาวบทแล้วลองใหม่')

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
    const warnings: string[] = []
    try {
      // ── 1) Gemma 4: Creator ──
      let result: unknown = await env.AI!.run(MODEL, {
        messages: creatorMsgs,
        response_format: { type: 'json_schema', json_schema: { name: 'plan', schema: userMode ? scriptSchema(segs.length) : PLAN_SCHEMA } },
        chat_template_kwargs: { enable_thinking: false },
        max_completion_tokens: creatorMax,
        max_tokens: creatorMax,
        temperature: userMode ? 0.3 : 0.5,
        stream: true,
      })
      let creatorText = ''
      if (result instanceof ReadableStream) {
        const s = await readStream(result, userMode ? /"n"\s*:/g : /"say"\s*:/g, (shots) => send({ shots }))
        creatorText = s.text
        result = { response: s.text, ...(s.usage ? { usage: s.usage } : {}) }
      }
      budget.record(MODEL, creatorIn, result, creatorText || JSON.stringify((result as any)?.response ?? ''), creatorMax)

      let raw: unknown
      if (userMode) {
        let ai: unknown = {}
        try { ai = readAiResponse(result) } catch { warnings.push('AI จัดภาพไม่สำเร็จบางส่วน ใช้ภาพค่าเริ่มต้นแทน') }
        const merged = mergeScriptPlan(ai, segs, req)
        if (merged.missing) warnings.push(`AI จัดภาพได้ ${segs.length - merged.missing}/${segs.length} ช็อต ที่เหลือใช้ค่าเริ่มต้น`)
        raw = merged.raw
      } else {
        raw = readAiResponse(result)
      }
      const { plan } = normalizePlan(raw, userMode ? 1 : MIN_AI_SHOTS, req.brief, !userMode, req.source) // ตรวจก่อน จะได้ไม่เสีย Neurons กับบทที่ใช้ไม่ได้

      // ── 2) GLM: ผู้ช่วยผู้กำกับ (เฉพาะงานภาพ) ภายในงบที่เหลือ ──
      let direction: unknown
      const asMsgs = buildAssistantMessages(plan)
      const asIn = messagesChars(asMsgs)
      const asMax = allot(ASSISTANT_MODEL, budget.left, asIn, ASSISTANT_MAX_TOKENS, ASSISTANT_MIN_OUT)
      if (!asMax) warnings.push('งบ AI ไม่พอสำหรับผู้ช่วยผู้กำกับ ใช้ภาพจาก Gemma อย่างเดียว')
      else {
        send({ stage: 'assistant' })
        try {
          const r = await env.AI!.run(ASSISTANT_MODEL, {
            messages: asMsgs,
            response_format: { type: 'json_object' },
            chat_template_kwargs: { enable_thinking: false },
            max_completion_tokens: asMax,
            max_tokens: asMax,
            temperature: 0.4,
          })
          const out = (r as any)?.response ?? (r as any)?.choices?.[0]?.message?.content ?? ''
          budget.record(ASSISTANT_MODEL, asIn, r, typeof out === 'string' ? out : JSON.stringify(out), asMax)
          direction = readAiResponse(r)
        } catch (e) {
          console.error('Assistant Director', e) // บทของ Gemma ยังใช้ได้
          direction = {} // ให้ buildProduction แจ้งว่าผู้ช่วยผู้กำกับปรับได้ 0 ช็อต
        }
      }

      const built = buildProduction(raw, req, userMode ? 1 : MIN_AI_SHOTS, direction, !userMode)
      const production = built.production
      warnings.push(...built.warnings)
      if (userMode) assertScriptIntact(req.script!, production) // ด่านสุดท้าย: บทต้องตรงต้นฉบับ
      production.meta.neurons = budget.summary()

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
      await logAi(db, { user: user!.id, kind: 'story', project: id, source: req.source ?? 'ai', neurons: budget.spent, steps: budget.steps, day: today() })
      send({ done: { id, saved, production, warnings } })
    } catch (e) {
      console.error('Workers AI', e)
      await refund()
      // ล้มก็เสีย Neurons ไปแล้ว บันทึกไว้ให้ Admin เห็น
      await logAi(db, { user: user!.id, kind: 'story_failed', source: req.source ?? 'ai', neurons: budget.spent, steps: budget.steps, day: today() })
      const detail = String(e instanceof Error ? e.message : e).slice(0, 200)
      send({ error: e instanceof DirectorError ? e.message : `เรียก Workers AI ไม่สำเร็จ: ${detail}` })
    } finally {
      writer.close().catch(() => {})
    }
  }
  waitUntil(work())
  return new Response(readable, { headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' } })
})

/** อ่าน SSE ของ Workers AI รวมเป็นข้อความเดียว นับช็อตที่เขียนแล้ว และเก็บ usage (ถ้ามี) */
async function readStream(stream: ReadableStream, marker: RegExp, onShots: (n: number) => void) {
  const reader = stream.getReader()
  const dec = new TextDecoder()
  let buf = '', text = '', shots = 0
  let usage: unknown
  for (;;) {
    const { done, value } = await reader.read()
    buf += done ? '\n' : dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop()!
    for (const line of lines) {
      const data = line.replace(/^data:\s*/, '').trim()
      if (!data || data === '[DONE]') continue
      let j: any
      try { j = JSON.parse(data) } catch { continue }
      if (j.usage) usage = j.usage
      text += j.response ?? j.choices?.[0]?.delta?.content ?? ''
    }
    const n = text.match(marker)?.length ?? 0
    if (n > shots) onShots((shots = n))
    if (done) return { text, usage }
  }
}
