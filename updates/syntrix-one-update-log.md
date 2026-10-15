# Syntrix-One Update Log

## Current Release

- App: Syntrix-One
- Version: 2.4.0-build.77
- Android package: `io.syntrixone.app`
- Platform focus: Android validator app
- Update date: 29 Mei 2026
- Detail log: [syntrix-one-2.4.0-build.77.md](./syntrix-one-2.4.0-build.77.md)

## Release Summary

Syntrix-One versi saat ini difokuskan sebagai aplikasi khusus validator dengan alur kerja QR-first. Validator diarahkan melakukan validasi hanya melalui scan QR di aplikasi, sehingga akses browser tidak lagi menjadi jalur validasi utama.

## Highlights

- QR-first validation flow untuk membuka form validasi device.
- Guard region agar validator hanya bisa memvalidasi device sesuai scope region.
- Form validasi multi-step untuk identitas, foto awal, kondisi, port, dan review.
- Evidence photo dengan timestamp, koordinat decimal degree, akurasi lokasi, ODP, POP, dan label foto.
- Login persisten dengan auto logout setelah 7 hari idle.
- Push notification FCM untuk task validasi dan reminder region terkait.
- Dashboard validator dengan scope summary, queue validasi, recent validation, dan progress region.
- Detail device dengan gallery evidence, history validasi, dan informasi aset utama.
- Theme mode light, dark, dan system.
- Locale bahasa Inggris dan Indonesia.

## Version Sources

Versi app disinkronkan di beberapa file berikut:

- `package.json`
- `package-lock.json`
- `android/app/build.gradle`
- `android/app/src/main/res/xml/config.xml`
- `src/components/about-view.tsx`
- `updates/syntrix-one-2.4.0-build.77.md`

## Release Checklist

- [ ] Update `package.json` dan `package-lock.json`.
- [ ] Update Android `versionCode` dan `versionName`.
- [ ] Update About screen.
- [ ] Update file log versi spesifik.
- [ ] Jalankan `npm run lint`.
- [ ] Jalankan `npm run build`.
- [ ] Jalankan `npx cap sync android` jika ada perubahan web build/native config.
- [ ] Build APK/AAB Android.
- [ ] Install dan uji di emulator.
- [ ] Install dan uji di device fisik.

## Notes

File ini dipakai sebagai update log utama. Untuk detail perubahan tiap versi, buat file terpisah dengan format:

```text
syntrix-one-{version}.md
```
