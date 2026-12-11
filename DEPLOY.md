# Panduan Deploy Production — KG2 Esports (`esport.smkkg2.sch.id`)

---

## OPSI A (DIREKOMENDASIKAN): Server Lokal Linux Sekolah + Hostinger + Cloudflare Tunnel
Setup paling cepat untuk acara live di sekolah:
- **OBS di PC Studio** buka lewat LAN (`http://<IP-SERVER-LINUX>:3000/overlay`) → **0ms latency**, kebal gangguan internet!
- **HP Kamera & Laptop Caster** buka lewat **`https://esport.smkkg2.sch.id/cam/...`** → **HTTPS valid otomatis** (tanpa warning sertifikat merah) + WebRTC otomatis mengambil jalur **LAN lokal P2P (~15–30ms)** selama satu Wi-Fi/jaringan sekolah!
- **Penonton Luar Sekolah** buka **`https://esport.smkkg2.sch.id`** → 95% gambar hero, logo, JS, dan CSS di-cache di **Cloudflare Edge Jakarta** (hemat bandwidth sekolah + anti-DDoS gratis + tanpa IP Public/port forwarding!).

### Langkah 1: Hubungkan Domain Hostinger ke Cloudflare
1. Login ke [Cloudflare Dashboard](https://dash.cloudflare.com) → **Add a Site** → masukkan domain utama (`smkkg2.sch.id`) → pilih paket **Free**.
2. Cloudflare akan memberikan **2 Nameserver** (contoh: `ada.ns.cloudflare.com` & `bob.ns.cloudflare.com`).
3. Login ke **Hostinger hPanel** → **Domains** → `smkkg2.sch.id` → **DNS / Nameservers** → **Change Nameservers** → masukkan 2 Nameserver Cloudflare tersebut.
4. Di Cloudflare Dashboard → **Network** → pastikan **WebSockets = ON** dan **Brotli = ON**.

### Langkah 2: Jalankan Auto-Setup di Linux Server Sekolah (Ubuntu / Debian / Proxmox)
```bash
curl -fsSL https://raw.githubusercontent.com/xfru/mlbb-draftpick/main/deploy/setup-cloudflare-linux.sh | bash
```
*(Atau jika sudah clone repo, jalankan `bash deploy/setup-cloudflare-linux.sh`.)*

### Langkah 3: Pasang Cloudflare Tunnel (`esport.smkkg2.sch.id`)
1. Buka **Cloudflare Zero Trust** → **Networks** → **Tunnels** → **Create a Tunnel** → pilih **Cloudflared** → beri nama `kg2-esports`.
2. Copy perintah **Install connector (Debian/Ubuntu)** dari Cloudflare dan jalankan di terminal Linux server sekolah:
   ```bash
   sudo cloudflared service install <TOKEN_TUNNEL_ANDA>
   ```
3. Masuk tab **Public Hostname** → **Add a public hostname**:
   - **Subdomain:** `esport`
   - **Domain:** `smkkg2.sch.id`
   - **Service Type:** `HTTP`
   - **URL:** `127.0.0.1:3000`
4. Simpan! Dalam ~10 detik, **`https://esport.smkkg2.sch.id`** langsung aktif 24/7 dengan SSL HTTPS otomatis!

---

## OPSI B: Deploy ke VPS Cloud (Nginx + Certbot SSL)
Jika menggunakan VPS Cloud dengan IP Public:
```bash
git clone https://github.com/xfru/mlbb-draftpick.git /var/www/kg2-esports
cd /var/www/kg2-esports
cp .env.example .env
npm install && npm run build
pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
sudo cp deploy/nginx-esport.smkkg2.sch.id.conf /etc/nginx/sites-available/esport.smkkg2.sch.id
sudo ln -s /etc/nginx/sites-available/esport.smkkg2.sch.id /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d esport.smkkg2.sch.id
```

---

## Migrasi Database dari Laptop Lokal ke Server
1. Di laptop lokal, buka `/admin` → klik **Backup JSON** (di Tournament Manager atau Global Settings).
2. Buka `https://esport.smkkg2.sch.id/admin` → **Global Settings** → **Restore Database (.json)** → pilih file backup tadi.
3. Seluruh data turnamen, klasemen, tim, bracket, dan pengaturan OBS langsung sinkron!

## (Opsional) Kamera HP Lintas Jaringan (4G/5G ↔ Wi-Fi Sekolah)
Jika HP Kamera memakai kuota seluler (beda jaringan dari PC OBS), isi variabel `TURN_URL`, `TURN_USERNAME`, dan `TURN_CREDENTIAL` di `.env` lalu jalankan `pm2 restart kg2-esports --update-env`.
