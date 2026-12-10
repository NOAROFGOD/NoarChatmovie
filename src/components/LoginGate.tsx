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
      <main className="flex min-h-screen flex-col bg-ink-800">
        <div className="relative flex flex-1 flex-col justify-end overflow-hidden p-7">
          <div aria-hidden className="absolute inset-0 opacity-20" style={{ background: 'repeating-linear-gradient(135deg,#d9dce1 0 6px,transparent 6px 22px)' }} />
          <div className="relative mb-4 grid h-16 w-16 place-items-center rounded-2xl border-4 border-ink-100 font-display text-3xl font-extrabold text-white">N</div>
          <h1 className="relative font-display text-6xl font-extrabold leading-none text-ink-100">NOAR<br />STUDIO<span className="text-gold-400">.</span></h1>
        </div>
        <form className="space-y-4 rounded-t-[2rem] bg-ink-100 p-7 pb-10 text-ink-800" onSubmit={(e) => { e.preventDefault(); login() }}>
          <label className="block text-sm font-medium" htmlFor="key">Access Key</label>
          <input id="key" className="min-h-[52px] w-full rounded-xl border-2 border-ink-800/15 bg-white px-4 text-base outline-none focus:border-gold-400" type="password" autoComplete="current-password" value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="min-h-[52px] w-full rounded-xl bg-gold-400 text-lg font-semibold text-white active:bg-gold-600">เข้าสู่ระบบ</button>
          <p role="alert" className="min-h-[20px] text-sm text-red-700">{msg}</p>
        </form>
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
  const card = 'space-y-3 rounded-2xl border border-ink-700 bg-ink-800 p-4'
  const btn = 'min-h-[48px] w-full rounded-xl bg-gold-400 font-semibold text-white'
  const stats = [['ผู้ใช้', rows.length], ['Plus+', rows.filter((r) => r.plan === 'plus').length], ['ถูกแบน', rows.filter((r) => r.banned).length]] as const
  return (
    <section className="mx-auto max-w-3xl space-y-4 p-4 text-sm text-ink-100">
      <h1 className="font-display text-3xl font-extrabold text-white">ผู้ดูแล<span className="text-gold-400">.</span></h1>
      <div className="grid grid-cols-3 gap-3">
        {stats.map(([k, v]) => <div key={k} className="rounded-2xl bg-ink-100 p-3 text-ink-800"><div className="font-display text-3xl font-extrabold">{v}</div>{k}</div>)}
      </div>
      {out && <p role="status" className="select-all break-all rounded-xl border border-gold-400 p-3 text-gold-300">{out}</p>}
      <div className={card}>
        <h2 className="font-semibold text-white">สร้าง Key ใหม่</h2>
        <input className="field" placeholder="ชื่อผู้ใช้" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select className="field" aria-label="แพ็กเกจ" value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}>{plans}</select>
        {f.plan === 'plus' && <label className="block">โควตาต่อวัน<input className="field" type="number" value={f.quota} onChange={(e) => setF({ ...f, quota: +e.target.value })} /></label>}
        <label className="block">วันหมดอายุ<input className="field" type="date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} /></label>
        <button className={btn} onClick={() => send({ action: 'create', ...f })}>สร้าง Key</button>
      </div>
      {rows.map((r) => (
        <details key={r.id} className={card}>
          <summary className="cursor-pointer text-white">{r.name} · {r.plan}{r.banned ? ' · ถูกแบน' : ''}</summary>
          <input className="field" aria-label="ชื่อ" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} />
          <select className="field" aria-label="แพ็กเกจ" value={r.plan} onChange={(e) => edit(r.id, { plan: e.target.value })}>{plans}</select>
          <input className="field" type="number" aria-label="โควตา" value={r.quota} onChange={(e) => edit(r.id, { quota: +e.target.value })} />
          <input className="field" type="date" aria-label="วันหมดอายุ" value={r.expires ?? ''} onChange={(e) => edit(r.id, { expires: e.target.value })} />
          <label className="flex items-center gap-2"><input type="checkbox" checked={!!r.banned} onChange={(e) => edit(r.id, { banned: +e.target.checked })} /> แบน</label>
          <button className={btn} onClick={() => send({ action: 'update', ...r })}>บันทึก</button>
        </details>
      ))}
      <div className={card}>
        <h2 className="font-semibold text-white">ประกาศถึงผู้ใช้</h2>
        <textarea className="field" placeholder="เว้นว่างเพื่อลบประกาศ" value={news} onChange={(e) => setNews(e.target.value)} />
        <button className={btn} onClick={() => send({ action: 'announce', text: news })}>ส่งประกาศ</button>
      </div>
    </section>
  )
}
