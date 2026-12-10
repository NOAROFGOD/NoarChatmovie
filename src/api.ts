import { buildProduction, type DirectorRequest, type Plan, type Production } from '../shared/director'
import type { Draft } from './types'

const KEY = 'noar-key'
export const getCode = () => {
  try { return localStorage.getItem(KEY) ?? '' } catch { return '' }
}
export const setCode = (v: string) => {
  try { localStorage.setItem(KEY, v) } catch { /* ใช้ต่อได้โดยไม่จำ Key */ }
}
let device = ''
const deviceId = () => {
  try { device ||= localStorage.getItem('noar-device') ?? '' } catch { /* ไม่มีที่เก็บ */ }
  if (!device) {
    device = crypto.randomUUID()
    try { localStorage.setItem('noar-device', device) } catch { /* ใช้เฉพาะรอบนี้ */ }
  }
  return device
}

export class ApiError extends Error {
  code: string
  constructor(message: string, code = 'error') {
    super(message)
    this.code = code
  }
}

export const authHeaders = () => ({ 'x-access-key': encodeURIComponent(getCode()), 'x-device-id': deviceId() })

export async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(150_000),
    })
  } catch {
    throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้หรือหมดเวลา ตรวจ My Movies ก่อนกดสร้างซ้ำ')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new ApiError(data?.error?.message ?? `เซิร์ฟเวอร์ตอบผิดพลาด (${res.status})`, data?.error?.code)
  return data as T
}

export interface ProjectRow { id: string; title: string; genre: string; shots: number; updated: string }
export const generate = (r: DirectorRequest) =>
  call<{ id: string; saved: boolean; production: Production; warnings: string[] }>('/api/generate', 'POST', r)
export const listProjects = () => call<{ projects: ProjectRow[] }>('/api/projects')
export const loadProject = (id: string) => call<{ id: string; production: Production }>(`/api/projects/${id}`)
export const deleteProject = (id: string) => call(`/api/projects/${id}`, 'DELETE')

export function toDraft(id: string, p: Production): Draft {
  const { plan, meta } = p
  return {
    projectId: id,
    production: p,
    title: plan.title,
    genre: meta.genre,
    topic: meta.topic,
    hook: plan.hook,
    tone: plan.tone,
    duration: meta.duration,
    voice: meta.voice,
    music: meta.music,
    brand: meta.brand,
    caption: plan.caption,
    hashtags: plan.hashtags,
    shots: p.timeline.map(({ start, end, ...s }) => ({ ...s })),
  }
}

export function draftToPlan(d: Draft): Plan {
  return {
    title: d.title || 'ยังไม่มีชื่อ',
    hook: d.hook,
    tone: d.tone,
    caption: d.caption,
    hashtags: d.hashtags,
    characters: d.production?.characters ?? [],
    shots: d.shots.map((s) => ({
      sec: s.sec ?? 4,
      scene: s.scene ?? '',
      bg: s.bg,
      items: s.items,
      view: s.view,
      cam: s.cam,
      mood: s.mood ?? 'calm',
      speaker: s.speaker ?? 'narrator',
      say: s.say.trim() || '…',
    })),
  }
}

/** Production ของสิ่งที่กำลังแก้อยู่ ใช้เล่นพรีวิว (คำนวณในเครื่อง ไม่เรียก AI) */
export function previewProduction(d: Draft) {
  const meta = { topic: d.topic, genre: d.genre, voice: d.voice, music: d.music, brand: d.brand }
  return buildProduction(draftToPlan(d), d.production?.meta ?? meta, 1).production
}

export function saveDraft(d: Draft) {
  const meta = { ...d.production!.meta, genre: d.genre }
  return call<{ id: string; production: Production; warnings: string[] }>(`/api/projects/${d.projectId}`, 'PUT', { meta, plan: draftToPlan(d) })
}
