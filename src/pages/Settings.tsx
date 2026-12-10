import { useState } from 'react'
import { Check, Save } from 'lucide-react'
import { Button, Card, Field, MockNote, PageHeader, Segmented, Toggle } from '../components/ui'

export default function Settings() {
  const [brand, setBrand] = useState('@ชื่อช่องของคุณ')
  const [quality, setQuality] = useState<'720p' | '1080p'>('1080p')
  const [voice, setVoice] = useState<'male' | 'female'>('male')
  const [musicDb, setMusicDb] = useState(15)
  const [sfx, setSfx] = useState(true)
  const [amb, setAmb] = useState(true)
  const [aiLabel, setAiLabel] = useState(true)
  const [notify, setNotify] = useState(true)
  const [saved, setSaved] = useState(false)

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="ค่าเริ่มต้นของสตูดิโอ (ตอนนี้ยังไม่บันทึกถาวร)"
        actions={
          <Button variant="primary" icon={saved ? Check : Save} onClick={save}>
            {saved ? 'บันทึกแล้ว' : 'บันทึก'}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5 p-6">
          <h3 className="font-medium text-white">ช่องและแบรนด์</h3>
          <Field label="ชื่อช่อง (ขึ้นด้านบนทุกเฟรม)">
            <input className="field" value={brand} onChange={(e) => setBrand(e.target.value)} />
          </Field>
          <Field label="คุณภาพการเรนเดอร์เริ่มต้น">
            <Segmented
              value={quality}
              onChange={setQuality}
              options={[
                { value: '720p', label: '720p เร็ว' },
                { value: '1080p', label: '1080p (1080×1920)' },
              ]}
            />
          </Field>
          <div className="divide-y divide-ink-700 border-t border-ink-700">
            <Toggle
              checked={aiLabel}
              onChange={setAiLabel}
              label="ใส่ข้อความ “สร้างด้วย AI” ในแคปชัน"
              hint="ตามกติกาแพลตฟอร์ม"
            />
          </div>
        </Card>

        <Card className="space-y-5 p-6">
          <h3 className="font-medium text-white">เสียงและดนตรี</h3>
          <Field label="เสียงบรรยายเริ่มต้น">
            <Segmented
              value={voice}
              onChange={setVoice}
              options={[
                { value: 'male', label: 'ชาย' },
                { value: 'female', label: 'หญิง' },
              ]}
            />
          </Field>
          <Field label={`ดนตรีเบากว่าเสียงพูด ${musicDb} dB`}>
            <input
              type="range"
              min={5}
              max={30}
              value={musicDb}
              onChange={(e) => setMusicDb(Number(e.target.value))}
              className="w-full accent-[#ecbf63]"
            />
          </Field>
          <div className="divide-y divide-ink-700 border-t border-ink-700">
            <Toggle checked={sfx} onChange={setSfx} label="เสียงประกอบอัตโนมัติ (SFX)" />
            <Toggle checked={amb} onChange={setAmb} label="เสียงบรรยากาศ" />
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="mb-2 font-medium text-white">การแจ้งเตือน</h3>
          <div className="divide-y divide-ink-700">
            <Toggle checked={notify} onChange={setNotify} label="แจ้งเตือนเมื่อเรนเดอร์เสร็จ" />
          </div>
        </Card>

        <Card className="space-y-3 p-6">
          <h3 className="font-medium text-white">การเชื่อมต่อ</h3>
          <p className="text-sm text-ink-300">
            ยังไม่ได้เชื่อม AI, API หรือระบบเรนเดอร์ ทุกหน้าใช้ข้อมูลจำลอง
          </p>
          <MockNote />
        </Card>
      </div>
    </>
  )
}
