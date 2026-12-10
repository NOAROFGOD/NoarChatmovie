import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cpu } from 'lucide-react'
import { Button, Card, Field, PageHeader, cn } from '../components/ui'
import MoviePreview from '../components/MoviePreview'
import { previewProduction } from '../api'
import { characters, scenes } from '../data/mock'
import { SaveBar } from '../components/ProjectTools'
import AudioPanel, { AudioBoundary } from '../components/AudioPanel'
import ExportPanel from '../components/ExportPanel'
import { useAudio } from '../audio/useAudio'
import { useDraft } from '../store'
import type { Shot } from '../types'

const views: Shot['view'][] = ['wide', 'mid', 'close', 'face']
const cams: Shot['cam'][] = ['still', 'push', 'pull', 'left', 'right', 'drift']
const camLabel: Record<Shot['cam'], string> = { still: 'นิ่ง', push: 'ซูมเข้า', pull: 'ซูมออก', left: 'แพนซ้าย', right: 'แพนขวา', drift: 'ลอยช้าๆ' }
const viewLabel: Record<Shot['view'], string> = { wide: 'กว้าง', mid: 'กลาง', close: 'ใกล้', face: 'ใบหน้า' }

export default function MovieStudio() {
  const nav = useNavigate()
  const { draft, updateShot } = useDraft()
  const [idx, setIdx] = useState(0)
  const total = draft.shots.length
  const cur = Math.min(idx, Math.max(total - 1, 0))
  const shot = draft.shots[cur]

  const base = useMemo(() => (draft.shots.length ? previewProduction(draft) : null), [draft])
  // เสียงแยกจากภาพ: ถ้าบริการเสียงล้ม audio.production จะเท่ากับ base และตัวเล่นภาพไม่รู้เรื่องเลย
  const audio = useAudio(base, draft.projectId)
  const production = audio.production ?? base

  if (!shot) {
    return (
      <>
        <PageHeader title="Movie Studio" />
        <Card className="p-10 text-center text-sm text-ink-300">
          ยังไม่มีช็อต —{' '}
          <button className="text-gold-300 underline" onClick={() => nav('/story')}>
            ไปเพิ่มที่ Story Setup
          </button>
        </Card>
      </>
    )
  }

  const toggleItem = (id: string) => {
    const has = shot.items.includes(id)
    updateShot(shot.id, { items: has ? shot.items.filter((x) => x !== id) : [...shot.items, id] })
  }

  const secPerShot = shot.sec ?? (total ? draft.duration / total : 0)

  return (
    <>
      <PageHeader
        title="Movie Studio"
        subtitle={`${draft.title} · ${total} ช็อต · ประมาณ ${draft.duration} วินาที`}
        actions={
          <Button variant="primary" icon={Cpu} onClick={() => nav('/render')}>
            ส่งเข้าคิวเรนเดอร์
          </Button>
        }
      />

      <SaveBar />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr_340px]">
        {/* Preview */}
        <div className="min-w-0">
          <MoviePreview key={draft.projectId ?? 'draft'} id={draft.projectId ?? 'draft'} production={production!} index={cur} onIndex={setIdx} audio={audio.transport} />
          <div className="mt-2 text-center text-xs text-ink-400">
            ช็อต {cur + 1} / {total} · ~{secPerShot.toFixed(1)} วินาที
          </div>
        </div>

        {/* Timeline + items */}
        <div className="min-w-0 space-y-6 lg:col-start-2 xl:col-start-auto">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-medium text-white">ไทม์ไลน์</h3>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {draft.shots.map((s, i) => {
                const sc = scenes.find((x) => x.id === s.bg)
                return (
                  <button
                    key={s.id}
                    onClick={() => setIdx(i)}
                    className={cn(
                      'w-28 shrink-0 overflow-hidden rounded-xl border text-left transition',
                      i === cur ? 'border-gold-400/70 shadow-glow' : 'border-ink-600 hover:border-ink-500',
                    )}
                  >
                    <div
                      className="flex h-14 items-center justify-center gap-0.5 text-xl"
                      style={{ background: `linear-gradient(180deg, ${sc?.from ?? '#333'}, ${sc?.to ?? '#111'})` }}
                    >
                      {s.items.slice(0, 3).map((id) => (
                        <span key={id}>{characters.find((c) => c.id === id)?.emoji}</span>
                      ))}
                    </div>
                    <div className="bg-ink-850 px-2 py-1.5">
                      <div className="text-[10px] text-ink-400">#{i + 1}</div>
                      <div className="line-clamp-1 text-[11px] text-ink-100">{s.say.replace('|', ' ')}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          </Card>

          <AudioBoundary>
            <AudioPanel a={audio} base={base!} />
          </AudioBoundary>

          <AudioBoundary>
            <ExportPanel audio={audio} title={draft.title} projectId={draft.projectId ?? 'draft'} base={base} />
          </AudioBoundary>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-medium text-white">ของในฉาก (แตะเพื่อเพิ่ม/เอาออก)</h3>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
              {characters.map((c) => {
                const on = shot.items.includes(c.id)
                return (
                  <button
                    key={c.id}
                    onClick={() => toggleItem(c.id)}
                    title={c.name}
                    className={cn(
                      'grid aspect-square place-items-center rounded-xl border text-2xl transition',
                      on ? 'border-gold-400/70 bg-gold-400/10' : 'border-ink-700 bg-ink-850 hover:border-ink-500',
                    )}
                  >
                    {c.emoji}
                  </button>
                )
              })}
            </div>
          </Card>
        </div>

        {/* Inspector */}
        <Card className="h-fit space-y-4 p-5 lg:col-span-2 xl:col-span-1">
          <h3 className="text-sm font-medium text-white">ตั้งค่าช็อต #{cur + 1}</h3>
          <Field label="คำบรรยาย (ใช้ | แบ่งท่อน)">
            <textarea
              className="field min-h-[72px] resize-y"
              value={shot.say}
              onChange={(e) => updateShot(shot.id, { say: e.target.value })}
            />
          </Field>
          <Field label="ฉาก">
            <select className="field" value={shot.bg} onChange={(e) => updateShot(shot.id, { bg: e.target.value })}>
              {scenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.id}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="มุมภาพ">
              <select
                className="field"
                value={shot.view}
                onChange={(e) => updateShot(shot.id, { view: e.target.value as Shot['view'] })}
              >
                {views.map((v) => (
                  <option key={v} value={v}>
                    {viewLabel[v]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="กล้อง">
              <select
                className="field"
                value={shot.cam}
                onChange={(e) => updateShot(shot.id, { cam: e.target.value as Shot['cam'] })}
              >
                {cams.map((c) => (
                  <option key={c} value={c}>
                    {camLabel[c]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>
      </div>
    </>
  )
}
