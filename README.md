# MLBB Draft Pick & OBS Overlay (Ala MPL Minimalis)

Sistem website operator & overlay OBS real-time untuk turnamen **Mobile Legends: Bang Bang** dengan desain simpel minimalis ala MPL dan fitur kustomisasi tema penuh.

## Cara Menjalankan

### Cara Cepat (Klik 2x di Windows)
Klik dua kali file **`start-draftpick.bat`**. Server otomatis menyala dan membuka Panel Operator di browser.

### Cara via Terminal
```powershell
npm run build
npm start
```

---

## Link Penting Saat Turnamen

1. **Panel Operator (PC Streaming)**: `http://localhost:3000/admin`
   *(Jika operator memakai laptop/tablet/HP lain di WiFi yang sama, klik tombol **Link WiFi** di pojok kanan atas halaman Operator, contoh `http://192.168.1.x:3000/admin`)*
2. **OBS Browser Source**: `http://localhost:3000/overlay`

### Setting di OBS Studio
1. Tambah source baru: **Browser** (`Browser Source`).
2. Masukkan **URL**: `http://localhost:3000/overlay`
3. Atur **Width**: `1920` dan **Height**: `1080`.
4. Selesai! Area bagian atas layar otomatis transparan sehingga bisa ditumpuk di atas kamera caster, gameplay, atau background turnamen kamu.

