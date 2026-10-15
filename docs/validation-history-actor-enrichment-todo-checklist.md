# Validation History Actor Enrichment Todo Checklist

## Tujuan

Merapihkan history validasi agar validator, adminregion, dan superadmin bisa melihat siapa yang melakukan submit, review, approve, atau reject pada setiap request validasi. Data yang tampil harus berupa nama pengguna, bukan UUID.

## Scope

- Backend: enrich response history/request dengan nama aktor.
- Syntrix-One app: tampilkan history personal validator dengan nama validator dan approver.
- Syntrix frontend: tampilkan request approval dan detail request dengan nama aktor yang jelas.
- Database: tidak menambah tabel baru jika data existing sudah cukup.

## Data Yang Dibutuhkan

- Validator submit:
  - `validation_requests.submitted_by_user_id`
  - nama/email dari `app_users`
- Adminregion review:
  - `validation_request_logs.action_type = approved_by_adminregion | rejected_by_adminregion | resubmitted_by_adminregion`
  - `validation_request_logs.actor_user_id`
  - nama/email dari `app_users`
- Superadmin review:
  - `validation_request_logs.action_type = approved_by_superadmin | rejected_by_superadmin`
  - `validation_request_logs.actor_user_id`
  - nama/email dari `app_users`
- Timestamp:
  - `validation_request_logs.created_at`
  - fallback `validation_requests.approved_at`, `rejected_at`, `updated_at`

## Backend Todo

- [x] Review response `GET /validation-requests/me/history`.
- [x] Tambahkan join ke `app_users` untuk `submitted_by_user_id`.
- [x] Tambahkan actor timeline dari `validation_request_logs` untuk setiap request history.
- [x] Normalisasi actor object:
  - `submitted_by_name`
  - `submitted_by_email`
  - `adminregion_actor_name`
  - `adminregion_actor_email`
  - `adminregion_action_at`
  - `superadmin_actor_name`
  - `superadmin_actor_email`
  - `superadmin_action_at`
  - `actor_timeline[]`
- [x] Review response list queue adminregion/superadmin agar card request tidak menampilkan UUID.
- [x] Review response `GET /validation-requests/:id/history`.
- [x] Pastikan route detail request bisa menampilkan actor name untuk audit trail.
- [x] Hindari perubahan status workflow existing.
- [ ] Verifikasi backend:
  - [x] `npm run lint` atau test backend yang tersedia.
  - [ ] Manual call endpoint history validator.
  - [ ] Manual call endpoint request queue adminregion/superadmin.

## Syntrix-One App Todo

- [x] Update type `ValidatorValidationHistoryItem` di `src/services/api.ts`.
- [x] Update `validation-history-view.tsx`:
  - [x] Tampilkan validator submitter.
  - [x] Tampilkan adminregion approver/rejector jika sudah ada.
  - [x] Tampilkan superadmin approver/rejector jika sudah ada.
  - [x] Tampilkan timestamp aksi.
  - [x] Tetap compact dan mobile-first.
- [x] Update recent tab di dashboard:
  - [x] Card recent menampilkan status approval.
  - [x] Jika ada actor approval, tampilkan nama pendek.
  - [x] Tidak menampilkan UUID.
- [x] Update detail ODP history di app:
  - [x] Tampilkan `Validator`, `Adminregion`, dan `Superadmin` dari history/timeline.
  - [x] Fallback tetap aman jika data actor belum tersedia.
- [ ] Verifikasi app:
  - [x] `npm run lint`
  - [x] `npm run build`
  - [ ] Uji history setelah validator submit.
  - [ ] Uji history setelah adminregion approve/reject.
  - [ ] Uji history setelah superadmin approve/reject.

## Syntrix Frontend Todo

- [x] Update type/interface request approval jika diperlukan.
- [x] Update halaman `validation-requests`:
  - [x] Card list menampilkan `Submitted By` sebagai nama saja.
  - [x] Detail request menampilkan actor timeline.
  - [x] Nama adminregion approver terlihat setelah tahap adminregion.
  - [x] Nama superadmin approver terlihat setelah tahap superadmin.
- [x] Update detail ODP/device:
  - [x] History validasi menampilkan nama validator.
  - [x] History approval menampilkan adminregion/superadmin actor.
  - [x] Tidak menampilkan UUID kecuali benar-benar tidak ada fallback nama/email.
- [x] Pastikan halaman validation browser tidak bisa dipakai adminregion/superadmin untuk akses form validasi.
- [ ] Verifikasi frontend:
  - [x] `npm run lint`
  - [ ] Cek role superadmin.
  - [ ] Cek role adminregion.
  - [ ] Cek fallback saat actor name belum tersedia.

## UI Rules

- Nama utama yang ditampilkan:
  - Prioritas 1: `full_name`
  - Prioritas 2: `email`
  - Prioritas 3: `user_code`
  - Prioritas 4: `-`
- UUID tidak ditampilkan di UI normal.
- Actor timeline harus ringkas:
  - `Validator submit`
  - `Adminregion approved/rejected`
  - `Superadmin approved/rejected`
- Gunakan badge/status existing, jangan membuat gaya visual baru yang berbeda dari tema.

## Acceptance Criteria

- [ ] Validator dapat melihat request yang pernah dia submit di Syntrix-One.
- [ ] History menampilkan nama validator, bukan ID.
- [ ] Jika adminregion sudah approve/reject, nama adminregion tampil.
- [ ] Jika superadmin sudah approve/reject, nama superadmin tampil.
- [ ] Syntrix frontend request page tidak lagi menampilkan actor UUID.
- [ ] Detail ODP/device tidak menampilkan data hasil validasi final sebelum approval, tetapi history request tetap bisa dibandingkan.
- [ ] Tidak ada perubahan skema besar jika tidak diperlukan.
- [x] Backend, frontend, dan app build/lint lolos.

## Catatan Implementasi

Saat ini backend sudah memiliki fondasi:

- `validation_requests.submitted_by_user_id`
- `validation_requests.approved_by_user_id`
- `validation_request_logs.actor_user_id`
- `validation_request_logs.actor_role`
- `validation_request_logs.action_type`

Karena itu implementasi utama sebaiknya berupa enrichment response API dan penyesuaian UI, bukan migrasi database baru.
