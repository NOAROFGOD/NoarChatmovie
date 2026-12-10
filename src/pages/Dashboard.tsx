import { useNavigate } from 'react-router-dom'
import { ArrowRight, Clapperboard, Clock, Film, HardDrive, Plus, Sparkles } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Progress, Stat, statusTone } from '../components/ui'
import { MovieCard } from '../components/Shared'
import { characters, movies, renderJobs, scenes, statusLabel, weeklyClips } from '../data/mock'

export default function Dashboard() {
  const nav = useNavigate()
  const max = Math.max(...weeklyClips.map((w) => w.v))
  const active = renderJobs.filter((j) => j.status === 'rendering' || j.status === 'queued')

  return (
    <>
      <PageHeader
        title="สวัสดี ยินดีต้อนรับกลับ 👋"
        subtitle="ภาพรวมสตูดิโอทำคลิปการ์ตูนกระดาษตัดของคุณ"
        actions={
          <Button variant="primary" icon={Plus} onClick={() => nav('/create')}>
            สร้างหนังใหม่
          </Button>
        }
      />

      {/* Hero */}
      <Card className="relative mb-6 overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-iris-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-gold-400/10 blur-3xl" />
        <div className="relative max-w-xl">
          <Badge tone="gold">
            <Sparkles size={12} /> เริ่มต้นเร็ว
          </Badge>
          <h2 className="mt-3 font-display text-2xl font-semibold text-white sm:text-3xl">
            จากไอเดียหนึ่งประโยค <span className="gold-text">สู่คลิปแนวตั้ง 1080×1920</span>
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            เลือกแนวเรื่อง ตั้งบท จัดช็อตด้วยตัวละครและฉากที่วาดไว้แล้ว แล้วส่งเข้าคิวเรนเดอร์
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="primary" icon={Clapperboard} onClick={() => nav('/create')}>
              เริ่มสร้างหนัง
            </Button>
            <Button onClick={() => nav('/studio')} icon={Film}>
              เปิด Movie Studio
            </Button>
          </div>
        </div>
      </Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="หนังทั้งหมด" value={String(movies.length)} hint="+3 สัปดาห์นี้" icon={Film} />
        <Stat label="กำลังเรนเดอร์" value={String(active.length)} hint="อยู่ในคิว" icon={Clock} />
        <Stat label="ตัวละคร / ฉาก" value={`${characters.length} / ${scenes.length}`} hint="ในคลังตัวอย่าง" icon={Sparkles} />
        <Stat label="พื้นที่ใช้ไป" value="2.4 GB" hint="จาก 10 GB" icon={HardDrive} />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-medium text-white">คลิปที่สร้างในสัปดาห์นี้</h3>
              <p className="text-xs text-ink-400">รวม {weeklyClips.reduce((a, b) => a + b.v, 0)} คลิป</p>
            </div>
          </div>
          <div className="flex h-44 items-end gap-3">
            {weeklyClips.map((w) => (
              <div key={w.d} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs text-ink-300">{w.v}</span>
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-iris-600/70 to-gold-400"
                  style={{ height: `${(w.v / max) * 100}%` }}
                />
                <span className="text-xs text-ink-400">{w.d}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-medium text-white">คิวเรนเดอร์</h3>
            <button
              onClick={() => nav('/render')}
              className="inline-flex items-center gap-1 text-xs text-gold-300 hover:underline"
            >
              ดูทั้งหมด <ArrowRight size={12} />
            </button>
          </div>
          <div className="space-y-4">
            {renderJobs.slice(0, 3).map((j) => (
              <div key={j.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="line-clamp-1 text-sm text-ink-100">{j.title}</span>
                  <Badge tone={statusTone(j.status)}>{statusLabel[j.status]}</Badge>
                </div>
                <Progress value={j.progress} tone={j.status === 'done' ? 'green' : j.status === 'failed' ? 'red' : 'gold'} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-white">หนังล่าสุด</h3>
        <button onClick={() => nav('/movies')} className="inline-flex items-center gap-1 text-sm text-gold-300 hover:underline">
          ดูทั้งหมด <ArrowRight size={14} />
        </button>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {movies.slice(0, 4).map((m) => (
          <MovieCard key={m.id} movie={m} onClick={() => nav('/studio')} />
        ))}
      </div>
    </>
  )
}
