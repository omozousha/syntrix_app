# Syntrix-One Update Log

## Version

- App: Syntrix-One
- Version: 2.4.0-build.77
- Platform focus: Android validator app
- Update date: 25 Mei 2026

## Ringkasan

Update versi ini mematangkan Syntrix-One sebagai aplikasi khusus validator dengan alur QR-first, tampilan mobile yang lebih konsisten, dukungan push notification, dan form validasi lapangan yang lebih siap dipakai untuk durasi kerja panjang di lokasi.

## Perubahan Utama

- Menetapkan flow validasi hanya melalui scan QR dari bottom navigation.
- Menambahkan screen khusus ketika validator scan QR device di luar region aksesnya.
- Menyempurnakan form validasi multi-step: Identitas, Foto Awal, Kondisi, Port, dan Review.
- Memisahkan nama ODP lama dan nama ODP baru. Nama ODP lama bersifat read-only, sedangkan nama ODP baru optional.
- Membuat field redaman tidak wajib diisi, tetapi tetap divalidasi sebagai angka jika diisi.
- Menambahkan bukti foto dengan watermark tertanam: timestamp, koordinat decimal degree, akurasi lokasi, ODP, POP, dan label foto.
- Menambahkan preview foto evidence di form validasi.
- Menambahkan custom camera flow agar informasi lokasi terlihat sebelum foto diambil.
- Menambahkan permission onboarding untuk kamera, lokasi, notifikasi, dan akses Do Not Disturb.
- Menambahkan dukungan push notification FCM, notification channel, badge, inbox, dan foreground notification.
- Menambahkan sesi login persisten dengan auto logout jika idle 7 hari.
- Menambahkan dark mode, light mode, dan mode mengikuti sistem.
- Menambahkan locale bahasa Inggris dan Indonesia.
- Menambahkan profile editor untuk nama dan avatar.
- Menambahkan UI Modern Minimalist Validator untuk dashboard, asset, detail device, settings, profile, about, dan onboarding.
- Menambahkan regional progress chart dengan legend collapsible.
- Menambahkan dashboard queue validasi dan validasi terakhir yang lebih compact, dengan search dan pagination.
- Menambahkan detail ODP yang lebih lengkap: installation date, port summary, POP, region, address, longitude, latitude, dan validation history.
- Menampilkan nama validator pada validation history jika data tersedia dari backend.
- Menambahkan gallery di detail device dengan thumbnail, lazy loading, caching ringan, dan viewer next/previous.
- Menambahkan opsi save gambar ke downloads dari gallery.
- Menambahkan loader reusable untuk screen yang memuat data.
- Menambahkan reusable toast yang bisa auto-dismiss.
- Menambahkan dukungan tombol back Android, swipe gesture, dan exit dengan back dua kali.

## Push Notification

- App melakukan registrasi FCM token ke backend setelah login.
- Notifikasi task validasi dikirim berdasarkan region device.
- Notifikasi device CUSTOMER dan ONT dikecualikan dari task validasi.
- Notifikasi menampilkan nama device jika tersedia, bukan hanya device id.
- Channel notifikasi memakai Syntrix Alerts untuk update validasi penting.

## Asset dan Detail Device

- List POP dibuat sebagai entry utama.
- Setelah POP dipilih, app menampilkan screen list device di POP terkait.
- Card device dibuat compact agar konsisten di layar kecil.
- Detail device disesuaikan dengan informasi utama dari Syntrix web.
- Gallery mulai menampung hasil validasi jika attachment tersedia dari backend.

## Catatan Teknis

- Package Android: `io.syntrixone.app`
- App name: `Syntrix-One`
- Capacitor memakai plugin kamera, geolocation, push notifications, local notifications, preferences, network, app, dan device.
- Data fetching memakai TanStack Query untuk caching dan refresh yang lebih ringan.
- Motion menggunakan properti yang lebih ramah WebView seperti transform dan opacity.
- App folder saat ini belum menjadi git repository, jadi update ini perlu ikut dibackup atau dimasukkan ke repo saat source control mobile disiapkan.

## Checklist Uji

- [ ] Login validator berhasil.
- [ ] Akun yang belum verifikasi email ditolak dengan pesan yang jelas.
- [ ] Onboarding permission berjalan sampai selesai.
- [ ] Scan QR device region sendiri langsung membuka form validasi.
- [ ] Scan QR device luar region membuka screen penolakan region.
- [ ] Form validasi bisa submit tanpa redaman.
- [ ] Foto evidence memiliki watermark timestamp dan koordinat.
- [ ] Push notification muncul di status bar untuk task region terkait.
- [ ] Notification inbox dan badge app ikut update.
- [ ] Detail ODP menampilkan installation date.
- [ ] Validation history menampilkan nama validator jika tersedia.
- [ ] Dark, light, dan system theme tampil konsisten.

