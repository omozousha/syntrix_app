# Firebase Console Campaign Tutorial

Panduan ini dipakai untuk mengirim campaign push notification Syntrix-One langsung dari Firebase Console. Fokus awal: broadcast semua device, target region, dan target device tertentu.

## Tujuan

- Mengirim pengumuman cepat tanpa membuat fitur broadcast internal terlebih dahulu.
- Menguji delivery push notification Syntrix-One dari Firebase Console.
- Menyiapkan pola campaign untuk global, region, dan device target.

## Catatan Penting

- Firebase Console Campaign cocok untuk pengumuman manual, maintenance, reminder, dan uji notifikasi.
- Campaign dari Firebase Console tidak otomatis tercatat ke `app_notifications` Syntrix backend.
- Jika perlu audit trail, inbox internal, read status, role approval, atau scope adminregion, gunakan fitur Broadcast Center internal di tahap berikutnya.
- Target region dari Firebase Console butuh Firebase Analytics user property, audience, atau FCM topic region.
- Target device spesifik paling praktis memakai FCM registration token.

## Prasyarat

- Project Firebase: `syntrix-one`.
- Android app Syntrix-One sudah terdaftar di Firebase.
- File `google-services.json` sudah ada di:

```txt
syntrix_app/android/app/google-services.json
```

- App sudah meminta permission notification di Android 13+.
- Device sudah berhasil login minimal satu kali agar app mendapatkan FCM token.
- Untuk campaign background/status bar, pastikan permission notification aktif di Android Settings.

## Tipe Target Campaign

### 1. All Users / Semua Device

Target ini mengirim ke semua user/device yang memenuhi target app Syntrix-One.

Gunakan untuk:

- Maintenance global.
- Pengumuman versi APK baru.
- Pengumuman gangguan backend.
- Reminder umum untuk semua validator.

Langkah:

1. Buka Firebase Console.
2. Pilih project `syntrix-one`.
3. Masuk ke **Messaging** atau **Cloud Messaging**.
4. Klik **Create your first campaign** atau **New campaign**.
5. Pilih **Firebase Notification messages**.
6. Isi:
   - **Notification title**: judul singkat.
   - **Notification text**: isi pesan.
   - **Notification image**: kosongkan dulu kecuali benar-benar perlu.
7. Klik **Next**.
8. Pada Target:
   - Pilih Android app Syntrix-One.
   - Pilih target semua user / all users dari app tersebut.
9. Klik **Next**.
10. Atur schedule:
   - **Now** untuk langsung kirim.
   - **Scheduled** untuk jadwal tertentu.
11. Review, lalu publish.

Contoh:

```txt
Title:
Syntrix-One Maintenance

Body:
Maintenance akan berlangsung pukul 22.00 WIB. Mohon selesaikan validasi sebelum jadwal tersebut.
```

Custom data optional:

```txt
type=announcement
priority=normal
route=notifications
```

### 2. Region Target

Target region bisa dilakukan dengan dua pendekatan.

#### Opsi A: Firebase Audience / User Property

Ini cocok jika app mengirim user property ke Firebase Analytics, misalnya:

```txt
region_id=<uuid-region>
region_name=Jawa Barat
role=validator
```

Langkah konsep:

1. App menyimpan user property saat login.
2. Firebase Analytics membentuk audience berdasarkan `region_name` atau `region_id`.
3. Firebase Campaign dikirim ke audience tersebut.

Contoh audience:

```txt
Audience name:
validator_jawa_barat

Condition:
role = validator
region_name = Jawa Barat
```

Kelebihan:

- Bisa dipakai langsung dari Firebase Console.
- Cocok untuk campaign operasional region.

Kekurangan:

- Butuh Firebase Analytics aktif.
- Audience tidak selalu real-time; ada delay proses analytics.
- Harus implement user property di app.

#### Opsi B: FCM Topic Region

Ini cocok untuk targeting cepat dan lebih teknis.

App subscribe ke topic setelah login:

```txt
syntrix-one-region-jabar
syntrix-one-region-bali
syntrix-one-validator
```

Lalu campaign dikirim ke topic.

Contoh topic:

```txt
syntrix-one-region-jabar
```

Custom data:

```txt
type=regional_announcement
region=jabar
route=notifications
```

Kelebihan:

- Lebih langsung untuk segment region.
- Cocok jika backend/app sudah punya logic subscribe/unsubscribe topic.

Kekurangan:

- Perlu implementasi topic subscription di app atau backend.
- Harus disiplin membersihkan topic saat user pindah region/logout.

Rekomendasi Syntrix:

- Untuk tahap awal Firebase Console, gunakan topic region jika ingin target region yang mudah diuji.
- Untuk fitur operasional permanen, tetap gunakan Broadcast Center internal agar ada audit dan inbox.

### 3. Device Target

Target device spesifik menggunakan FCM registration token.

Gunakan untuk:

- Uji notifikasi ke satu device fisik.
- Troubleshooting device validator tertentu.
- Verifikasi background notification.

Langkah:

1. Ambil FCM token device dari app atau backend.
2. Buka Firebase Console.
3. Masuk ke **Cloud Messaging**.
4. Buat campaign baru.
5. Pada Target, pilih opsi single device / test device jika tersedia.
6. Masukkan FCM registration token.
7. Kirim test message.

Contoh message:

```txt
Title:
Test Syntrix-One

Body:
Pesan test ke device validator.
```

Custom data:

```txt
type=test
route=notifications
```

Catatan:

- FCM token bisa berubah setelah reinstall app, clear data, atau refresh token.
- Jika token invalid, app perlu login ulang atau token perlu didaftarkan ulang ke backend.
- Untuk production, jangan pakai token manual sebagai workflow utama.

## Rekomendasi Struktur Topic Syntrix-One

Jika nanti topic subscription diaktifkan, gunakan format konsisten:

```txt
syntrix-one-all
syntrix-one-validator
syntrix-one-adminregion
syntrix-one-region-jabar
syntrix-one-region-bali
syntrix-one-region-banten
```

Jika perlu gabungan role + region:

```txt
syntrix-one-validator-region-jabar
syntrix-one-validator-region-bali
```

## Template Campaign

### Maintenance Global

```txt
Target:
All users

Title:
Syntrix-One Maintenance

Body:
Maintenance akan berlangsung pukul 22.00 WIB. Mohon selesaikan validasi yang sedang berjalan.

Custom data:
type=maintenance
priority=normal
route=notifications
```

### Pengumuman Region

```txt
Target:
Topic syntrix-one-region-jabar

Title:
Update Validasi Jawa Barat

Body:
Mohon prioritaskan validasi ODP baru yang sudah masuk queue hari ini.

Custom data:
type=regional_announcement
region=jabar
priority=normal
route=notifications
```

### Update APK

```txt
Target:
All users

Title:
Update Syntrix-One Tersedia

Body:
Versi terbaru Syntrix-One sudah tersedia. Silakan update APK sebelum validasi berikutnya.

Custom data:
type=app_update
priority=high
route=app_update
force_update=false
```

### Urgent

```txt
Target:
All users atau topic region terkait

Title:
Urgent Syntrix-One

Body:
Ada instruksi operasional penting. Buka aplikasi untuk melihat detail.

Custom data:
type=urgent
priority=high
route=notifications
```

## Checklist Uji Coba

- [ ] Device sudah install APK terbaru.
- [ ] Notification permission aktif.
- [ ] Device sudah login sebagai validator.
- [ ] Device berada di background, lalu campaign dikirim.
- [ ] Notifikasi muncul di status bar.
- [ ] Notifikasi masuk saat app foreground.
- [ ] Badge/inbox app tetap sesuai jika campaign juga dikirim via backend.
- [ ] Jika DND aktif, pastikan akses DND sudah diset sesuai kebutuhan.
- [ ] Test ke emulator.
- [ ] Test ke device fisik.
- [ ] Test target all users.
- [ ] Test target satu device/token.
- [ ] Test target region setelah topic/audience tersedia.

## Risiko dan Batasan

- Campaign Console tidak otomatis punya audit trail Syntrix.
- Region targeting belum akurat tanpa topic atau analytics audience.
- Topic perlu implement subscribe/unsubscribe yang rapi.
- User segment berbasis Analytics bisa delay.
- Token device bisa berubah.
- Pesan push maksimum terbatas, jangan isi detail panjang.
- Hindari mengirim data sensitif di notification body.

## Rekomendasi Tahapan Implementasi

### Tahap 1: Manual Console

- Gunakan Firebase Console untuk all users dan single device testing.
- Pakai custom data sederhana.
- Validasi status bar, lock screen, dan background delivery.

### Tahap 2: Topic Subscription

- App subscribe ke topic global, role, dan region setelah login.
- App unsubscribe saat logout atau region berubah.
- Firebase Console bisa target region via topic.

### Tahap 3: Broadcast Center Syntrix

- Superadmin/adminregion membuat announcement dari web.
- Backend mengirim FCM dan menyimpan inbox.
- Ada audit trail, target role, target region, read status, dan acknowledgement.

## Referensi

- Firebase Cloud Messaging: https://firebase.google.com/docs/cloud-messaging
- Send messages with Firebase Console: https://firebase.google.com/docs/cloud-messaging/android/send-with-console
- Topic messaging: https://firebase.google.com/docs/cloud-messaging/send-topic-messages
