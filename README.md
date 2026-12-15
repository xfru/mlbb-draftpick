# KG2 Esports — Multi-Game Hub & MLBB Broadcast Studio

Sistem web **Portal Esports Multi-Game**, **Manajemen Turnamen & Live Bracket**, serta **OBS Broadcast Overlay Studio Real-Time** untuk **KG2 Esports — SMK Karya Guna 2 Bekasi**.

Mendukung berbagai cabang game kompetitif (**Mobile Legends**, **Free Fire**, **PUBG Mobile**, **Valorant**, **Point Blank**, **Blood Strike**, dan **eFootball**) beserta studio siaran langsung Full-HD 1080p siap pakai untuk **OBS Studio**.

---

## Tampilan & Hasil (Screenshots)

### 1. Portal Landing Multi-Game & Live Bracket Publik

| Landing Page & Kompetisi (KIC · KIL · KSL) | Interactive Multi-Game Spotlight (7 Cabang Game) |
| :---: | :---: |
| ![Landing Hero](docs/screenshots/01-landing-hero.png) | ![Multi-Game Divisions](docs/screenshots/02-landing-divisions.png) |

**Halaman Publik Klasemen Grup & Playoff Bracket Tree** (`/t/<slug>`):

![Public Bracket](docs/screenshots/03-public-bracket.png)

---

### 2. Hasil Overlay Broadcast OBS (Native 1920×1080 Full-HD)

| KG2 Esports Showcase (`K0`) | Opening Split (`K1`) |
| :---: | :---: |
| ![KG2 Showcase](docs/screenshots/04-overlay-showcase.png) | ![Opening Split](docs/screenshots/05-overlay-opening.png) |

| Match VS Monolith — Full 5v5 Roster (`K5`) | Live Draft Pick MLBB (`K6`) |
| :---: | :---: |
| ![Match VS](docs/screenshots/06-overlay-matchvs.png) | ![Draft Pick](docs/screenshots/07-overlay-draft.png) |

| In-Game HUD Header + Auto-OCR (`K11`) | Match Schedule (`K4`) |
| :---: | :---: |
| ![In-Game HUD](docs/screenshots/08-overlay-ingame.png) | ![Match Schedule](docs/screenshots/09-overlay-schedule.png) |

| MVP Match + Transisi Lorong Waktu (`K16`) | Paket Grand Final + Roster (`GF1–GF5`) |
| :---: | :---: |
| ![MVP Match](docs/screenshots/10-overlay-mvp.png) | ![Grand Final](docs/screenshots/11-overlay-grandfinal.png) |

---

## Fitur Utama

### Portal & Manajemen Turnamen
- **Multi-Game Esports Hub:** Menampilkan 7 divisi resmi (**Mobile Legends**, **Free Fire**, **PUBG Mobile**, **Valorant**, **Point Blank**, **Blood Strike**, **eFootball**) dengan Spotlight Stage interaktif & filter turnamen per game.
- **3 Tingkat Kompetisi:** KIC (*KG2 Clash Internal Cup*), KIL (*KG2 Clash Internal League*), dan KSL (*KG2 Clash Showdown League*).
- **Live Bracket & Klasemen Real-Time:** Fase grup otomatis, kualifikasi runner-up, hingga Upper/Lower Bracket & Grand Final lengkap dengan diagram pohon playoff SVG.
- **Sinkronisasi Excel (`.xlsx`):** Download template, import/export data tim, roster 5 pemain, dan role lane (`EXP`, `Jungle`, `Mid`, `Gold`, `Roam`) secara otomatis.

### Broadcast Overlay & OBS Studio

Untuk menayangkan beberapa pertandingan sekaligus, buka **Turnamen → Kelola Bagan → pertandingan → Live Studio**. Setiap pertandingan memiliki state draft, skor, scene, popup, dan pengaturan overlay sendiri. Salin URL OBS dari Studio pertandingan tersebut; URL memuat `tournamentId` dan `matchId`, misalnya `/overlay?tournamentId=...&matchId=...`. Gunakan URL berbeda pada tiap OBS. Data sesi disimpan di `data/live-sessions/` dan skor tetap tersinkron ke match pada bagan turnamen.

Kamera tim dan share gameplay memakai slot terpisah untuk setiap match. Buka menu kamera di Live Studio, lalu gunakan tombol **QR** untuk memindai URL kamera HTTPS dari HP. Link caster/venue cukup memuat ID turnamen, sedangkan link kamera tim tetap memuat ID match. Share Screen browser memerlukan HTTPS atau localhost.

Untuk memakai tampilan yang sama pada match berikutnya, klik **Simpan Profil** di Live Studio. Match baru dalam turnamen itu otomatis mengambil tema, scene layout, audio, dan konfigurasi kamera; match yang sudah pernah dibuka dapat memakai **Terapkan Profil**. Skor, draft, dan scene yang sedang tayang tidak tersalin. Kamera caster, penonton, jeda, dan latar draft terhubung pada level turnamen, sehingga tetap terdeteksi saat pindah match tanpa scan QR ulang. Kamera tim dan share gameplay tetap khusus per match agar dua pertandingan serentak tidak tertukar.
- **15+ Scene Overlay 1080p:** KG2 Showcase, Opening Split, Countdown + Video/YouTube Auto-Loop, LIVE NOW, Match Schedule, Match VS, Draft Pick, Lineup Blue/Red/Full Team, In-Game HUD Header, Break Score, Caster Full/Dual, Kamera Penonton, Technical Pause, BRB, Match Winner, MVP Match, dan Paket Khusus Grand Final (`GF1–GF5`).
- **5+1 Template Transisi Stinger:** *Dual Gate*, *Diagonal Wipe*, *Vertical Slam*, *Prism Bars*, *Glitch Flash*, plus transisi khusus **Time-Tunnel (Lorong Waktu)** untuk MVP. Mendukung multi-pilihan acak dan transisi otomatis saat ganti kamera.
- **Aset Hero HD & 4K:** Seluruh 133 hero portrait di-upgrade ke HD (`500×500+`) dan splash art latar utama menggunakan resolusi Full-HD / 4K.
- **In-Game Auto-OCR MLBB:** Membaca skor kill, gold, turret, turtle, dan lord secara otomatis dari capture layar gameplay untuk header in-game.

### Multi-Kamera LAN (WebRTC) & Audio Hub
- **Kamera HP/Laptop via WiFi (HTTPS):** Mendukung kamera *Caster 1*, *Caster 2*, *Caster Full*, *Blue Team*, *Red Team*, dan *Penonton* langsung lewat browser HP tanpa aplikasi tambahan.
- **Sistem Lock Kamera:** Mencegah kamera terputus tidak sengaja saat siaran berlangsung.
- **Audio Master Terintegrasi:** Kontrol mute/unmute & tes suara per kamera; audio kamera otomatis berhenti saat pindah ke scene yang tidak menampilkan kamera tersebut.

### Keamanan Operator & Server
- **Akses Admin Tersembunyi & Terproteksi:** Tidak ada tombol Admin di halaman Landing publik; seluruh endpoint admin REST & Socket.IO wajib autentikasi token.
- **Proteksi PIN & Anti Brute-Force:** Verifikasi PIN *constant-time*, lockout IP otomatis saat salah PIN berulang, dan sesi login persisten sampai operator menekan Logout.
- **Security Headers & Proteksi Upload:** Memblokir upload `.svg` (anti-XSS), `Content-Security-Policy` sandbox di `/uploads`, `Cache-Control: no-store` di endpoint autentikasi, serta `robots.txt` untuk melindungi halaman internal.

---

## Cara Instalasi & Menjalankan

Untuk aplikasi Windows satu jendela dan cara membuat installer, lihat [panduan desktop](DESKTOP.md).

### Prasyarat
- **Node.js** versi 18 atau lebih baru (`node -v`).

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/xfru/mlbb-draftpick.git
cd mlbb-draftpick
npm install
```

### 2. Build Frontend & Jalankan Server
```bash
npm run build
node server/index.js
```
> **Cara Cepat di Windows:** Klik dua kali file `start-draftpick.bat` untuk langsung menjalankan server.

---

## Panduan Penggunaan

### Akses URL Utama
| Fungsi | URL | Keterangan |
| :--- | :--- | :--- |
| **Landing Page Publik** | `http://localhost:3000/` | Halaman utama multi-game & link bracket |
| **Live Bracket Publik** | `http://localhost:3000/t/<slug>` | Klasemen grup & bagan playoff real-time |
| **Panel Operator (Admin)** | `http://localhost:3000/admin` | Stream Deck, Draft Pick, Turnamen, Kamera & Audio |
| **OBS Browser Source** | `http://localhost:3000/overlay` | Sumber overlay transparan Full-HD untuk OBS |
| **Kamera HP (LAN HTTPS)** | `https://<IP-PC>:3443/cam/<slot>` | Kirim video + audio dari HP di WiFi yang sama |

### Setup di OBS Studio
1. Tambahkan Source baru: **Browser** (`Browser Source`).
2. Masukkan **URL**: `http://localhost:3000/overlay`
3. Atur **Width**: `1920` dan **Height**: `1080`.
4. Centang **Control audio via OBS** agar suara stinger & kamera WebRTC masuk ke Audio Mixer OBS.
5. Gunakan **Custom CSS** default OBS agar area transparan di Draft Pick & In-Game HUD menyatu mulus dengan gameplay/kamera.

### Alur Siaran Operator (`/admin`)
1. **Login Admin:** Masuk menggunakan PIN operator (bisa diubah kapan saja di menu *Pengaturan* — minimal 4 karakter).
2. **Siapkan Data Turnamen:** Buat/pilih turnamen di **Tournament Hub**, import tim via **Excel Sync**, atau atur langsung tim Blue & Red.
3. **Hubungkan Kamera (Opsional):** Buka tab **Kamera & Audio**, scan QR / salin link HTTPS di HP pada WiFi yang sama, lalu aktifkan **Lock** agar koneksi stabil.
4. **Kontrol Live via Stream Deck:** Klik tombol scene (`K0`–`K18` / `GF1`–`GF5`) untuk memicu transisi stinger otomatis di OBS secara real-time.

---

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js, Express, Socket.IO, HTTPS Self-Signed LAN Server
- **Media & Utility:** WebRTC (Multi-Camera + Audio), Tesseract.js (Auto-OCR MLBB), SheetJS / XLSX (Excel Sync)

---

**KG2 Esports — SMK Karya Guna 2 Bekasi**
