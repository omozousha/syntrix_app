# Syntrix App Design System — Minimal Futuristic Luxury (Mobile/Validator)

Dokumen ini mendefinisikan standar visual aplikasi mobile **`syntrix_app`** (role **Validator**). Sumber kebenaran dokumen ini adalah `syntrix_app/src/index.css` dan komponen di `syntrix_app/src/components/`.

**Wajib dibaca sebelum menulis atau mengedit elemen visual apa pun di `syntrix_app`.**

> ⚠️ **Jangan tertukar dengan `syntrix_frontend/DESIGN_SYSTEM.md` (Vanguard UI / Nothing Design).** Keduanya memakai nama kelas yang mirip tetapi **nilai dan mekanisme temanya berbeda**. Lihat §7.

---

## 1. Asas Utama

Sistem visual app adalah **Minimal Futuristic Luxury** yang dioptimalkan untuk perangkat sentuh dan kondisi lapangan:

- **Mobile-first, single column** — shell dibatasi `min(100%, 36rem)`, tidak ada layout desktop.
- **Permukaan solid token** — kartu memakai latar solid + border tipis + shadow-card; efek kaca hanya tipis (`backdrop-blur-md` = 12px) pada header sekunder translucent, scrim dialog, dan overlay kamera di atas video.
- **Performa GPU** — layer yang sering beranimasi memakai class `.gpu-layer` (`translate3d` + `backface-visibility`).
- **Safe-area aware** — padding bawah selalu menghitung notch/home-indicator iOS/Android lewat `env(safe-area-inset-*)`.
- **Ramah lapangan** — kontras tinggi, target sentuh besar, `-webkit-tap-highlight-color: transparent`, `prefers-reduced-motion` dihormati secara global.

---

## 2. Tema & Mekanisme Dark Mode

| Hal | Nilai |
|---|---|
| Atribut tema | `data-app-theme="light" \| "dark"` pada `<html>` |
| Penyetel | `syntrix_app/src/App.tsx:409` → `document.documentElement.dataset.appTheme` |
| Variant Tailwind | `@custom-variant dark (&:is([data-app-theme="dark"] *))` (`index.css:21`) |
| Selector token dark | `[data-app-theme="dark"], .dark` (`index.css:305`) — `.dark` ikut didukung sebagai fallback/preview web |

Utilitas `dark:` **hanya aktif** jika ada ancestor ber-atribut `data-app-theme="dark"`. Menulis `dark:*` tanpa atribut itu tidak akan berefek.

---

## 3. Token Warna

Didefinisikan di `@layer base` (`index.css`, blok `:root` untuk light dan blok `[data-app-theme="dark"]` untuk dark).

### Light Mode (`:root`)

| Token | Nilai | Kegunaan |
|---|---|---|
| `--background` | `#F4F6FA` | Latar halaman |
| `--foreground` | `#2C313F` | Teks utama |
| `--card` | `#FFFFFF` | Permukaan kartu |
| `--popover` | `#FFFFFF` | Panel mengambang |
| `--primary` | `#6A5CD2` | Aksi utama (ungu primary — bukan rose) |
| `--primary-foreground` | `#FFFFFF` | Teks di atas primary |
| `--secondary` | `#F6F5FA` | Aksi sekunder |
| `--muted` | `#F6F5FA` | Latar redup |
| `--muted-foreground` | `#4B5563` | Teks redup/label |
| `--accent` | `#EDEBFA` | Highlight |
| `--accent-foreground` | `#4A3FA8` | Teks highlight |
| `--destructive` | `#DC2626` | Aksi merusak (semantik — tetap merah) |
| `--destructive-foreground` | `#FFFFFF` | Teks di atas destructive |
| `--border` / `--input` | `#E5E7EE` | Garis & border input |
| `--ring` | `#6A5CD2` (primary solid) | Cincin fokus 2px — opacity 40% gagal rasio 3:1 (WCAG 2.4.11) |

### Dark Mode — Minimal Futuristic Luxury Dark (`[data-app-theme="dark"]`)

| Token | Nilai |
|---|---|
| `--background` | `#0F172A` |
| `--foreground` | `#F8FAFC` |
| `--card` / `--popover` | `#1E293B` |
| `--primary` | `#A99DF5` (terangan dari `#6A5CD2` agar kontras di dark terpenuhi) |
| `--primary-foreground` | `#0F172A` |
| `--secondary` / `--muted` | `#263449` |
| `--muted-foreground` | `#94A3B8` |
| `--accent` | `#2A2A4A` |
| `--accent-foreground` | `#C5BEE7` |
| `--destructive` / fg | `#F87171` / `#0F172A` |
| `--border` / `--input` | `#334155` |
| `--ring` | `#A99DF5` |

Alias `--app-*` (dipakai di CSS app sendiri, bukan di Tailwind):
`--app-bg`, `--app-surface`, `--app-surface-compact`, `--app-border`, `--app-border-subtle`, `--app-primary` — semuanya memetakan ke token di atas.

Alias nama plan (didefinisikan di kedua tema): `--surface` (=card), `--surface-muted` (=muted), `--text-primary` (=foreground), `--text-secondary` (=muted-foreground), `--shadow-card` (=app-shadow-card), `--radius-card` (=app-radius-card), `--radius-button` (=app-radius-control).

---

## 4. Token Bayangan

Dipetakan ke nama Tailwind lewat `@theme` (`index.css:51–53`).

| Variabel | Nama Tailwind | Light | Dark |
|---|---|---|---|
| `--app-shadow-card` | `shadow-liquid` | `0 6px 20px rgba(80,87,120,0.07), 0 2px 6px rgba(80,87,120,0.04)` | `0 6px 20px rgba(0,0,0,0.4), 0 2px 6px rgba(0,0,0,0.3)` |
| `--app-shadow-soft` | `shadow-neumorphic-light` | `0 2px 6px rgba(80,87,120,0.04)` | `0 2px 6px rgba(0,0,0,0.3)` |
| `--app-shadow-inner` | `shadow-inner-glass` | `inset 0 1px 2px rgba(15,23,42,0.03)` | `inset 0 1px 1px rgba(255,255,255,0.06)` |

> **Catatan:** `.app-surface` memakai `--shadow-card` langsung di CSS dan menjadi permukaan kartu utama (`AppCard`, section form). `shadow-liquid` (alias `--app-shadow-card`) dipakai permukaan kartu utama lain di komponen; `shadow-neumorphic-light` (alias `--app-shadow-soft`) untuk permukaan kompak/nested (kartu dalam form, thumbnail galeri). Elemen mikro (tombol kecil, knob, chip) tetap `shadow-xs`/`shadow-2xs`. `shadow-inner-glass` masih 0 pemakaian.

---

## 5. Tipografi

| Peran | Font | Sumber |
|---|---|---|
| Sans (default `body`) | **Space Grotesk** → Inter → system-ui | `--font-sans` (`index.css:48`) |
| Mono (data teknis) | **Fira Code** → JetBrains Mono → ui-monospace | `--font-mono` (`index.css:49`) |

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
| `.app-surface` | `background: var(--card); border: 1px solid var(--border); box-shadow: var(--shadow-card)` | 12+ |
| `.app-surface-compact` | Sama, tapi `var(--app-shadow-soft)` | 1 |
| `.glass-card` | — | **dihapus** (2026-12-11) — tidak dipakai, digantikan `.app-surface` |
| `.bezel-outer` | `border` + `background: var(--muted)` + `border-radius: var(--app-radius-sheet)` + `padding: .35rem` | **0 — belum dipakai** |
| `.bezel-inner` | `border` + `background: var(--card)` + `border-radius: calc(var(--app-radius-sheet) - .35rem)` + `shadow-card` | **0 — belum dipakai** |

Pola permukaan standar saat ini: **satu permukaan** — `.app-surface` atau `bg-card` + border token, tanpa `.glass-inset` (overlay opak: `bg-card` tanpa blur; blur 12px (`backdrop-blur-md`) hanya untuk header sekunder translucent, scrim di belakang dialog/panel, dan overlay kamera). Untuk Double-Bezel di app, pasangan `.bezel-outer` > `.bezel-inner` sudah tersedia (radius dalam = `calc(var(--app-radius-sheet) - 0.35rem)`) tetapi belum dipakai. Shape lock: card `var(--app-radius-card)` = 1.125rem (18px), kontrol `var(--app-radius-control)` = 0.75rem (12px), sheet `var(--app-radius-sheet)` = 1.75rem (28px). Kelas `rounded-xl`/`rounded-2xl` sudah dimigrasikan ke token radius ini; chip/tab mikro `rounded-lg`/`rounded-md` disengaja tetap.

### 6.3 Form

`.field-input` — input standar: `border-radius: .75rem`, border `var(--border)`, background `var(--muted)`, padding `10px 14px`, `font-size: .75rem`, `font-weight: 600`, transisi 200ms. Dipakai 5×.

### 6.4 Layout Dasar Global (`@layer base`)

- `html, body, #root` — `min-height: 100dvh`, `overflow-x: hidden`, background & warna dari token.
- `body` — `-webkit-tap-highlight-color: transparent`, `text-rendering: optimizeLegibility`, `text-size-adjust: 100%`.
- `img, video, canvas` — GPU-accelerated secara default.
- **Gradient WebView lama:** `bg-gradient-to-*` Tailwind v4 memancarkan `linear-gradient(..., in oklab)`. WebView Chrome < 111 tidak bisa mem-parse interpolation hint itu dan membuang seluruh `background-image`. `index.css` mendeklarasikan ulang `--tw-gradient-position` (tanpa hint) secara unlayered untuk kedelapan arah. Jangan hapus blok itu saat merapikan CSS.
- `prefers-reduced-motion: reduce` — seluruh animasi & transisi dipangkas ke `0.001ms`, `scroll-behavior: auto`. Jangan menonaktifkan aturan ini.
- `scroll-padding-block-start: 4rem` pada `html, body, #root` (sejak 2026-12-11) — menjaga target anchor/fokus tidak tersembunyi di bawah `SecondaryScreenHeader` yang sticky.

---

## 7. Divergensi dari `syntrix_frontend` (WAJIB DIBACA)

Kedua paket memakai sebagian nama kelas yang sama dengan nilai berbeda. **Jangan menyalin markup frontend ke app tanpa memeriksa tabel ini.**

| Aspek | `syntrix_frontend` | `syntrix_app` |
|---|---|---|
| Sistem | Vanguard UI / Nothing Design | Minimal Futuristic Luxury |
| Dokumen | `syntrix_frontend/DESIGN_SYSTEM.md` | dokumen ini |
| `.glass-inset` | Didefinisikan di `app/globals.css` — nilai **berbeda** dari app | `index.css:166` — `inset 0 1px 0 rgba(255,255,255,.12), inset 0 -1px 0 rgba(0,0,0,.15)` |
| Dark mode | class `.dark` pada `<html>` (`components/providers/theme-sync.tsx`) | atribut `data-app-theme` (`App.tsx:409`); variant dark = `[data-app-theme="dark"]` |
| Bezel radius | `inner-radius = outer-radius − padding` (banyak varian) | `var(--app-radius-sheet)` (1.75rem) / `calc(var(--app-radius-sheet) - 0.35rem)` (`.bezel-outer` / `.bezel-inner`) |
| Font mono | mengikuti token frontend | Fira Code / JetBrains Mono |
| Breakpoint | grid 12-kolom desktop | single column, `max-width: 36rem` |

> `docs/plan/syntrix-app-redesign-plan.md:38` mengutip `syntrix_frontend/DESIGN_SYSTEM.md` sebagai acuan. Saat ini app sudah memakai token sendiri — **verifikasi ke `syntrix_app/src/index.css`, bukan ke dokumen frontend.**

---

## 7a. Konvensi Motion & Interaksi (sejak 2026-12-11)

- `MotionConfig reducedMotion="user"` membungkus seluruh app (`App.tsx`) — semua animasi `motion.*` otomatis menghormati `prefers-reduced-motion`.
- Satu nilai press scale untuk seluruh app: **`0.96`** (`active:scale-[0.96]` / `whileTap={{ scale: 0.96 }}`). Jangan memperkenalkan nilai tekan lain.
- Overlay yang bisa ditutup (BottomSheet, ActivityDialog, panel notifikasi, dropdown profil) wajib mendukung tombol **Escape** via `useEscapeKey` (`ui/app-ui.tsx`).
- Input dan textarea minimal **16px** di mobile (`text-base sm:text-sm`) untuk mencegah zoom keyboard iOS.
- **Satu lebar floating chrome: `28rem`** (sejak 2026-12-11) — bottom nav, validation action bar, dan toast memakai lebar yang sama (`w-[min(calc(100%-1.5rem),28rem)]` / `max-w-[28rem]`). Jangan perkenalkan lebar floating lain.
- **Cue scroll horizontal** memakai mask tepi, bukan scrollbar: `[mask-image:linear-gradient(to right,#000 calc(100%-20px),transparent)]` pada baris chip yang `overflow-x-auto`.
- Teks kecil aksen di atas permukaan terang memakai `text-primary` (token flip otomatis light/dark) / `cyan-700 dark:cyan-400`; rose hanya untuk semantik bahaya (critical/error/down/poor), jangan `rose-500`/`cyan-600` polos untuk teks.
- **Jangan `truncate` label di kartu yang boleh tumbuh** (`min-h`, bukan `h` tetap) — pada font scale 200% teks terpotong tanpa cara melihat versi penuh. Biarkan wrap; `truncate` hanya untuk sel tabel/baris satu-lini yang punya detail view.

---

## 8. Pola Khusus Perangkat

### Pemindai QR (`qr-scanner.tsx`)
Elemen `#scanner-region` di-override di `@layer base` (`index.css:224–234`):
- `video` dipaksa `width/height: 100% !important; object-fit: cover`.
- `img`, `button`, `select` di dalam region disembunyikan (`display: none !important`) — ini menyembunyikan UI bawaan `html5-qrcode`.

Jangan menambahkan `button`/`img` yang perlu terlihat di dalam `#scanner-region`; akan tersembunyi.

Decode window berukuran `aspect-square h-full max-h-[320px] w-auto max-w-full`, dan area reticle memberi `landscape:pb-24` supaya panel zoom (absolute, bottom) tidak menimpa window di layar pendek/landscape. Marker dashed adalah anak window dengan `inset-3` (24px).

### Kamera & Bukti Foto
Komponen: `evidence-camera-view.tsx`, `lib/native-image-saver.ts`, `lib/photo-evidence.ts`. Tidak ada token khusus — ikuti `.app-surface` + `.app-label`.

**Pengecualian overlay kamera (WAJIB DIBACA sebelum audit):** kedua komponen kamera (`qr-scanner.tsx`, `evidence-camera-view.tsx`) adalah overlay layar penuh **di atas live video**, bukan halaman biasa. Di sini berlaku aturan berikut — pelanggaran "warna hard-coded" pada elemen di atas video **bukan** temuan:

- **Warna netral (`text-white`, `border-white/15`, `bg-white/15`, `bg-slate-950/60`, `bg-slate-950/95`) diizinkan.** Token tema (`--foreground`, `--card`, `--background`) salah di sini: di light mode `--foreground` = `#0f172a`, sehingga teks overlay menjadi gelap di atas video dan tidak terbaca. Semua app kamera native (iOS/Android Camera, Google Lens) memakai overlay gelap netral yang sama.
- **Aksen di atas video diizinkan** untuk elemen aksi/branding di atas video: tombol capture memakai `text-primary` di atas lingkaran putih; label/ikon overlay (`text-rose-200`/`text-rose-400`, `amber-*`) tetap boleh rose/amber demi keterbacaan di atas video gelap — pengecualian ini disengaja, bukan token tema yang bisa flip. Reticle dan garis pindai QR memakai `--primary`.
- **Radius:** panel overlay memakai `rounded-[var(--app-radius-sheet)]`; tombol overlay memakai `rounded-[var(--app-radius-control)]`, capture `rounded-full`.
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
| `.bezel-outer`, `.bezel-inner` | 0 pemakaian |
| `.smooth-scroll` | 0 pemakaian |
| Override `--tw-gradient-position` | Bukan utang: wajib dipertahankan untuk WebView Chrome < 111 (§6.4) |
| `shadow-liquid`, `shadow-neumorphic-light` | Dipakai: `shadow-liquid` (alias `--app-shadow-card`) untuk permukaan kartu utama; `shadow-neumorphic-light` (alias `--app-shadow-soft`) untuk permukaan kompak/nested |
| `shadow-inner-glass` | 0 pemakaian — elemen mikro (tombol kecil, knob, chip) pakai `shadow-xs`/`shadow-2xs` |

Jangan menghapus tanpa konfirmasi (bisa dipakai pekerjaan yang sedang berjalan); jangan juga menganggapnya house style saat ini.
