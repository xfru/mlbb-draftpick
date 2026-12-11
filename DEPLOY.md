# Panduan Deploy Production — KG2 Esports (`esport.smkkg2.sch.id`)

## 1. Persiapan Server (VPS Ubuntu / Debian)
Pastikan Node.js 20+, PM2, dan Nginx sudah terpasang:
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx certbot python3-certbot-nginx
sudo npm install -g pm2
```

## 2. Clone & Build Aplikasi
```bash
git clone https://github.com/xfru/mlbb-draftpick.git /var/www/kg2-esports
cd /var/www/kg2-esports
cp .env.example .env
npm install
npm run build
```

## 3. Jalankan Permanen dengan PM2
```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

## 4. Aktifkan Domain & SSL HTTPS (Wajib untuk Kamera HP WebRTC)
```bash
sudo cp deploy/nginx-esport.smkkg2.sch.id.conf /etc/nginx/sites-available/esport.smkkg2.sch.id
sudo ln -s /etc/nginx/sites-available/esport.smkkg2.sch.id /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d esport.smkkg2.sch.id
```

## 5. Pindahkan Database dari Laptop Lokal ke Server
1. Di laptop lokal, buka `/admin` → klik **Backup JSON** (di Tournament Manager atau Global Settings).
2. Buka `https://esport.smkkg2.sch.id/admin` → masuk **Global Settings** → klik **Restore Database (.json)** dan pilih file backup tadi.
3. Seluruh data turnamen, klasemen, tim, bracket, dan pengaturan OBS langsung sinkron!

## 6. (Opsional) Kamera HP Lintas Jaringan (4G/5G ↔ Wi-Fi Sekolah)
Isi variabel `TURN_URL`, `TURN_USERNAME`, dan `TURN_CREDENTIAL` di file `.env` lalu jalankan `pm2 restart kg2-esports --update-env`. Endpoint `/api/rtc-config` akan otomatis mendistribusikan TURN server ke semua HP Kamera dan OBS Overlay.
