// ทดสอบ AI Director ด้วย AI และ D1 จำลอง (ไม่เสีย Neurons): npx tsx scripts/test-director.ts
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { onRequestPost } from '../functions/api/generate'

const plan = {
  title: 'ทดสอบ', hook: 'อะไรเอ่ย', tone: 'สนุก', caption: 'ทดสอบ', hashtags: ['#a'],
  characters: [{ model: 'monk', name: 'หลวงพี่', role: 'พระ' }, { model: 'boy', name: 'ต้น', role: 'เด็ก' }],
  shots: Array.from({ length: 28 }, (_, i) => ({
    sec: 3 + (i % 4), scene: `ฉาก ${Math.floor(i / 4) + 1}`, bg: i === 3 ? 'nowhere' : 'temple_yard_day',
    items: ['monk', 'boy', 'chedi'], view: 'mid', cam: 'push', mood: 'shock',
    speaker: i % 3 === 0 ? 'boy' : 'narrator', say: 'ถ้าคืนนี้ดวงจันทร์หายไปจากท้องฟ้าเราจะเป็นอย่างไร',
  })),
}
let calls = 0
let count = 0
let response: unknown = plan
const stmt = (sql: string): any => ({
  bind: (...v: unknown[]) => ({ ...stmt(sql), first: async () => (count < (v[1] as number) ? { count: ++count } : null) }),
  run: async () => {},
})
const env = {
  STUDIO_ACCESS_CODE: 'test-code', DAILY_LIMIT: '3', DB: { prepare: stmt },
  AI: { run: async () => (calls++, { response }) },
}
const post = (code = 'test-code', topic = 'ถ้าดวงจันทร์หายไป') =>
  onRequestPost({
    env, params: {},
    request: new Request('http://x/api/generate', { method: 'POST', headers: { 'x-studio-code': code }, body: JSON.stringify({ topic }) }),
  })

assert.equal((await post('wrong')).status, 401)
assert.equal((await post('test-code', 'ก')).status, 400)
assert.equal(calls, 0)
const ok = await post()
assert.equal(ok.status, 200)
const { production } = (await ok.json()) as any
assert.equal(production.timeline.length, 28)
assert.equal(production.timeline.at(-1).end, 120)
production.timeline.forEach((t: any, i: number, a: any[]) => i && assert.equal(t.start, a[i - 1].end))
response = '{"shots": [tru'
assert.equal((await post()).status, 502)
response = { ...plan, shots: plan.shots.slice(0, 3) }
assert.equal((await post()).status, 502)
assert.equal((await post()).status, 429)
assert.equal(calls, 3)
writeFileSync(process.env.STORY_OUT ?? 'story.sample.json', JSON.stringify(production.story, null, 2))
console.log('ผ่านทุกข้อ')
