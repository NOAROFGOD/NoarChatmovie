import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Draft, Shot } from './types'
import { initialDraft } from './data/mock'

interface DraftCtx {
  draft: Draft
  setDraft: (d: Draft) => void
  patch: (p: Partial<Draft>) => void
  updateShot: (id: string, p: Partial<Shot>) => void
  addShot: () => void
  removeShot: (id: string) => void
}

const Ctx = createContext<DraftCtx | null>(null)

export function DraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>(initialDraft)

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }))
  const updateShot = (id: string, p: Partial<Shot>) =>
    setDraft((d) => ({ ...d, shots: d.shots.map((s) => (s.id === id ? { ...s, ...p } : s)) }))
  const addShot = () =>
    setDraft((d) => {
      const last = d.shots[d.shots.length - 1]
      const next: Shot = {
        id: 's' + Date.now(),
        say: 'ข้อความใหม่ | แก้ไขได้ที่นี่',
        bg: last ? last.bg : 'field_day',
        items: [],
        view: 'mid',
        cam: 'static',
      }
      return { ...d, shots: [...d.shots, next] }
    })
  const removeShot = (id: string) =>
    setDraft((d) => ({ ...d, shots: d.shots.filter((s) => s.id !== id) }))

  return (
    <Ctx.Provider value={{ draft, setDraft, patch, updateShot, addShot, removeShot }}>
      {children}
    </Ctx.Provider>
  )
}

export function useDraft() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useDraft must be used inside DraftProvider')
  return v
}
