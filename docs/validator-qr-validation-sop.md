# SOP Validasi ODP Mobile Validator

Dokumen ini menjadi standar operasional validator untuk melakukan validasi ODP melalui aplikasi Syntrix-One.

Tanggal update: 22 Mei 2026

## Prinsip Utama

Validasi lapangan hanya boleh dimulai dari scan QR device.

Validator tidak dapat memulai validasi dari:

- card queue validasi,
- tab validasi terakhir,
- detail device,
- list asset/POP,
- gallery,
- profile,
- settings,
- about.

Tombol scan hanya tersedia di bottom navigation.

## Tujuan

- Memastikan validator selalu memvalidasi device fisik yang benar.
- Mengurangi human error akibat membuka device dari list lalu submit tanpa berada di lokasi.
- Memastikan QR device menjadi titik kontrol awal sebelum form validasi terbuka.
- Menjaga alur aplikasi tetap mudah dipahami oleh validator lapangan.

## Role Yang Berlaku

SOP ini berlaku untuk role:

- `user_region` / Validator

Role lain tidak menjadi target utama aplikasi mobile validator.

## Alur Baku Validasi

1. Validator login ke aplikasi Syntrix-One.
2. Aplikasi masuk ke Dashboard.
3. Validator melihat ringkasan scope, queue validasi, dan validasi terakhir.
4. Validator menuju lokasi ODP/device.
5. Validator menekan tombol scan di bottom navigation.
6. Validator scan QR device fisik.
7. Sistem mencocokkan hasil QR dengan data device backend.
8. Jika QR cocok:
   - sistem mengecek scope region device,
   - jika region device sama dengan region validator, aplikasi membuka Form Validasi ODP,
   - target device terisi otomatis,
   - validator mengisi section validasi sesuai urutan.
9. Jika QR cocok tetapi region device berbeda:
   - aplikasi menampilkan screen `Akses Region Tidak Sesuai`,
   - form validasi tidak dibuka,
   - validator kembali ke Dashboard,
   - validator harus scan QR device yang berada dalam scope region akunnya.
10. Jika QR tidak cocok:
   - form validasi tidak dibuka,
   - aplikasi menampilkan toast error,
   - validator harus scan ulang QR device yang benar.
11. Validator submit validasi.
12. Sistem membuat request approval.
13. Setelah submit berhasil, aplikasi kembali ke detail device untuk melihat status/history.

## Fungsi Dashboard

Dashboard dipakai untuk monitoring dan navigasi ringan, bukan untuk memulai validasi langsung.

### Ringkasan Scope

Menampilkan data cepat:

- Total POP
- Total Device
- Perlu Validasi
- Tervalidasi
- Last Sync

### Queue Validasi

Tab ini menampilkan device yang masih perlu tindak lanjut:

- `unvalidated`
- `invalid`
- status reject

Fungsi card:

- melihat ringkasan device,
- membuka detail read-only,
- tidak memulai validasi.

### Validasi Terakhir

Tab ini menampilkan device yang sudah masuk proses atau sudah valid:

- `draft`
- `pending`
- `pending_async`
- `valid`

Fungsi card:

- melihat detail read-only,
- mengecek status/history validasi,
- tidak memulai validasi.

## Fungsi Asset

Asset screen dipakai untuk eksplorasi data scope validator.

Validator dapat:

- melihat daftar POP,
- melihat device per POP,
- membuka detail device,
- melihat gallery evidence,
- mengecek histori.

Validator tidak dapat memulai validasi dari screen ini.

## Fungsi Detail Device

Detail device bersifat read-only.

Isi detail digunakan untuk:

- memastikan identitas device,
- melihat relasi POP/region,
- melihat kapasitas dan port,
- melihat status validasi,
- melihat histori validasi,
- melihat gallery evidence.

Tidak ada tombol mulai validasi di detail device.

## Form Validasi

Form validasi hanya terbuka jika QR device berhasil cocok dengan data backend.

Section form:

1. Identitas
2. Foto Awal
3. Kondisi
4. Port
5. Review

Form menyimpan draft lokal agar validator tetap aman saat validasi berlangsung lama.

## QR Tidak Cocok

Jika hasil QR tidak cocok dengan data backend:

- aplikasi tidak membuka form validasi,
- aplikasi menampilkan toast `QR Tidak Cocok`,
- validator wajib scan ulang QR device yang valid.

QR yang valid sebaiknya berisi salah satu dari:

- device UUID,
- device ID,
- inventory ID,
- device name,
- serial number.

## QR Beda Region

Jika QR cocok dengan device backend tetapi `region_id` device berbeda dari region akun validator:

- aplikasi tidak membuka form validasi,
- aplikasi menampilkan screen khusus `Akses Region Tidak Sesuai`,
- screen menampilkan:
  - nama device,
  - serial/inventory,
  - region validator,
  - region device,
- validator hanya dapat kembali ke Dashboard,
- validator harus scan QR device yang berada dalam scope regionnya.

## Checklist UAT

- [ ] Tombol scan hanya ada di bottom navigation.
- [ ] Card queue validasi tidak membuka form validasi.
- [ ] Card validasi terakhir tidak membuka form validasi.
- [ ] Detail device tidak memiliki tombol mulai validasi.
- [ ] Scan QR yang cocok langsung membuka Form Validasi ODP.
- [ ] Scan QR yang tidak cocok menampilkan toast error dan tidak membuka form.
- [ ] Scan QR beda region membuka screen `Akses Region Tidak Sesuai` dan tidak membuka form.
- [ ] Setelah submit validasi berhasil, aplikasi kembali ke detail device.
- [ ] Dashboard tetap menjadi landing screen saat app dibuka ulang.
