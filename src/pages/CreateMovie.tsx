import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Wand2 } from 'lucide-react'
import { Button, Card, Field, PageHeader, Segmented, cn } from '../components/ui'
import { generate, getCode, setCode, toDraft } from '../api'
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
  const [code, setCodeInput] = useState(getCode())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [voice, setVoice] = useState<'male' | 'female'>(draft.voice)
  const [music, setMusic] = useState(draft.music)

  const selected = genres.find((g) => g.id === genre)!
  const ready = topic.trim().length > 3 && code.length > 0 && !busy

  const submit = async () => {
    setBusy(true)
    setError('')
    setCode(code)
    try {
      const r = await generate({ genre, topic: topic.trim(), voice, music, brand: draft.brand })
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
      <PageHeader
        title="สร้างหนังใหม่"
        subtitle="เลือกแนวเรื่อง ใส่หัวข้อ แล้วไปตั้งบทต่อในขั้นถัดไป"
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="mb-4 font-medium text-white">1. เลือกแนวเรื่อง</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {genres.map((g) => {
                const on = g.id === genre
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGenre(g.id)}
                    className={cn(
                      'relative overflow-hidden rounded-xl border p-4 text-left transition',
                      on ? 'border-gold-400/60 shadow-glow' : 'border-ink-600 hover:border-ink-500',
                    )}
                    style={{ background: `linear-gradient(145deg, ${g.from}55, ${g.to}aa)` }}
                  >
                    {on && (
                      <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-gold-400 text-ink-950">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                    <div className="text-3xl">{g.emoji}</div>
                    <div className="mt-2 font-medium text-white">{g.name}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-ink-200/80">{g.desc}</div>
                  </button>
                )
              })}
            </div>
          </Card>

          <Card className="space-y-5 p-6">
            <h3 className="font-medium text-white">2. รายละเอียด</h3>
            <Field label="หัวข้อ / ไอเดียหลัก">
              <textarea
                className="field min-h-[92px] resize-y"
                placeholder="เช่น ถ้าโลกหยุดหมุน 1 วินาที จะเกิดอะไรขึ้น"
                maxLength={300}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="ความยาวคลิป">
                <div className="field">120 วินาที</div>
              </Field>
              <Field label="เสียงบรรยาย">
                <Segmented
                  value={voice}
                  onChange={setVoice}
                  options={[
                    { value: 'male', label: 'ชาย' },
                    { value: 'female', label: 'หญิง' },
                  ]}
                />
              </Field>
            </div>
            <Field label="อารมณ์ดนตรี">
              <select className="field" value={music} onChange={(e) => setMusic(e.target.value)}>
                {musics.map((m) => (
                  <option key={m.v} value={m.v}>
                    {m.l}
                  </option>
                ))}
              </select>
            </Field>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-8 xl:self-start">
          <Card className="overflow-hidden">
            <div
              className="grid h-32 place-items-center text-6xl"
              style={{ background: `linear-gradient(145deg, ${selected.from}, ${selected.to})` }}
            >
              {selected.emoji}
            </div>
            <div className="space-y-3 p-5 text-sm">
              <div className="font-display text-lg font-semibold text-white">{selected.name}</div>
              <dl className="space-y-2 text-ink-300">
                <div className="flex justify-between"><dt>ความยาว</dt><dd className="text-white">120 วินาที</dd></div>
                <div className="flex justify-between"><dt>เสียง</dt><dd className="text-white">{voice === 'male' ? 'ชาย' : 'หญิง'}</dd></div>
                <div className="flex justify-between"><dt>ดนตรี</dt><dd className="text-white">{musics.find((m) => m.v === music)?.l}</dd></div>
                <div className="flex justify-between"><dt>ขนาด</dt><dd className="text-white">1080×1920</dd></div>
              </dl>
              <Field label="รหัสเข้าสตูดิโอ">
                <input className="field" type="password" value={code} onChange={(e) => setCodeInput(e.target.value)} />
              </Field>
              <Button variant="primary" icon={Wand2} className="w-full" disabled={!ready} onClick={submit}>
                {busy ? 'AI กำลังเขียนบท…' : 'ให้ AI สร้างบท'} <ArrowRight size={16} />
              </Button>
              {error && <p role="alert" className="text-center text-xs text-red-300">{error}</p>}
              {!ready && !busy && <p className="text-center text-xs text-ink-400">ใส่หัวข้ออย่างน้อย 4 ตัวอักษร และรหัสเข้าสตูดิโอ</p>}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
