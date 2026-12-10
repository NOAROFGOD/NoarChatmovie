# Paper Story Studio

หน้า UI (Premium Dark Theme) สำหรับสตูดิโอทำคลิปแนวตั้งสไตล์การ์ตูนกระดาษตัด
สร้างด้วย **React + Vite + TypeScript + Tailwind CSS** — Phase 2: AI Director เชื่อม Workers AI แล้ว ส่วน Animation เสียง และเรนเดอร์ยังเป็นตัวอย่าง

## หน้าทั้งหมด

| เส้นทาง | หน้า |
|---|---|
| `/` | Dashboard |
| `/create` | Create Movie |
| `/story` | Story Setup |
| `/characters` | Character Library |
| `/scenes` | Scene Library |
| `/studio` | Movie Studio |
| `/render` | Render Center |
| `/movies` | My Movies |
| `/settings` | Settings |

## รันบนเครื่อง

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # ตรวจ type + build ไปที่ dist/
npm run preview
```

> หลัง `npm install` ครั้งแรก ให้ commit ไฟล์ `package-lock.json` ด้วย เพื่อให้ Cloudflare ติดตั้งแพ็กเกจเวอร์ชันเดียวกับเครื่องคุณ

## Deploy บน Cloudflare Pages ผ่าน GitHub

1. push โปรเจกต์นี้ขึ้น GitHub repo
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → เลือก repo
3. ตั้งค่า Build:
   - Framework preset: **Vite** (หรือ None)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable (ถ้าต้องการ): `NODE_VERSION` = `20`
4. กด **Save and Deploy** — ทุกครั้งที่ push เข้า branch หลัก Cloudflare จะ build และ deploy ใหม่ให้อัตโนมัติ (branch อื่นได้ Preview URL)

หมายเหตุ:
- เป็น SPA: โปรเจกต์ไม่มีไฟล์ `404.html` Cloudflare Pages จึงส่ง `index.html` ให้ทุกเส้นทางอัตโนมัติ รีเฟรชที่ `/studio` ได้ปกติ
- `wrangler.toml` ใส่ไว้สำหรับ deploy ด้วย CLI: `npx wrangler pages deploy`
- `public/_headers` ตั้ง cache ให้ไฟล์ใน `/assets`

## โครงสร้าง

```
src/
  main.tsx, App.tsx, index.css
  types.ts
  data/mock.ts          ข้อมูลจำลองทั้งหมด (อิงคำศัพท์จาก paper-story-pack)
  store.tsx             state ร่างหนังที่ใช้ร่วมกันระหว่างหน้า (ยังไม่บันทึกถาวร)
  components/           Layout, ui kit
  pages/                9 หน้า
```

## ขั้นต่อไป (เมื่อพร้อมเชื่อมระบบจริง)

- แทน `data/mock.ts` ด้วยการเรียก API
- แทนตัวจำลองความคืบหน้าใน Render Center ด้วย job จริง
- เก็บร่างหนังใน backend/DB แทน state ในหน้าเว็บ

## Phase 2 — AI Director

ตั้งค่าก่อนใช้ (ครั้งเดียว):

1. `npx wrangler d1 create paper-story-studio` แล้วใส่ `database_id` ใน `wrangler.toml` (เอา # ออก)
2. `npx wrangler pages secret put STUDIO_ACCESS_CODE` ใช้รหัสยาวๆ แบบสุ่ม (หรือเพิ่มเป็น Secret ใน Dashboard)
3. commit และ push

ทดสอบบนเครื่อง: สร้าง `.dev.vars` ใส่ `STUDIO_ACCESS_CODE=...` แล้วรัน `npm run build && npx wrangler pages dev`
(Workers AI เรียกของจริงแม้รันบนเครื่อง จึงเสีย Neurons)

ทดสอบตรรกะโดยไม่เสีย Neurons: `npx tsx scripts/test-director.ts`

การประหยัด: เรียก AI 1 ครั้งต่อการกด, ไม่ retry, `max_tokens` 6000, จำกัด `DAILY_LIMIT` ครั้ง/วัน (นับแบบ UTC)

Production JSON (`noar.production/1`): `meta`, `characters`, `scenes`, `timeline` (start/end วินาที), `story`
(ใช้เป็น `story.json` ของ paper-story-pack ได้) และ `plan` (ต้นฉบับที่ใช้แก้ไข)
เวลาใน timeline เป็นแผน เมื่อมีเสียงพากย์จริงต้องจับเวลาใหม่
