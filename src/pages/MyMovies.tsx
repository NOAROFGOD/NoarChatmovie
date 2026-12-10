import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { Button, Chip, PageHeader } from '../components/ui'
import { MovieCard } from '../components/Shared'
import { SavedProjects } from '../components/ProjectTools'
import { genres, movies } from '../data/mock'

const filters = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'done', label: 'เสร็จแล้ว' },
  { id: 'rendering', label: 'กำลังเรนเดอร์' },
  { id: 'draft', label: 'ร่าง' },
  { id: 'failed', label: 'ล้มเหลว' },
]

export default function MyMovies() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [genre, setGenre] = useState('all')

  const list = useMemo(
    () =>
      movies.filter(
        (m) =>
          (status === 'all' || m.status === status) &&
          (genre === 'all' || m.genre === genre) &&
          m.title.toLowerCase().includes(q.toLowerCase()),
      ),
    [q, status, genre],
  )

  return (
    <>
      <PageHeader
        title="My Movies"
        subtitle={`หนังทั้งหมด ${movies.length} เรื่อง`}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => nav('/create')}>
            สร้างหนังใหม่
          </Button>
        }
      />

      <SavedProjects />
      <h3 className="mb-3 text-sm text-ink-400">ตัวอย่าง (ข้อมูลจำลอง)</h3>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input className="field pl-10" placeholder="ค้นหาชื่อเรื่อง" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <Chip key={f.id} active={status === f.id} onClick={() => setStatus(f.id)}>
              {f.label}
            </Chip>
          ))}
        </div>
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Chip active={genre === 'all'} onClick={() => setGenre('all')}>
          ทุกแนว
        </Chip>
        {genres.map((g) => (
          <Chip key={g.id} active={genre === g.id} onClick={() => setGenre(g.id)}>
            {g.emoji} {g.name}
          </Chip>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((m) => (
          <MovieCard key={m.id} movie={m} onClick={() => nav(m.status === 'rendering' ? '/render' : '/studio')} />
        ))}
      </div>
      {list.length === 0 && <div className="py-20 text-center text-sm text-ink-400">ไม่พบหนังที่ตรงกับตัวกรอง</div>}
    </>
  )
}
