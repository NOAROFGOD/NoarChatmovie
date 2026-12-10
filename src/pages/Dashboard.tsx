import { useNavigate } from 'react-router-dom'
import { Clapperboard, Film, Plus, Settings } from 'lucide-react'
import { SavedProjects } from '../components/ProjectTools'

export default function Dashboard() {
  const nav = useNavigate()
  const links = [
    { to: '/movies', label: 'หนังของฉัน', icon: Film },
    { to: '/render', label: 'งานเรนเดอร์', icon: Clapperboard },
    { to: '/settings', label: 'ตั้งค่า', icon: Settings },
  ]
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-ink-100 p-6 text-ink-800">
        <div className="absolute -right-10 top-0 h-full w-24 rotate-12 bg-gold-400" />
        <h1 className="relative font-display text-4xl font-extrabold leading-tight">สร้างหนัง<br />เรื่องใหม่</h1>
        <button onClick={() => nav('/create')} className="relative mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-ink-800 px-5 font-medium text-white">
          <Plus size={18} /> เริ่มเลย
        </button>
      </section>
      <div className="grid grid-cols-3 gap-3">
        {links.map(({ to, label, icon: Icon }) => (
          <button key={to} onClick={() => nav(to)} className="rounded-2xl border border-ink-700 bg-ink-800 p-4 text-sm text-ink-100">
            <Icon className="mx-auto mb-2 text-gold-400" />{label}
          </button>
        ))}
      </div>
      <SavedProjects />
    </div>
  )
}
