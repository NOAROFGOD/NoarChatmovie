import { useEffect, useState } from 'react'
import { Download, RotateCcw, X } from 'lucide-react'
import { Badge, Button, Card, MockNote, PageHeader, Progress, statusTone } from '../components/ui'
import { renderJobs, statusLabel } from '../data/mock'
import type { RenderJob } from '../types'

export default function RenderCenter() {
  const [jobs, setJobs] = useState<RenderJob[]>(renderJobs)

  // จำลองความคืบหน้าเรนเดอร์ (ไม่ใช่การเรนเดอร์จริง)
  useEffect(() => {
    const t = setInterval(() => {
      setJobs((js) => {
        const hasRunning = js.some((j) => j.status === 'rendering')
        return js.map((j): RenderJob => {
          if (j.status === 'rendering') {
            const p = Math.min(100, j.progress + 3)
            return p >= 100
              ? { ...j, progress: 100, status: 'done', stage: 'เสร็จแล้ว', eta: 'เสร็จสิ้น' }
              : { ...j, progress: p, stage: `วาดช็อต ${Math.max(1, Math.round((p / 100) * 12))} / 12` }
          }
          if (j.status === 'queued' && !hasRunning) {
            return { ...j, status: 'rendering', progress: 1, stage: 'เริ่มเรนเดอร์', eta: 'เหลือ ~9 นาที' }
          }
          return j
        })
      })
    }, 1500)
    return () => clearInterval(t)
  }, [])

  const cancel = (id: string) => setJobs((js) => js.filter((j) => j.id !== id))
  const retry = (id: string) =>
    setJobs((js) =>
      js.map((j): RenderJob =>
        j.id === id ? { ...j, status: 'queued', progress: 0, stage: 'รอคิว', eta: 'รอ ~5 นาที' } : j,
      ),
    )

  const count = (s: RenderJob['status']) => jobs.filter((j) => j.status === s).length

  return (
    <>
      <PageHeader title="Render Center" subtitle="ติดตามงานเรนเดอร์ทั้งหมด (ตัวเลขความคืบหน้าเป็นการจำลอง)" />

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        {(['rendering', 'queued', 'done', 'failed'] as const).map((s) => (
          <Card key={s} className="p-5">
            <div className="text-xs text-ink-300">{statusLabel[s]}</div>
            <div className="mt-2 font-display text-3xl font-semibold text-white">{count(s)}</div>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        {jobs.map((j) => (
          <Card key={j.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium text-white">{j.title}</span>
                  <Badge tone={statusTone(j.status)}>{statusLabel[j.status]}</Badge>
                  <Badge>{j.quality}</Badge>
                </div>
                <div className="mt-1 text-xs text-ink-400">
                  {j.stage} · {j.eta}
                </div>
              </div>
              <div className="flex gap-2">
                {j.status === 'done' && (
                  <Button size="sm" variant="primary" icon={Download}>
                    ดาวน์โหลด
                  </Button>
                )}
                {j.status === 'failed' && (
                  <Button size="sm" icon={RotateCcw} onClick={() => retry(j.id)}>
                    ลองใหม่
                  </Button>
                )}
                {(j.status === 'rendering' || j.status === 'queued') && (
                  <Button size="sm" variant="danger" icon={X} onClick={() => cancel(j.id)}>
                    ยกเลิก
                  </Button>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex-1">
                <Progress value={j.progress} tone={j.status === 'done' ? 'green' : j.status === 'failed' ? 'red' : 'gold'} />
              </div>
              <span className="w-10 text-right text-xs tabular-nums text-ink-300">{j.progress}%</span>
            </div>
          </Card>
        ))}
        {jobs.length === 0 && <Card className="p-10 text-center text-sm text-ink-400">ไม่มีงานในคิว</Card>}
      </div>

      <div className="mt-6">
        <MockNote />
      </div>
    </>
  )
}
