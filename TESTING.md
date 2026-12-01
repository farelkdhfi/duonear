# Testing DUONEAR dengan Vitest

## Isi paket

| Lokasi | Isi |
|---|---|
| `vitest.config.ts`, `vitest.setup.ts` | Konfigurasi 2 project: `unit` (jsdom) dan `integration` (node) |
| `tests/helpers/` | `fake-supabase.ts` (client Supabase palsu yang chainable), `render.tsx` (wrapper TanStack Query), `integration.ts` (user/couple uji untuk Supabase lokal) |
| `features/**.test.ts(x)` | Logika murni dan komponen |
| `lib/**`, `app/api/**` `*.test.ts` | Pembayaran: settle, create, status, webhook |
| `tests/integration/` | Aturan database lewat RPC asli (butuh Supabase lokal) |

Taruh file-file ini di root project dengan struktur foldernya sama.

## Perubahan kode yang dibutuhkan (satu)

`normalizePhone` sebelumnya ada di dalam `app/api/payments/create/route.ts`. Sekarang dipindah ke
`lib/payments/phone.ts` supaya bisa dites. **Ganti** file route dengan versi di paket ini
(isinya sama, hanya `import { normalizePhone } from '@/lib/payments/phone'`).

## Instalasi

```bash
npm i -D vitest @vitejs/plugin-react jsdom vite-tsconfig-paths \
  @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event \
  @types/node
```

Tambahkan ke `package.json`:

```json
"scripts": {
  "test": "vitest",
  "test:unit": "vitest run --project unit",
  "test:integration": "vitest run --project integration",
  "test:coverage": "vitest run --project unit --coverage"
}
```

Untuk coverage: `npm i -D @vitest/coverage-v8`.

Alias `@/` dibaca dari `tsconfig.json` lewat `vite-tsconfig-paths`, jadi tidak perlu diatur ulang.
Kalau project lu memakai folder `src/`, pastikan `paths` di tsconfig sudah `"@/*": ["./src/*"]`.

## Menjalankan

```bash
npm run test:unit          # cepat, tanpa dependensi eksternal
npm run test:coverage
```

## Integration test (Supabase lokal)

Test ini memanggil RPC asli, jadi membuat dan menghapus user serta data. **Jangan diarahkan ke database produksi.**

```bash
supabase start             # butuh Docker
supabase db reset          # terapkan migrasi/SQL kamu ke database lokal
```

Isi env dari output `supabase status`:

```bash
export SUPABASE_TEST_URL=http://127.0.0.1:54321
export SUPABASE_TEST_ANON_KEY=...
export SUPABASE_TEST_SERVICE_ROLE_KEY=...
npm run test:integration
```

Tanpa env tersebut seluruh suite integration otomatis di-skip.

Prasyarat database lokal: semua SQL fitur (relationships, subscriptions, payments, qna, draw & guess) sudah
dijalankan, dan fungsi `activate_paid_plan` sudah ada. Test akan menambah beberapa kata/pertanyaan uji
kalau tabelnya masih kosong.

## Apa yang dicakup

**Unit (jsdom/node)**
- Langganan: penentuan plan aktif, trial, hitung sisa hari, peringatan H-1, reset peringatan antar periode
- Screen Time: batas 7 tier, progress, format durasi
- Wrapped: total hari, label milestone (termasuk regresi bug "924 hari = 1 Tahun"), ringkasan goals/meetup/screen time, format rupiah
- Template share card dan preset gratis/premium
- Timer ronde Draw & Guess: sinkron jam server, onExpire sekali, tidak negatif
- Pembayaran: normalisasi nomor HP, `settlePayment` (nominal, status, expired, error), route create (harga dari DB, 409 Pro aktif, reuse pending, Mayar gagal), route status, webhook (token, event, pencocokan, retry)
- Komponen: `CheckoutPanel` (validasi, tab baru, polling, sukses/expired) dan `PlanBadge` (semua state)

**Integration (database)**
- Langganan: Free otomatis, trial sekali, trigger expired -> Free, `activate_paid_plan` tidak bisa dipanggil user, idempotent, perpanjangan menyambung, upgrade memulai periode baru, user tidak bisa menulis `payments`/`subscriptions`
- Q&A: blind reveal (jawaban pasangan tidak bocor), satu sesi pending, reroll hanya sebelum ada jawaban, riwayat, pertanyaan tidak berulang, user luar tidak bisa membaca
- Draw & Guess: 3 pilihan berbeda, kata rahasia hanya untuk penggambar, clue progresif dan stabil, normalisasi tebakan, +20 sekali saja, kata yang ditebak tidak muncul lagi (dan yang timeout boleh), giliran bertukar, Chemistry permanen, `draw_words` tidak terbaca client

## Belum dicakup (jujur)

- Komponen UI lain (kartu Wrapped, Countdown card, DebateRoom, canvas): perlu test visual/E2E (Playwright), bukan Vitest. Canvas dan Broadcast realtime butuh browser nyata.
- Edge Function AI (`analyze-debate`, `ai-assistant-chat`): berjalan di Deno, perlu test terpisah dengan `deno test` dan mock provider.
- Realtime (postgres_changes) dan polling antar dua device.
- `getTimeLeft` di `countdown-card.tsx` tidak di-export, jadi belum dites. Kalau di-export (atau dipindah ke `countdown/utils.ts`), test-nya sederhana.
