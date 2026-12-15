# KG2 Broadcast Studio Desktop

Aplikasi Windows ini membuka studio dalam satu jendela Tauri. Server, Node.js, frontend, dan aset hero ikut dimasukkan ke installer. Kamera HP tetap mengakses server melalui LAN. Tombol Start/Stop siaran yang sudah ada di studio bekerja melalui OBS WebSocket; encoder langsung tanpa OBS belum tersedia.

## Menjalankan dari kode sumber

Siapkan Node.js, Rust MSVC, Microsoft C++ Build Tools dengan komponen **Desktop development with C++**, dan WebView2. Lalu jalankan:

```powershell
npm.cmd install
npm.cmd run desktop:dev
```

## Membuat installer Windows

```powershell
npm.cmd run desktop:build
```

Proses build membuat frontend, menyalin dependensi produksi dan Node.js, lalu membuat installer NSIS di `src-tauri/target/release/bundle/nsis/`. Mesin pemakai installer tidak perlu memasang Node.js atau Rust. Hanya file hero yang dilacak Git yang masuk paket; data turnamen, akun admin, sesi, dan upload lokal tidak disisipkan ke installer.

Jika PC pengembang belum memiliki toolchain Rust/C++, jalankan workflow **Desktop Windows** secara manual di GitHub Actions setelah perubahan kode dikirim ke repository. Installer akan muncul sebagai artifact workflow.

Untuk memeriksa paket server sebelum build Rust:

```powershell
npm.cmd run desktop:prepare
npm.cmd run desktop:smoke
```

## Data dan migrasi

Saat installer dijalankan, data disimpan di folder data aplikasi Windows (`%APPDATA%\id.sch.smkkg2.broadcaststudio`). Hero bawaan disalin saat pertama kali dibuka. Pembaruan aplikasi tidak menimpa data yang sudah ada.

Jika sebelumnya memakai proyek web di PC yang sama, tutup server dan aplikasi desktop, lalu salin isi folder `data` proyek lama ke folder data aplikasi tersebut. Salin juga `data/live-sessions` dan `data/uploads` agar sesi dan media tetap tersedia. Cadangkan folder tujuan sebelum menimpa berkasnya.

Jika port 3000 sudah diisi server KG2 yang berjalan, desktop menggunakannya dan tidak menutup server itu saat aplikasi keluar. Jika desktop memulai server sendiri, server ikut berhenti saat desktop ditutup.
