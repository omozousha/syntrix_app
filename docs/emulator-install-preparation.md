# Persiapan Install Syntrix-One di Emulator

Dokumen ini dipakai sebagai checklist singkat sebelum build dan install APK debug Syntrix-One ke Android Emulator.

## Prasyarat

- Android Studio sudah terpasang.
- Android SDK tersedia di komputer.
- AVD/emulator sudah dibuat, contoh: `Pixel_9_Pro`.
- `adb` dapat dijalankan dari terminal.
- Dependency project sudah terpasang dengan `npm install`.
- File `.env` app sudah mengarah ke backend yang benar.

## Cek Emulator

Lihat daftar emulator yang tersedia:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -list-avds
```

Jalankan emulator:

```powershell
Start-Process -FilePath "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -ArgumentList @('-avd','Pixel_9_Pro')
```

Cek apakah emulator sudah terdeteksi:

```powershell
adb devices -l
```

Status yang diharapkan:

```text
emulator-5554 device
```

Jika masih `offline`, tunggu beberapa detik lalu cek ulang. Jika belum muncul, restart ADB:

```powershell
adb kill-server
adb start-server
adb devices -l
```

## Build Web App

Jalankan dari folder `syntrix_app`:

```powershell
npm run lint
npm run build
```

Kriteria sukses:

- TypeScript check berhasil.
- Vite build berhasil.
- Folder `dist` berisi asset terbaru.

## Sync Capacitor Android

Setelah web build selesai:

```powershell
npx cap sync android
```

Kriteria sukses:

- Asset `dist` tersalin ke `android/app/src/main/assets/public`.
- Plugin Capacitor terdeteksi tanpa error.

## Build APK Debug

Jalankan dari folder `syntrix_app/android`:

```powershell
.\gradlew.bat assembleDebug
```

Output APK:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## Install ke Emulator

Jalankan dari folder mana saja:

```powershell
adb install -r "D:\Follow The Beat\Req\Syntrix\syntrix_app\android\app\build\outputs\apk\debug\app-debug.apk"
```

Kriteria sukses:

```text
Performing Streamed Install
Success
```

## Buka Aplikasi

Package app:

```text
io.syntrixone.app
```

Buka app:

```powershell
adb shell monkey -p io.syntrixone.app 1
```

## Checklist Cepat

- [ ] Emulator tersedia di daftar AVD.
- [ ] Emulator sudah menyala.
- [ ] `adb devices -l` menampilkan status `device`.
- [ ] `npm run lint` sukses.
- [ ] `npm run build` sukses.
- [ ] `npx cap sync android` sukses.
- [ ] `.\gradlew.bat assembleDebug` sukses.
- [ ] `adb install -r ...app-debug.apk` sukses.
- [ ] Syntrix-One berhasil dibuka di emulator.

## Troubleshooting

### `emulator` Tidak Dikenali

Gunakan path lengkap:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -list-avds
```

### Emulator Tidak Muncul di ADB

Restart ADB:

```powershell
adb kill-server
adb start-server
adb devices -l
```

### Device Status `offline`

- Tunggu sampai emulator selesai booting.
- Jalankan ulang `adb devices -l`.
- Jika tetap offline, restart emulator.

### Install Gagal Karena App Sedang Aktif

Tutup app dari emulator lalu install ulang:

```powershell
adb install -r "D:\Follow The Beat\Req\Syntrix\syntrix_app\android\app\build\outputs\apk\debug\app-debug.apk"
```

### Perubahan UI Tidak Muncul

Pastikan urutannya lengkap:

```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
adb install -r "D:\Follow The Beat\Req\Syntrix\syntrix_app\android\app\build\outputs\apk\debug\app-debug.apk"
```
