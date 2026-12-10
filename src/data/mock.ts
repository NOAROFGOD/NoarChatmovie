import type { Character, Draft, Genre, Movie, RenderJob, Scene } from '../types'

export const genres: { id: Genre; name: string; desc: string; emoji: string; from: string; to: string }[] = [
  { id: 'history', name: 'ประวัติศาสตร์', desc: 'เล่าเหตุการณ์และผู้คนในอดีตเป็นลำดับ', emoji: '🏛️', from: '#c68a22', to: '#5a3a14' },
  { id: 'whatif', name: 'What-if', desc: 'ถ้าเกิดเรื่องสมมติ โลกจะเปลี่ยนอย่างไร', emoji: '🌙', from: '#6153d6', to: '#1b1740' },
  { id: 'experiment', name: 'การทดลอง', desc: 'ทดลองง่ายๆ แล้วดูผลทีละขั้น', emoji: '🧪', from: '#1f9d8a', to: '#0c3b44' },
  { id: 'legend', name: 'ตำนาน/ความเชื่อ', desc: 'เรื่องเล่าพื้นบ้าน วัด และความเชื่อ', emoji: '🐉', from: '#b5483a', to: '#3a1410' },
  { id: 'other', name: 'เรื่องเล่าอื่นๆ', desc: 'โครงอิสระ จัดช็อตเองได้ทั้งหมด', emoji: '✨', from: '#5b5b75', to: '#1d1d2a' },
]

export const characters: Character[] = [
  { id: 'monk', name: 'พระภิกษุ', category: 'คน', emoji: '🧘', note: 'สำรวม ใช้เฉพาะท่าสุภาพ' },
  { id: 'monk_elder', name: 'หลวงตา', category: 'คน', emoji: '👴', note: 'สำรวม ใช้เฉพาะท่าสุภาพ' },
  { id: 'man', name: 'ชายชาวบ้าน', category: 'คน', emoji: '👨' },
  { id: 'woman', name: 'หญิงชาวบ้าน', category: 'คน', emoji: '👩' },
  { id: 'farmer', name: 'ชาวนา ใส่งอบ', category: 'คน', emoji: '👨‍🌾' },
  { id: 'fisher', name: 'ชาวประมง', category: 'คน', emoji: '🎣' },
  { id: 'grandpa', name: 'ตา', category: 'คน', emoji: '🧓' },
  { id: 'boy', name: 'เด็กชาย ผมจุก', category: 'คน', emoji: '👦' },
  { id: 'girl', name: 'เด็กหญิง', category: 'คน', emoji: '👧' },
  { id: 'merchant', name: 'พ่อค้า', category: 'คน', emoji: '🧑‍💼' },
  { id: 'soldier', name: 'ทหารโบราณ', category: 'คน', emoji: '💂' },
  { id: 'teacher', name: 'ครู/นักปราชญ์', category: 'คน', emoji: '🧑‍🏫' },
  { id: 'modern_man', name: 'ผู้ชายยุคปัจจุบัน', category: 'คน', emoji: '🧔' },
  { id: 'student', name: 'นักเรียนชาย', category: 'คน', emoji: '🎒' },
  { id: 'deva', name: 'เทวดา', category: 'ตำนาน', emoji: '😇' },
  { id: 'ghost', name: 'วิญญาณ', category: 'ตำนาน', emoji: '👻' },
  { id: 'yaksha', name: 'ยักษ์ ถือกระบอง', category: 'ตำนาน', emoji: '👹' },
  { id: 'naga', name: 'พญานาค', category: 'ตำนาน', emoji: '🐍' },
  { id: 'naga_gold', name: 'พญานาคทอง', category: 'ตำนาน', emoji: '🐲' },
  { id: 'orb', name: 'ลูกแก้วเรืองแสง', category: 'ตำนาน', emoji: '🔮' },
  { id: 'moon', name: 'ดวงจันทร์', category: 'วิทยาศาสตร์', emoji: '🌕' },
  { id: 'earth', name: 'โลก', category: 'วิทยาศาสตร์', emoji: '🌍' },
  { id: 'rocket', name: 'จรวด', category: 'วิทยาศาสตร์', emoji: '🚀' },
  { id: 'flask', name: 'ขวดทดลอง', category: 'วิทยาศาสตร์', emoji: '⚗️' },
  { id: 'pyramid', name: 'พีระมิด', category: 'สถานที่', emoji: '🔺' },
  { id: 'chedi', name: 'เจดีย์', category: 'สถานที่', emoji: '🛕' },
  { id: 'boat', name: 'เรือ', category: 'ของ', emoji: '⛵' },
  { id: 'lantern', name: 'โคมไฟ', category: 'ของ', emoji: '🏮' },
]

export const characterCategories = ['ทั้งหมด', 'คน', 'ตำนาน', 'วิทยาศาสตร์', 'สถานที่', 'ของ']
export const emotions = ['ปกติ', 'ยิ้ม', 'ตกใจ', 'สงสัย', 'เศร้า', 'โกรธ', 'ทึ่ง', 'serene']
export const poses = ['ยืน', 'ชี้', 'ไหว้', 'วิ่ง', 'นั่ง', 'ยกมือ']

export const scenes: Scene[] = [
  { id: 'field_dawn', name: 'ทุ่งโล่ง', category: 'ธรรมชาติ', time: 'dawn', from: '#f6c177', to: '#5b4b8a' },
  { id: 'field_day', name: 'ทุ่งโล่ง', category: 'ธรรมชาติ', time: 'day', from: '#8fd3f4', to: '#84fab0' },
  { id: 'village_evening', name: 'หมู่บ้านโบราณ', category: 'ธรรมชาติ', time: 'evening', from: '#ff9966', to: '#7b3f61' },
  { id: 'village_night', name: 'หมู่บ้านโบราณ', category: 'ธรรมชาติ', time: 'night', from: '#243b6b', to: '#0b1024' },
  { id: 'river_dawn', name: 'ริมแม่น้ำ', category: 'ธรรมชาติ', time: 'dawn', from: '#ffd1a1', to: '#4a6fa5' },
  { id: 'river_night', name: 'ริมแม่น้ำ', category: 'ธรรมชาติ', time: 'night', from: '#1c2e55', to: '#070b18' },
  { id: 'forest_day', name: 'ป่าลึก', category: 'ธรรมชาติ', time: 'day', from: '#4fa36b', to: '#17402c' },
  { id: 'forest_night', name: 'ป่าลึก', category: 'ธรรมชาติ', time: 'night', from: '#16352b', to: '#050f0b' },
  { id: 'temple_yard_day', name: 'ลานวัด', category: 'วัด', time: 'day', from: '#ffd66b', to: '#c8793a' },
  { id: 'temple_yard_evening', name: 'ลานวัด', category: 'วัด', time: 'evening', from: '#f58b54', to: '#6a2c5a' },
  { id: 'space_dark', name: 'อวกาศ', category: 'วิทยาศาสตร์', time: 'night', from: '#1a1446', to: '#03030a' },
  { id: 'lab_day', name: 'ห้องทดลอง', category: 'วิทยาศาสตร์', time: 'day', from: '#a8e6e0', to: '#3b7f8c' },
]

export const sceneTimes: { id: string; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'dawn', label: 'เช้าตรู่' },
  { id: 'day', label: 'กลางวัน' },
  { id: 'evening', label: 'เย็น' },
  { id: 'night', label: 'กลางคืน' },
]

export const movies: Movie[] = [
  { id: 'm1', title: 'ถ้าดวงจันทร์หายไป', genre: 'whatif', status: 'done', duration: 45, shots: 14, updated: '2 ชม. ที่แล้ว', from: '#6153d6', to: '#0b0b24', emoji: '🌙' },
  { id: 'm2', title: 'ตำนานท้าวเวสสุวรรณ', genre: 'legend', status: 'done', duration: 60, shots: 18, updated: 'เมื่อวาน', from: '#b5483a', to: '#2a0f0c', emoji: '👹' },
  { id: 'm3', title: 'ทดลองปล่อยของจากที่สูง บนดวงจันทร์', genre: 'experiment', status: 'rendering', duration: 40, shots: 12, updated: '10 นาทีที่แล้ว', from: '#1f9d8a', to: '#082a30', emoji: '🪶' },
  { id: 'm4', title: 'ใครสร้างพีระมิด?', genre: 'history', status: 'draft', duration: 60, shots: 16, updated: '3 วันที่แล้ว', from: '#c68a22', to: '#3b2509', emoji: '🔺' },
  { id: 'm5', title: 'ถ้าโลกหยุดหมุน 1 วินาที', genre: 'whatif', status: 'draft', duration: 45, shots: 9, updated: '4 วันที่แล้ว', from: '#3a6fd6', to: '#0a1330', emoji: '🌍' },
  { id: 'm6', title: 'ทำไมพญานาคถึงขึ้นฝั่ง', genre: 'legend', status: 'failed', duration: 50, shots: 15, updated: '1 สัปดาห์ที่แล้ว', from: '#2f9e6b', to: '#0a2a1c', emoji: '🐍' },
  { id: 'm7', title: 'วันที่กรุงเก่าเปลี่ยนไป', genre: 'history', status: 'done', duration: 75, shots: 22, updated: '2 สัปดาห์ที่แล้ว', from: '#d28a3a', to: '#35200a', emoji: '🏛️' },
  { id: 'm8', title: 'น้ำมันกับน้ำ ทำไมไม่รวมกัน', genre: 'experiment', status: 'done', duration: 30, shots: 8, updated: '3 สัปดาห์ที่แล้ว', from: '#e0b341', to: '#2a2008', emoji: '🧪' },
]

export const renderJobs: RenderJob[] = [
  { id: 'r1', title: 'ทดลองปล่อยของจากที่สูง บนดวงจันทร์', quality: '1080p', progress: 62, status: 'rendering', stage: 'วาดช็อต 8 / 12', eta: 'เหลือ ~4 นาที' },
  { id: 'r2', title: 'ใครสร้างพีระมิด?', quality: '1080p', progress: 0, status: 'queued', stage: 'รอคิว', eta: 'รอ ~9 นาที' },
  { id: 'r3', title: 'ถ้าดวงจันทร์หายไป', quality: '1080p', progress: 100, status: 'done', stage: 'เสร็จแล้ว', eta: '3 นาที 12 วินาที' },
  { id: 'r4', title: 'ทำไมพญานาคถึงขึ้นฝั่ง', quality: '720p', progress: 41, status: 'failed', stage: 'ไฟล์เสียงขาดช่วง ช็อต 7', eta: '—' },
]

export const weeklyClips = [
  { d: 'จ.', v: 2 },
  { d: 'อ.', v: 4 },
  { d: 'พ.', v: 3 },
  { d: 'พฤ.', v: 6 },
  { d: 'ศ.', v: 5 },
  { d: 'ส.', v: 8 },
  { d: 'อา.', v: 4 },
]

export const initialDraft: Draft = {
  title: 'ถ้าดวงจันทร์หายไป',
  genre: 'whatif',
  topic: 'ถ้าคืนหนึ่งดวงจันทร์หายไปจากท้องฟ้า โลกจะเปลี่ยนอย่างไร',
  hook: 'ถ้าคืนนี้ ดวงจันทร์หายไป',
  tone: 'ตื่นเต้น ชวนสงสัย',
  duration: 45,
  voice: 'male',
  music: 'wonder',
  brand: '@ชื่อช่องของคุณ',
  caption: 'ถ้าคืนนี้ดวงจันทร์หายไป โลกเราจะเปลี่ยนไปแค่ไหน? (สถานการณ์สมมติ เสียงพากย์สร้างด้วย AI)',
  hashtags: ['#ถ้าหากว่า', '#ดวงจันทร์', '#อวกาศ', '#วิทยาศาสตร์'],
  shots: [
    { id: 's1', say: 'ถ้าคืนนี้ | ดวงจันทร์หายไป', bg: 'village_night', items: ['man', 'moon'], view: 'wide', cam: 'push' },
    { id: 's2', say: 'จะเกิดอะไรขึ้น | กับโลกของเรา', bg: 'village_night', items: ['man'], view: 'mid', cam: 'static' },
    { id: 's3', say: 'อย่างแรก | คืนจะมืดสนิท', bg: 'forest_night', items: ['ghost'], view: 'wide', cam: 'pan' },
    { id: 's4', say: 'น้ำขึ้นน้ำลง | จะอ่อนกำลังลง', bg: 'river_night', items: ['fisher', 'boat'], view: 'mid', cam: 'pull' },
    { id: 's5', say: 'โลกจะหมุน | เร็วขึ้นเล็กน้อย', bg: 'space_dark', items: ['earth'], view: 'close', cam: 'push' },
    { id: 's6', say: 'แล้วคุณล่ะ | จะคิดถึงมันไหม', bg: 'field_dawn', items: ['girl', 'lantern'], view: 'mid', cam: 'static' },
  ],
}

export const sceneName = (id: string) => scenes.find((s) => s.id === id)
export const characterById = (id: string) => characters.find((c) => c.id === id)

export const statusLabel: Record<string, string> = {
  draft: 'ร่าง',
  rendering: 'กำลังเรนเดอร์',
  done: 'เสร็จแล้ว',
  failed: 'ล้มเหลว',
  queued: 'รอคิว',
}
