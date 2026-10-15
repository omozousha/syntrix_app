# Rencana Integrasi Backend Mobile Validator App

## Latar Belakang

`syntrix_app` akan menjadi aplikasi khusus validator untuk mempermudah validasi ODP di lapangan. Form validasi ODP yang saat ini ada di web frontend akan dipindahkan bertahap ke aplikasi mobile. Setelah migrasi berjalan, akses form validasi dari browser/web frontend perlu dibatasi agar validator memakai aplikasi mobile sebagai workflow utama.

Tahap pertama tidak langsung memindahkan form validasi penuh. Fondasi yang harus stabil terlebih dahulu adalah integrasi backend: login real, session, role guard validator, dan data awal yang dibutuhkan validator.

## Tujuan Tahap Pertama

- Mobile app bisa login ke backend Syntrix menggunakan akun existing.
- Session/token tersimpan dan bisa dipakai ulang saat app dibuka kembali.
- Akses app dibatasi hanya untuk role validator.
- App bisa mengambil data `me`, region scope, POP scope, dan ODP yang relevan untuk validator.
- App punya API client yang siap dipakai untuk migrasi form validasi ODP.
- Endpoint dummy/template di mobile app diganti dengan endpoint backend Syntrix yang sebenarnya.

## Prinsip Implementasi

- Jangan rewrite form validasi dulu sebelum auth dan data dasar stabil.
- Gunakan backend contract yang sudah berjalan di web frontend.
- Mobile app harus mengikuti role/scope backend, bukan filter lokal saja.
- Token harus dikirim sebagai `Authorization: Bearer <token>`.
- Jika token expired, app harus logout atau meminta login ulang.
- UI awal cukup sederhana dan operasional: login, dashboard validator, list ODP, detail ODP read-only.
- Semua copy dan label harus memakai bahasa Syntrix, bukan template `FiberOptic Pro`.

## Scope Fitur Tahap Pertama

### 1. Login Backend Real

Target:

- Ganti login dummy di `src/services/api.ts` dan `src/App.tsx`.
- Kirim email/password ke endpoint auth backend Syntrix.
- Simpan access token dan refresh/session data bila tersedia.
- Ambil profil user setelah login.
- Tampilkan response dialog/loading state yang jelas.

Checklist:

- [x] Identifikasi endpoint login backend yang dipakai web frontend.
- [x] Buat fungsi `login(email, password)` di API client mobile.
- [x] Buat fungsi `getMe()` atau equivalent sesuai backend.
- [x] Simpan token ke Capacitor Preferences.
- [x] Load token dari Preferences saat app start.
- [x] Logout membersihkan token dan state user.
- [x] Tangani error login dengan pesan profesional.

### 2. Role Guard Validator

Target:

- App hanya bisa diakses oleh validator.
- Role lain seperti superadmin/adminregion ditolak dengan pesan yang jelas.

Checklist:

- [x] Mapping role backend: `user_region` sebagai validator.
- [x] Setelah login, cek role dari response `me`.
- [x] Jika bukan validator, hapus token dan tampilkan dialog akses ditolak.
- [x] Pastikan route/dashboard tidak terbuka tanpa token.
- [x] Pastikan app tidak hanya mengandalkan UI guard, tetap percaya backend scope.

### 3. API Client Mobile

Target:

- API client mobile menjadi satu pintu untuk semua request backend.
- Tidak lagi memakai endpoint dummy `/login`, `/assets`, `/validations`.

Checklist:

- [x] Buat konfigurasi base URL dari env.
- [x] Pertahankan proxy `/api/proxy` untuk local web dev jika masih dibutuhkan.
- [x] Siapkan mode native Capacitor yang bisa langsung hit backend URL.
- [x] Tambahkan helper `request<T>()` dengan bearer token.
- [x] Tambahkan handler response error standar.
- [x] Tambahkan handler status `401` untuk session expired.
- [x] Tambahkan tipe response dasar: `ApiResponse<T>`, `PaginatedResponse<T>`.

### 4. Data Awal Validator

Target:

- Setelah login, validator melihat data sesuai scope region.
- App mulai menampilkan informasi yang berguna sebelum form validasi dipindahkan.

Data awal:

- User profile.
- Region scope validator.
- POP sesuai region scope.
- ODP sesuai region scope.
- Queue ODP yang perlu validasi.
- Request rejected yang perlu resubmit.

Checklist:

- [x] Ambil data user login (`me`).
- [x] Ambil region scope dari user.
- [x] Ambil POP berdasarkan region scope.
- [x] Ambil ODP berdasarkan region scope.
- [x] Filter ODP berdasarkan POP bila user memilih POP.
- [x] Tampilkan count ODP: total, unvalidated, rejected, pending, validated.
- [x] Tampilkan empty state jika tidak ada ODP pada scope user.

### 5. Dashboard Validator Sederhana

Target:

- Dashboard awal fokus pada pekerjaan validator.

Konten:

- Greeting validator.
- Region assignment.
- POP coverage.
- ODP perlu divalidasi.
- ODP rejected.
- Tombol scan QR.
- Tombol buka list ODP.

Checklist:

- [x] Ganti dashboard template dengan Syntrix Validator Dashboard.
- [x] Tampilkan ringkasan region/POP.
- [x] Tampilkan ringkasan ODP queue.
- [x] Tambahkan CTA `Scan QR`.
- [x] Tambahkan CTA `List ODP`.
- [x] Pastikan layout mobile-first dan nyaman satu tangan.

### 6. List ODP Mobile

Target:

- Validator bisa memilih ODP dari list selain scan QR.

Checklist:

- [x] Buat list ODP berbasis card mobile.
- [x] Tambahkan search ODP by name/inventory ID.
- [x] Tambahkan filter POP.
- [x] Tambahkan filter status validasi.
- [x] Tampilkan badge status request/validasi.
- [x] Tampilkan kapasitas port ringkas.
- [x] Klik card membuka detail ODP read-only awal.

### 7. Detail ODP Read-only Awal

Target:

- Sebelum form validasi dipindahkan, validator bisa melihat data ODP terkait.

Checklist:

- [x] Ambil detail ODP by ID.
- [x] Tampilkan identitas ODP.
- [x] Tampilkan POP/region.
- [x] Tampilkan status validasi/request.
- [x] Tampilkan port summary.
- [ ] Tampilkan histori validasi terakhir jika endpoint tersedia.
- [x] Tampilkan CTA `Mulai Validasi` sebagai placeholder untuk fase berikutnya.

## Scope Fase Berikutnya: Migrasi Form Validasi

Setelah tahap pertama selesai, lanjut migrasi form validasi ke mobile app.

Rencana step:

1. Identitas
2. Foto Awal
3. Kondisi
4. Port
5. Review

Checklist awal fase berikutnya:

- [x] Migrasi field identitas ODP.
- [x] Integrasi camera/gallery untuk foto awal.
- [x] Migrasi checklist kondisi.
- [x] Migrasi port editor dengan customer/ONT auto-fill.
- [x] Submit validasi ke request approval existing.
- [x] Upload evidence ke backend.
- [x] Setelah sukses, request muncul di queue adminregion web.
- [ ] Setelah form mobile stabil, batasi akses form validasi web browser.

Catatan implementasi:

- Form mobile sudah memakai alur multi-step: `Identitas`, `Foto Awal`, `Kondisi`, `Port`, dan `Review`.
- Payload submit memakai kontrak approval existing: `checklist`, `evidence_attachments`, dan `payload_snapshot` berisi `field_validation`, `field_inspection`, `port_summary`, serta `device_ports`.
- Data port, customer, ONT, tipe ODP, jenis instalasi, dan splitter profile diambil dari backend. Customer dan ONT difilter berdasarkan POP ODP terkait.
- Field customer/ONT pada port dikosongkan otomatis ketika status port dipilih `idle`.
- Combobox mobile memakai bottom sheet searchable agar pilihan master data konsisten dengan pengalaman web frontend.
- Draft lokal tersimpan otomatis per ODP untuk input teks, pilihan, checklist, catatan, dan port. File foto tetap harus dipilih ulang bila aplikasi tertutup total karena file handle browser/native tidak aman dipersist tanpa storage file khusus.
- QR dari URL web seperti `/field/odp/:id` diparse menjadi ID ODP sebelum membuka detail/form validasi.
- Onboarding awal meminta permission kamera/notifikasi dan menjelaskan fungsi draft lokal sebelum user login.
- Jika QR tidak cocok dengan ODP backend, form validasi tidak dibuka sebagai `Unknown Device`; user diarahkan untuk scan ulang atau memilih ODP dari daftar POP.
- Setelah submit berhasil, app me-refresh detail ODP dan kembali ke halaman detail, bukan ke form validasi lama.
- Submit menampilkan progress upload evidence dan request approval agar proses panjang tidak terasa hang.
- Detail ODP mobile menampilkan nama POP/region dan informasi teknis ODP, bukan ID mentah sebagai informasi utama.
- Field foto validasi memakai kamera belakang via Capacitor Camera, mengambil koordinat perangkat, lalu menanam watermark langsung ke file foto sebelum upload.
- Watermark evidence tahap awal berisi `Syntrix-One Field Evidence`, timestamp lokal, koordinat decimal degree, akurasi GPS, nama ODP, POP, dan label field foto.
- Metadata audit tetap dikirim di `payload_snapshot.field_inspection` melalui `captured_at` dan `location` dengan format decimal degree.
- Field foto kini membuka custom evidence camera agar validator melihat timestamp dan koordinat live sebelum capture. Tombol `Kamera HP` tersedia sebagai fallback bila kamera langsung tidak didukung perangkat/WebView.

## Evidence Photo Watermark

Implementasi saat ini:

- Kamera: `@capacitor/camera` dengan `CameraDirection.Rear`.
- Live camera: `navigator.mediaDevices.getUserMedia` dengan `facingMode=environment` untuk preview kamera belakang langsung di aplikasi.
- Lokasi: `@capacitor/geolocation` dengan high accuracy dan timeout terbatas agar tidak menggantung terlalu lama.
- Pemrosesan gambar: canvas browser/WebView, resize maksimal 1600px, output JPEG quality 0.85.
- Jika lokasi gagal atau permission lokasi belum aktif, foto tetap bisa dipakai tetapi watermark menampilkan `Lokasi tidak tersedia`.
- Android permission yang diperlukan:
  - `android.permission.CAMERA`
  - `android.permission.ACCESS_FINE_LOCATION`
  - `android.permission.ACCESS_COARSE_LOCATION`

Checklist:

- [x] Tambahkan dependency `@capacitor/geolocation`.
- [x] Tambahkan permission lokasi Android.
- [x] Onboarding meminta permission kamera dan lokasi.
- [x] Foto evidence memakai kamera belakang.
- [x] Custom evidence camera menampilkan timestamp dan koordinat live sebelum foto diambil.
- [x] Fallback `Kamera HP` tersedia dari screen evidence camera dengan pesan yang mudah dipahami user lapangan.
- [x] Timestamp dan koordinat decimal degree tertanam langsung di foto.
- [x] Metadata `captured_at` dan `location` ikut ke payload submit.
- [ ] UAT perangkat fisik untuk akurasi GPS indoor/outdoor.
- [ ] Evaluasi ukuran file upload setelah watermark di perangkat lapangan.

Pengembangan berikutnya jika ingin mengikuti contoh geotag camera lengkap:

- Reverse geocoding untuk alamat otomatis. Dibutuhkan API/provider, contoh Google Maps Geocoding API, Mapbox, atau Nominatim self-hosted. Hindari hard dependency ke provider gratis publik untuk produksi karena rate limit dan terms bisa berubah.
- Mini map/static map di watermark. Dibutuhkan provider static map dan API key. Perlu memperhatikan atribusi provider, cache policy, biaya request, serta fallback ketika offline.
- Watermark template per customer/project. Dibutuhkan standar desain: posisi overlay, ukuran font, informasi wajib, dan apakah boleh menutupi area foto.
- Offline queue. Jika validasi dilakukan di area sinyal buruk, simpan foto hasil watermark di storage native lalu upload saat koneksi stabil.
- Server-side validation. Backend dapat memeriksa metadata `captured_at`, `latitude`, `longitude`, dan jarak terhadap koordinat ODP agar approval punya indikator anomali lokasi.

## Dampak Web Frontend

Saat mobile app sudah siap:

- Web frontend tidak lagi menjadi tempat utama validator mengisi form validasi.
- Halaman field validation web bisa:
  - redirect ke info "Gunakan Syntrix Mobile App", atau
  - tetap tersedia hanya untuk development/admin, tergantung keputusan.
- Adminregion dan superadmin tetap memakai web untuk review request.
- Detail ODP web tetap menampilkan histori, evidence, dan status hasil validasi.

Checklist:

- [ ] Tentukan kapan web field validation dikunci.
- [ ] Tambahkan guard role/device jika perlu.
- [ ] Tampilkan pesan jelas untuk validator yang membuka web browser.
- [ ] Pastikan deep link/QR bisa diarahkan ke mobile app bila memungkinkan.

## Dampak Backend

Kemungkinan besar backend tidak perlu perubahan besar pada tahap pertama.

Yang perlu diverifikasi:

- Endpoint login dan `me`.
- Endpoint list region scope user.
- Endpoint list POP dengan region scope.
- Endpoint list ODP/devices dengan filter `device_type_key=ODP`.
- Endpoint detail ODP.
- Endpoint validation history/request active bila dibutuhkan detail awal.
- Upload attachment untuk fase form validasi.

Checklist:

- [x] Verifikasi endpoint auth.
- [x] Verifikasi bearer token dari mobile diterima backend.
- [x] Verifikasi CORS jika native app langsung hit backend.
- [x] Verifikasi proxy local tetap berjalan untuk web dev.
- [x] Verifikasi role validator tidak bisa melihat data di luar scope.
- [x] Verifikasi endpoint ODP list cepat untuk mobile.

## Checklist UAT Tahap Pertama

- [x] Validator bisa login memakai akun existing.
- [x] Superadmin/adminregion tidak bisa masuk mobile app.
- [x] Session tetap aktif setelah app dibuka ulang.
- [x] Logout membersihkan session.
- [x] Token expired mengembalikan user ke login.
- [x] Dashboard menampilkan region scope validator.
- [x] List POP sesuai region validator.
- [x] List ODP hanya menampilkan ODP sesuai scope.
- [x] Filter POP pada list ODP berjalan.
- [x] Detail ODP read-only bisa dibuka.
- [x] Scan QR masih bisa membuka/mengisi target ODP bila data ditemukan.
- [x] Build web mobile app lolos.
- [x] Capacitor sync Android berhasil.
- [x] APK debug Android berhasil dibuild.

## Urutan Implementasi Disarankan

1. Rapikan konfigurasi env dan API client.
2. Integrasikan login backend real.
3. Tambahkan persistent session dengan Capacitor Preferences.
4. Tambahkan role guard validator.
5. Buat dashboard validator awal.
6. Integrasikan list POP dan ODP.
7. Buat detail ODP read-only.
8. Baru mulai migrasi multi-step form validasi.

## Catatan Teknis Awal

- Project saat ini memakai `html5-qrcode` untuk scanner.
- Dependency `@capacitor-community/barcode-scanner` sudah tidak cocok dengan Capacitor 8 dan tidak dipakai oleh source.
- `server.ts` saat ini proxy ke `https://syntrix-backend.vercel.app/api/v1`.
- `src/services/api.ts` masih memakai endpoint dummy dan harus diganti.
- Source utama masih terkonsentrasi di `src/App.tsx`; saat integrasi dimulai sebaiknya mulai dipecah menjadi komponen/service yang lebih kecil.

## Catatan CORS Mobile App

Backend saat ini membaca whitelist origin dari `CORS_ORIGINS`. Untuk local web preview mobile app yang masih memakai proxy `/api/proxy`, browser hanya mengakses `http://localhost:3000`, sehingga origin backend tidak langsung terkena CORS.

Saat mobile app native langsung memakai `VITE_API_BASE_URL=https://syntrix-backend.vercel.app/api/v1`, WebView Capacitor dapat mengirim origin seperti `http://localhost`, `https://localhost`, atau `capacitor://localhost`. Origin tersebut perlu masuk ke `CORS_ORIGINS` backend.

Rekomendasi baseline:

```env
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://localhost,https://localhost,capacitor://localhost
```

Jika mobile app nanti dipublish sebagai web/PWA di domain sendiri, tambahkan domain tersebut juga, misalnya:

```env
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://localhost,https://localhost,capacitor://localhost,https://syntrix-mobile.vercel.app
```
