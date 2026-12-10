import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wand2 } from 'lucide-react'
import { Button, Card, Field, PageHeader, Progress, Segmented } from '../components/ui'
import { generate, toDraft } from '../api'
import { genres } from '../data/mock'
import { useDraft } from '../store'
import type { Genre } from '../types'

const musics = [
  { v: 'auto', l: 'อัตโนมัติ (ตามฉาก)' },
  { v: 'calm', l: 'สงบ' },
  { v: 'mystery', l: 'ลึกลับ' },
  { v: 'tense', l: 'ตึงเครียด' },
  { v: 'wonder', l: 'น่าอัศจรรย์' },
  { v: 'happy', l: 'สนุกสนาน' },
  { v: 'sad', l: 'เศร้า' },
  { v: 'epic', l: 'ยิ่งใหญ่' },
  { v: 'none', l: 'ไม่ใช้ดนตรี' },
]

export default function CreateMovie() {
  const nav = useNavigate()
  const { draft, setDraft } = useDraft()
  const [genre, setGenre] = useState<Genre>(draft.genre)
  const [topic, setTopic] = useState('')
  const [extra, setExtra] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [voice, setVoice] = useState<'male' | 'female'>(draft.voice)
  const [music, setMusic] = useState(draft.music)

  const [shots, setShots] = useState(0)
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    if (!busy) return
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [busy])
  const ready = topic.trim().length > 3 && !busy

  const submit = async () => {
    setBusy(true)
    setError('')
    setShots(0)
    setSecs(0)
    try {
      const r = await generate({ genre, topic: topic.trim(), voice, music, brand: draft.brand,
        brief: extra.trim() }, setShots)
      setDraft(toDraft(r.id, r.production))
      if (r.warnings.length) console.warn(r.warnings)
      nav('/story')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'เกิดข้อผิดพลาด')
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="สร้างหนังใหม่" />

      <div className="mx-auto max-w-xl space-y-3">
        <Card className="space-y-3 p-4">
          <Field label="แนวเรื่อง">
            <select className="field" value={genre} onChange={(e) => setGenre(e.target.value as Genre)}>
              {genres.map((g) => <option key={g.id} value={g.id}>{g.emoji} {g.name}</option>)}
            </select>
          </Field>
          <Field label="หัวข้อ / ไอเดียหลัก">
            <textarea className="field resize-y" rows={2} maxLength={300} placeholder="เช่น ถ้าโลกหยุดหมุน 1 วินาที จะเกิดอะไรขึ้น" value={topic} onChange={(e) => setTopic(e.target.value)} />
          </Field>
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <Field label="เสียงบรรยาย">
              <Segmented value={voice} onChange={setVoice} options={[{ value: 'male', label: 'ชาย' }, { value: 'female', label: 'หญิง' }]} />
            </Field>
            <Field label="ดนตรี">
              <select className="field" value={music} onChange={(e) => setMusic(e.target.value)}>
                {musics.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
              </select>
            </Field>
          </div>
        </Card>

        <Card className="p-4">
          <Field label="ข้อเท็จจริง / ชื่อ / สิ่งที่ห้ามมี (ไม่บังคับ)">
            <textarea className="field resize-y" rows={2} maxLength={300} placeholder="AI เลือกโหมด อารมณ์ และตอนจบเอง ใส่เฉพาะข้อมูลที่ต้องการให้ใช้หรือห้ามใช้" value={extra} onChange={(e) => setExtra(e.target.value)} />
          </Field>
        </Card>

        <Button variant="primary" icon={Wand2} className="w-full" disabled={!ready} onClick={submit}>
          {busy ? 'AI กำลังเขียนบท…' : 'ให้ AI สร้างบท'}
        </Button>
        {busy && (
          <div role="status" className="space-y-1.5 text-xs text-ink-300">
            <Progress value={shots ? Math.min(95, 10 + (shots / 28) * 85) : 5} />
            <p className="text-center">
              {!shots ? 'กำลังวางโครงเรื่อง' : shots < 28 ? `เขียนแล้ว ${shots} จากประมาณ 28 ช็อต` : 'กำลังตรวจและบันทึกบท'} ({secs} วินาที)
            </p>
          </div>
        )}
        {error && <p role="alert" className="text-center text-xs text-red-300">{error}</p>}
        <p className="text-center text-xs text-ink-400">120 วินาที, 1080×1920{!ready && !busy && ' (ใส่หัวข้ออย่างน้อย 4 ตัวอักษร)'}</p>
      </div>
    </>
  )
}
