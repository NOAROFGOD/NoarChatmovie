import { useEffect, useState, type ReactNode } from 'react'
import { authHeaders, call, getCode, setCode } from '../api'

type Me = { name: string; plan: string; limit: number; used: number; announce: string }
type Row = { id: string; name: string; plan: string; quota: number; expires: string | null; banned: number }

export default function LoginGate({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null)
  const [key, setKey] = useState(getCode())
  const [msg, setMsg] = useState('')
  const [admin, setAdmin] = useState(false)
  const [movies, setMovies] = useState<{ id: string; size: number }[] | null>(null)
  const showMovies = () => call<{ movies: { id: string; size: number }[] }>('/api/movies').then((r) => setMovies(r.movies)).catch((e) => setMsg(e.message))
  const download = async (id: string) => {
    const r = await fetch(`/api/movies/${id}`, { headers: authHeaders() }).catch(() => null)
    if (!r?.ok) return setMsg('ดาวน์โหลดไม่สำเร็จ')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await r.blob())
    a.download = `${id}.mp4`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  }
  const login = async () => {
    setCode(key.trim())
    try { setMe(await call<Me>('/api/me')); setMsg('') } catch (e) { setMsg((e as Error).message) }
  }
  useEffect(() => { if (getCode()) login() }, [])
  if (!me)
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-3 p-6">
        <h1 className="text-2xl font-semibold text-white">เข้าสู่ Noar</h1>
        <input className="field" type="password" aria-label="Access Key" placeholder="Access Key" value={key} onChange={(e) => setKey(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && login()} />
        <button className="rounded-xl bg-gold-300 p-3 font-medium text-black" onClick={login}>เข้าสู่ระบบ</button>
        <p role="alert" className="text-sm text-red-300">{msg}</p>
      </main>
    )
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-xs text-ink-300">
        <span>{me.name} ({me.plan}){me.plan !== 'admin' && ` เรนเดอร์แล้ว ${me.used}/${me.limit} ตอนเข้าระบบ`}</span>
        {me.plan === 'admin' && <button className="underline" onClick={() => setAdmin(!admin)}>{admin ? 'กลับสตูดิโอ' : 'จัดการผู้ใช้'}</button>}
        <button className="underline" onClick={() => { setCode(''); location.reload() }}>ออกจากระบบ</button>
        <button className="underline" onClick={() => (movies ? setMovies(null) : showMovies())}>คลิปบน R2</button>
        <span role="alert" className="text-red-300">{msg}</span>
        {movies && (movies.length ? movies.map((m) => <button key={m.id} className="w-full text-left underline" onClick={() => download(m.id)}>ดาวน์โหลด {m.id} ({(m.size / 1e6).toFixed(1)} MB)</button>) : <p className="w-full">ยังไม่มีคลิปที่สำรองไว้</p>)}
        {me.announce && <p role="status" className="w-full text-gold-300">{me.announce}</p>}
      </div>
      {admin ? <Admin /> : children}
    </>
  )
}

function Admin() {
  const [rows, setRows] = useState<Row[]>([])
  const [f, setF] = useState({ name: '', plan: 'free', quota: 20, expires: '' })
  const [news, setNews] = useState('')
  const [out, setOut] = useState('')
  const load = () => call<{ users: Row[] }>('/api/admin').then((r) => setRows(r.users)).catch((e) => setOut(e.message))
  const send = async (body: object) => {
    try {
      const r = await call<{ key?: string }>('/api/admin', 'POST', body)
      setOut(r.key ? `Key ใหม่ (คัดลอกตอนนี้ แสดงครั้งเดียว): ${r.key}` : 'บันทึกแล้ว')
      load()
    } catch (e) { setOut((e as Error).message) }
  }
  useEffect(() => { load() }, [])
  const edit = (id: string, p: Partial<Row>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const plans = <><option value="free">Free</option><option value="plus">Plus+</option></>
  return (
    <section className="space-y-3 p-4 text-sm text-white">
      <p role="status" className="break-all text-gold-300">{out}</p>
      <div className="grid gap-2 sm:grid-cols-5">
        <input className="field" placeholder="ชื่อผู้ใช้" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select className="field" value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}>{plans}</select>
        <input className="field" type="number" aria-label="โควตา Plus+ ต่อวัน" value={f.quota} onChange={(e) => setF({ ...f, quota: +e.target.value })} />
        <input className="field" type="date" aria-label="วันหมดอายุ" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} />
        <button className="underline" onClick={() => send({ action: 'create', ...f })}>สร้าง Key</button>
      </div>
      {rows.map((r) => (
        <div key={r.id} className="grid gap-2 border-t border-ink-700 pt-3 sm:grid-cols-6">
          <input className="field" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} />
          <select className="field" value={r.plan} onChange={(e) => edit(r.id, { plan: e.target.value })}>{plans}</select>
          <input className="field" type="number" value={r.quota} onChange={(e) => edit(r.id, { quota: +e.target.value })} />
          <input className="field" type="date" value={r.expires ?? ''} onChange={(e) => edit(r.id, { expires: e.target.value })} />
          <label><input type="checkbox" checked={!!r.banned} onChange={(e) => edit(r.id, { banned: +e.target.checked })} /> แบน</label>
          <button className="underline" onClick={() => send({ action: 'update', ...r })}>บันทึก</button>
        </div>
      ))}
      <textarea className="field" placeholder="ประกาศถึงผู้ใช้ (เว้นว่างเพื่อลบ)" value={news} onChange={(e) => setNews(e.target.value)} />
      <button className="underline" onClick={() => send({ action: 'announce', text: news })}>ส่งประกาศ</button>
    </section>
  )
}
