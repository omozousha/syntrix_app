# FCM Setup Preparation - Syntrix-One

Dokumen ini menjadi checklist persiapan sebelum implementasi Firebase Cloud Messaging (FCM) untuk Syntrix-One mobile validator app.

## Tujuan

- Mengirim push notification real-time ke validator saat ada task validasi baru.
- Memberi tahu validator saat request validasi di-approve atau di-reject oleh adminregion dan superadmin.
- Membuka screen terkait saat notification di-tap.
- Menyimpan notification inbox di backend agar riwayat tetap tersedia walau panel Android dibersihkan.

## Event Notification

- [ ] Device baru disetujui superadmin dan menjadi task baru untuk validator region terkait.
- [ ] Request validasi disetujui adminregion.
- [ ] Request validasi ditolak adminregion.
- [ ] Request validasi disetujui superadmin.
- [ ] Request validasi ditolak superadmin.
- [ ] Task validasi baru masuk queue validator.

## Firebase Console Setup

1. Buka Firebase Console.
2. Buat project baru, misalnya `syntrix-one`.
3. Tambahkan Android app.
4. Gunakan package name:

```text
io.syntrixone.app
```

5. Isi app nickname, misalnya:

```text
Syntrix-One Android
```

6. Download file:

```text
google-services.json
```

7. Simpan sementara file tersebut di luar git sampai implementasi dilakukan.

## Android App Preparation

Target file yang nanti perlu disesuaikan:

- `capacitor.config.ts`
- `android/app/google-services.json`
- `android/build.gradle`
- `android/app/build.gradle`
- `android/app/src/main/AndroidManifest.xml`

Checklist:

- [ ] Pastikan `appId` tetap `io.syntrixone.app`.
- [ ] Tambahkan `google-services.json` ke `android/app/google-services.json`.
- [ ] Tambahkan Google Services Gradle plugin.
- [ ] Tambahkan Firebase Messaging dependency atau Capacitor Push Notifications plugin.
- [ ] Tambahkan permission notification untuk Android 13+.
- [ ] Buat notification channel high importance untuk heads-up notification.
- [ ] Set lock screen visibility agar notification bisa tampil di layar kunci.

## Recommended Mobile Plugin

Gunakan plugin Capacitor resmi:

```bash
npm install @capacitor/push-notifications
npx cap sync android
```

Alasan:

- Cocok dengan Capacitor app.
- Mendukung FCM token registration.
- Mendukung handler notification foreground/background.
- Lebih ringan dibanding membuat bridge native dari nol.

## Backend Preparation

Backend perlu menyimpan token FCM per user/device.

### Environment

Tambahkan env backend:

```text
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
FCM_ENABLED=true
```

Catatan:

- `FIREBASE_PRIVATE_KEY` harus disimpan aman di deployment environment.
- Jangan commit service account JSON ke repository.
- Jika private key multiline bermasalah di Vercel/env, simpan dengan escape `\n` dan normalisasi di backend.

### Database

Rencana tabel:

```sql
user_push_tokens
```

Kolom yang disarankan:

- `id`
- `user_id`
- `token`
- `platform`
- `device_id`
- `app_version`
- `is_active`
- `last_seen_at`
- `created_at`
- `updated_at`
- `revoked_at`

### Endpoint

Endpoint minimal:

```text
POST   /me/push-tokens
DELETE /me/push-tokens/:token
GET    /me/notifications
POST   /me/notifications/:id/read
```

Payload register token:

```json
{
  "token": "fcm_registration_token",
  "platform": "android",
  "device_id": "device_identifier",
  "app_version": "2.4.0"
}
```

## Notification Payload Standard

Gunakan payload yang kecil dan route-aware.

```json
{
  "notification": {
    "title": "Task Validasi Baru",
    "body": "ODP baru tersedia untuk divalidasi di POP KANDANGHAUR."
  },
  "data": {
    "type": "validation_task_created",
    "entity_type": "device",
    "entity_id": "device_uuid",
    "request_id": "request_uuid",
    "region_id": "region_uuid",
    "pop_id": "pop_uuid",
    "route": "validation_detail"
  }
}
```

Tipe event awal:

- `validation_task_created`
- `validation_request_approved_adminregion`
- `validation_request_rejected_adminregion`
- `validation_request_approved_superadmin`
- `validation_request_rejected_superadmin`

## App Behavior

Saat app aktif:

- [ ] Terima push notification foreground.
- [ ] Tampilkan in-app toast/dialog ringkas.
- [ ] Simpan notification ke local state setelah sync dari backend.
- [ ] Refresh queue validasi jika event berkaitan dengan task.

Saat app background/terminated:

- [ ] Notification tampil di Android notification panel.
- [ ] Tap notification membuka Syntrix-One.
- [ ] App membaca `data.route`.
- [ ] App membuka screen sesuai event.

Routing awal:

- `validation_task_created` -> detail ODP atau form validasi setelah scan QR tetap menjadi SOP utama.
- `validation_request_rejected_adminregion` -> detail request/status validation.
- `validation_request_approved_adminregion` -> detail request/status validation.
- `validation_request_rejected_superadmin` -> detail request/status validation.
- `validation_request_approved_superadmin` -> detail request/status validation.

Catatan SOP:

- Form validasi tetap hanya boleh dibuka lewat QR scan.
- Notification task baru hanya memberi tahu dan membuka detail asset/task, bukan bypass SOP scan QR.

## Android Notification Quality

Untuk heads-up notification:

- [ ] Channel importance: high.
- [ ] Notification priority: high.
- [ ] Sound enabled.
- [ ] Vibration enabled.
- [ ] App notification permission granted.

Untuk lock screen:

- [ ] Visibility: public.
- [ ] Jangan tampilkan data sensitif seperti token, alamat lengkap, atau catatan reject detail di lock screen.
- [ ] Body cukup ringkas: nama device, POP, dan status.

## Testing Checklist

Firebase:

- [ ] Firebase project sudah dibuat.
- [ ] Android app package name benar: `io.syntrixone.app`.
- [ ] `google-services.json` tersedia.
- [ ] Test message dari Firebase Console diterima di emulator/device.

Mobile app:

- [ ] Permission notification muncul di Android 13+.
- [ ] FCM token berhasil didapat.
- [ ] Token berhasil dikirim ke backend.
- [ ] Token diperbarui saat refresh token terjadi.
- [ ] Logout menonaktifkan token.
- [ ] Tap notification membuka screen yang tepat.

Backend:

- [ ] Endpoint register token berhasil.
- [ ] Token tersimpan per user.
- [ ] Event approval device mengirim push ke validator region terkait.
- [ ] Event approve/reject adminregion mengirim push ke validator terkait.
- [ ] Event approve/reject superadmin mengirim push ke validator/adminregion terkait sesuai workflow.
- [ ] Notification inbox mencatat event yang sama.

## Security Notes

- Jangan simpan Firebase service account di repo.
- Token FCM bukan password, tetapi tetap jangan expose di log publik.
- Kirim notification hanya ke role dan region yang berhak.
- Validasi ownership token berdasarkan session user.
- Saat user logout, revoke token dari backend.

## Implementation Order

- [ ] Tambah plugin push notifications di app.
- [ ] Tambah Firebase Android config.
- [ ] Tambah permission dan notification channel Android.
- [ ] Implement token registration di app setelah login.
- [ ] Implement unregister token saat logout.
- [ ] Tambah migration backend `user_push_tokens`.
- [ ] Tambah endpoint token registration.
- [ ] Tambah Firebase Admin SDK di backend.
- [ ] Tambah notification service backend.
- [ ] Hubungkan event approval workflow ke notification service.
- [ ] Tambah notification inbox endpoint.
- [ ] UAT end-to-end di emulator dan real Android device.

## Open Questions

- Apakah notification task baru hanya untuk validator region terkait, atau semua validator di region tersebut?
- Apakah adminregion juga perlu menerima notification saat validator submit validasi baru?
- Apakah superadmin perlu notification saat adminregion approve request?
- Apakah notification body boleh menampilkan nama ODP/POP di lock screen?
- Apakah iOS akan disiapkan di fase yang sama atau Android dulu?
