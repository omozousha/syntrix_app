# Syntrix App Design System — Liquid Glass (Mobile/Validator)

Dokumen ini mendefinisikan standar visual aplikasi mobile **`syntrix_app`** (role **Validator**). Sumber kebenaran dokumen ini adalah `syntrix_app/src/index.css` (252 baris) dan komponen di `syntrix_app/src/components/`.

**Wajib dibaca sebelum menulis atau mengedit elemen visual apa pun di `syntrix_app`.**

> ⚠️ **Jangan tertukar dengan `syntrix_frontend/DESIGN_SYSTEM.md` (Vanguard UI / Nothing Design).** Keduanya memakai nama kelas yang mirip tetapi **nilai dan mekanisme temanya berbeda**. Lihat §7.

---

## 1. Asas Utama

Sistem visual app adalah **Liquid Glass** yang dioptimalkan untuk perangkat sentuh dan kondisi lapangan:

- **Mobile-first, single column** — shell dibatasi `min(100%, 36rem)`, tidak ada layout desktop.
- **Liquid Glass** — permukaan kaca dengan `backdrop-filter: blur(16px)`.
- **Performa GPU** — layer yang sering beranimasi memakai class `.gpu-layer` (`translate3d` + `backface-visibility`).
- **Safe-area aware** — padding bawah selalu menghitung notch/home-indicator iOS/Android lewat `env(safe-area-inset-*)`.
- **Ramah lapangan** — kontras tinggi, target sentuh besar, `-webkit-tap-highlight-color: transparent`, `prefers-reduced-motion` dihormati secara global.

---

## 2. Tema & Mekanisme Dark Mode

| Hal | Nilai |
|---|---|
| Atribut tema | `data-app-theme="light" \| "dark"` pada `<html>` |
| Penyetel | `syntrix_app/src/App.tsx:409` → `document.documentElement.dataset.appTheme` |
| Variant Tailwind | `@custom-variant dark (&:is([data-app-theme="dark"] *))` (`index.css:3`) |
| Selector token dark | `[data-app-theme="dark"], .dark` (`index.css:156`) — `.dark` ikut didukung sebagai fallback/preview web |

Utilitas `dark:` **hanya aktif** jika ada ancestor ber-atribut `data-app-theme="dark"`. Menulis `dark:*` tanpa atribut itu tidak akan berefek.

---

## 3. Token Warna

Didefinisikan di `@layer base` (`index.css:116–192`). Palet disinkronkan dengan frontend.

### Light Mode (`:root`)

| Token | Nilai | Kegunaan |
|---|---|---|
| `--background` | `#f8fafc` | Latar halaman |
| `--foreground` | `#0f172a` | Teks utama |
| `--card` | `#ffffff` | Permukaan kartu |
| `--popover` | `#ffffff` | Panel mengambang |
| `--primary` | `#e11d48` | Aksi utama (rose) |
| `--primary-foreground` | `#ffffff` | Teks di atas primary |
| `--secondary` | `#f1f5f9` | Aksi sekunder |
| `--muted` | `#f1f5f9` | Latar redup |
| `--muted-foreground` | `#64748b` | Teks redup/label |
| `--accent` | `#e0f2fe` | Highlight |
| `--accent-foreground` | `#0369a1` | Teks highlight |
| `--destructive` | `#f43f5e` | Aksi merusak |
| `--destructive-foreground` | `#ffffff` | Teks di atas destructive |
| `--border` / `--input` | `#e2e8f0` | Garis & border input |
| `--ring` | `rgba(225, 29, 72, 0.4)` | Cincin fokus |

### Dark Mode — "Syntrix Dark Obsidian" (`[data-app-theme="dark"]`)

| Token | Nilai |
|---|---|
| `--background` | `#070b14` |
| `--foreground` | `#f8fafc` |
| `--card` / `--popover` | `#0f172a` |
| `--primary` | `#e11d48` |
| `--secondary` / `--muted` | `#1e293b` |
| `--muted-foreground` | `#94a3b8` |
| `--accent` | `#0c4a6e` |
| `--accent-foreground` | `#38bdf8` |
| `--border` / `--input` | `rgba(255, 255, 255, 0.08)` |

Alias `--app-*` (dipakai di CSS app sendiri, bukan di Tailwind):
`--app-bg`, `--app-surface`, `--app-surface-compact`, `--app-border`, `--app-border-subtle`, `--app-primary` — semuanya memetakan ke token di atas.

---

## 4. Token Bayangan

Dipetakan ke nama Tailwind lewat `@theme` (`index.css:9–11`).

| Variabel | Nama Tailwind | Light | Dark |
|---|---|---|---|
| `--app-shadow-card` | `shadow-liquid` | `0 10px 24px -2px rgba(15,23,42,0.05)` | `0 16px 36px -4px rgba(0,0,0,0.45)` |
| `--app-shadow-soft` | `shadow-neumorphic-light` | `0 4px 14px -2px rgba(15,23,42,0.04)` | `0 8px 20px -2px rgba(0,0,0,0.35)` |
| `--app-shadow-inner` | `shadow-inner-glass` | `inset 0 1px 2px rgba(15,23,42,0.03)` | `inset 0 1px 1px rgba(255,255,255,0.06)` |

> **Catatan:** ketiga alias Tailwind ini **belum dipakai satu kali pun** di komponen (0 pemakaian per 2026-09-29). Komponen saat ini memakai `shadow-xs` / `shadow-2xs` / nilai arbitrer `shadow-[...]`. Gunakan alias di atas untuk pekerjaan baru agar bayangan ikut tema.

---

## 5. Tipografi

| Peran | Font | Sumber |
|---|---|---|
| Sans (default `body`) | **Space Grotesk** → Inter → system-ui | `--font-sans` (`index.css:6`) |
| Mono (data teknis) | **Fira Code** → JetBrains Mono → ui-monospace | `--font-mono` (`index.css:7`) |

Aturan:

- `body` memakai `@apply font-sans antialiased`.
- Semua teks kecil/label memakai class `.app-label` — `font-mono text-xs font-semibold`, warna `var(--muted-foreground)`. Ukuran huruf minimal 12px di seluruh app (kecuali overlay kamera, §8).
- Semua angka teknis (ID, port, koordinat, persentase, jarak) wajib memakai `tabular-nums`; tersedia lewat class `.tech-data` (`font-mono tabular-nums tracking-tight leading-none font-semibold`).
- Judul memakai `.app-title` (`font-bold tracking-tight`, warna `var(--foreground)`).

---

## 6. Utility Class

### 6.1 Layout & Safe Area

| Class | Definisi | Pemakaian |
|---|---|---|
| `.app-shell` | `width: min(100%, 36rem)` | 4 |
| `.app-page-x` | `padding-inline: clamp(1rem, 4.5vw, 1.75rem)` | 10 |
| `.app-page-bottom` | `padding-bottom: calc(var(--safe-area-bottom) + 9rem)` | 6 |
| `.app-secondary-page` | `padding-top: .5rem; padding-bottom: calc(var(--safe-area-bottom) + 2.5rem)` | 4 |
| `.app-fixed-bottom` | `bottom: calc(var(--safe-area-bottom) + 0.75rem)` | 1 |
| `.gpu-layer` | `translate3d(0,0,0)` + `backface-visibility:hidden` + `will-change` | 9 |
| `.smooth-scroll` | `-webkit-overflow-scrolling:touch` + `overscroll-behavior:contain` | **0 — belum dipakai** |

**Aturan:** setiap halaman yang kontennya bisa melebihi viewport **wajib** memakai `.app-page-bottom` (atau `.app-secondary-page`) agar konten terakhir tidak tertutup bottom nav.

### 6.2 Permukaan & Kaca

| Class | Definisi | Pemakaian |
|---|---|---|
| `.glass-inset` | `box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.15)` | **0 — dihapus dari komponen** (2026-12-09) |
| `.app-surface` | `background: var(--card); border: 1px solid var(--border); box-shadow: var(--shadow-xs)` | 12 |
| `.app-surface-compact` | Sama, tapi `var(--shadow-2xs)` | 1 |
| `.glass-card` | `background: var(--card); border: 1px solid var(--border); box-shadow: var(--shadow-xs); backdrop-filter: blur(16px)` | **0 — belum dipakai** |
| `.bezel-outer` | `border` + `background: var(--muted)` + `border-radius: 1.75rem` + `padding: .35rem` | **0 — belum dipakai** |
| `.bezel-inner` | `border` + `background: var(--card)` + `border-radius: 1.4rem` + `shadow-xs` | **0 — belum dipakai** |

Pola permukaan standar saat ini: **satu permukaan** — `.app-surface` atau `bg-card` + border token, tanpa `.glass-inset` (untuk overlay, pakai `backdrop-blur` + `bg-card/95`). Untuk Double-Bezel di app, pasangan `.bezel-outer` > `.bezel-inner` sudah tersedia (radius dalam = `1.75rem − 0.35rem = 1.4rem`) tetapi belum dipakai. Shape lock: card `var(--app-radius-card)` = 1rem, kontrol `var(--app-radius-control)` = 0.75rem, sheet `var(--app-radius-sheet)` = 1.75rem.

### 6.3 Form

`.field-input` — input standar: `border-radius: .75rem`, border `var(--border)`, background `var(--muted)`, padding `10px 14px`, `font-size: .75rem`, `font-weight: 600`, transisi 200ms. Dipakai 5×.

### 6.4 Layout Dasar Global (`@layer base`)

- `html, body, #root` — `min-height: 100dvh`, `overflow-x: hidden`, background & warna dari token.
- `body` — `-webkit-tap-highlight-color: transparent`, `text-rendering: optimizeLegibility`, `text-size-adjust: 100%`.
- `img, video, canvas` — GPU-accelerated secara default.
- `prefers-reduced-motion: reduce` — seluruh animasi & transisi dipangkas ke `0.001ms`, `scroll-behavior: auto`. Jangan menonaktifkan aturan ini.

---

## 7. Divergensi dari `syntrix_frontend` (WAJIB DIBACA)

Kedua paket memakai sebagian nama kelas yang sama dengan nilai berbeda. **Jangan menyalin markup frontend ke app tanpa memeriksa tabel ini.**

| Aspek | `syntrix_frontend` | `syntrix_app` |
|---|---|---|
| Sistem | Vanguard UI / Nothing Design | Liquid Glass |
| Dokumen | `syntrix_frontend/DESIGN_SYSTEM.md` | dokumen ini |
| `.glass-inset` | Didefinisikan di `app/globals.css` — nilai **berbeda** dari app | `index.css:57` — `inset 0 1px 0 rgba(255,255,255,.12), inset 0 -1px 0 rgba(0,0,0,.15)` |
| Dark mode | class `.dark` pada `<html>` (`components/providers/theme-sync.tsx`) | atribut `data-app-theme` (`App.tsx:409`); variant dark = `[data-app-theme="dark"]` |
| Bezel radius | `inner-radius = outer-radius − padding` (banyak varian) | `1.75rem / 1.4rem` (`.bezel-outer` / `.bezel-inner`) |
| Font mono | mengikuti token frontend | Fira Code / JetBrains Mono |
| Breakpoint | grid 12-kolom desktop | single column, `max-width: 36rem` |

> `docs/plan/syntrix-app-redesign-plan.md:38` mengutip `syntrix_frontend/DESIGN_SYSTEM.md` sebagai acuan. Saat ini app sudah memakai token sendiri — **verifikasi ke `syntrix_app/src/index.css`, bukan ke dokumen frontend.**

---

## 8. Pola Khusus Perangkat

### Pemindai QR (`qr-scanner.tsx`)
Elemen `#scanner-region` di-override di `@layer base` (`index.css:224–234`):
- `video` dipaksa `width/height: 100% !important; object-fit: cover`.
- `img`, `button`, `select` di dalam region disembunyikan (`display: none !important`) — ini menyembunyikan UI bawaan `html5-qrcode`.

Jangan menambahkan `button`/`img` yang perlu terlihat di dalam `#scanner-region`; akan tersembunyi.

### Kamera & Bukti Foto
Komponen: `evidence-camera-view.tsx`, `lib/native-image-saver.ts`, `lib/photo-evidence.ts`. Tidak ada token khusus — ikuti `.app-surface` + `.app-label`.

**Pengecualian overlay kamera (WAJIB DIBACA sebelum audit):** kedua komponen kamera (`qr-scanner.tsx`, `evidence-camera-view.tsx`) adalah overlay layar penuh **di atas live video**, bukan halaman biasa. Di sini berlaku aturan berikut — pelanggaran "warna hard-coded" pada elemen di atas video **bukan** temuan:

- **Warna netral (`text-white`, `border-white/15`, `bg-white/15`, `bg-slate-950/60`, `bg-slate-950/95`) diizinkan.** Token tema (`--foreground`, `--card`, `--background`) salah di sini: di light mode `--foreground` = `#0f172a`, sehingga teks overlay menjadi gelap di atas video dan tidak terbaca. Semua app kamera native (iOS/Android Camera, Google Lens) memakai overlay gelap netral yang sama.
- **Aksen (`rose-*`, `amber-*`) diizinkan** untuk elemen aksi/branding di atas video (tombol capture, torch aktif, label "Evidence Camera", ikon MapPin). Ini mengikuti palet `--primary`/`--destructive`, bukan token tema yang bisa flip.
- **Radius:** panel overlay memakai `.bezel-inner` (1.4rem) untuk konsistensi; sisanya (tombol `rounded-xl`, capture `rounded-full`) tetap seperti sekarang.
- **`.gpu-layer` wajib** pada elemen yang dianimasikan terus-menerus di overlay (mis. garis scanning QR) — §6.1.
- **Yang tetap wajib token:** apa pun yang dirender di `canvas`/watermark foto yang masuk ke berkas bukti, dan teks di luar area video.

Lihat juga §9 (QA checklist) — overlay kamera dikecualikan dari poin 3 (dark mode): overlay selalu gelap netral, tidak mengikuti `data-app-theme`.

### Offline
`lib/offline-storage.ts`. Tidak ada gaya khusus offline; status offline ditampilkan lewat teks/badge biasa.

---

## 9. QA Visual Pre-flight Checklist

Sebelum menyerahkan pekerjaan visual di `syntrix_app`:

1. **Tema terpasang sebelum render** — `data-app-theme` diset di `<html>` (via `App.tsx`), tidak ada flash tema salah saat pembukaan.
2. **Safe area** — konten terakhir tidak tertutup bottom nav (`app-page-bottom` / `app-secondary-page` terpasang).
3. **Dark mode** — diperiksa di kedua tema; ingat `dark:` butuh ancestor `[data-app-theme="dark"]`. **Kecuali** overlay kamera (§8) yang selalu gelap netral.
4. **Reduced motion** — animasi baru tidak melawan aturan `prefers-reduced-motion` global.
5. **Performa** — elemen beranimasi/sering berubah memakai `.gpu-layer`.
6. **Data teknis** — angka memakai `tabular-nums`, label memakai `.app-label` (12px).
7. **Divergensi** — jika markup diambil dari frontend, sudah dicek terhadap §7.
8. **Build** — `npm run build` lolos; `npm run build:apk` jika perubahan menyentuh komponen native/Capacitor.

---

## 10. Kelas Terdefinisi Belum Terpakai (utang teknis)

Terdokumentasi agar tidak bingung saat membaca `index.css`:

| Class / Token | Status |
|---|---|
| `.glass-card` | 0 pemakaian — `.app-surface` yang dipakai |
| `.bezel-outer`, `.bezel-inner` | 0 pemakaian |
| `.smooth-scroll` | 0 pemakaian |
| `shadow-liquid`, `shadow-neumorphic-light`, `shadow-inner-glass` | 0 pemakaian — komponen pakai `shadow-xs`/`shadow-2xs` |

Jangan menghapus tanpa konfirmasi (bisa dipakai pekerjaan yang sedang berjalan); jangan juga menganggapnya house style saat ini.
