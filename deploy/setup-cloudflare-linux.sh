#!/usr/bin/env bash
# ==============================================================================
# KG2 Esports — Auto Setup Linux Server (Ubuntu/Debian/Proxmox)
# Menjalankan Node.js + PM2 + Cloudflare Tunnel (esport.smkkg2.sch.id)
# ==============================================================================
set -e

APP_DIR="/var/www/kg2-esports"
REPO_URL="https://github.com/xfru/mlbb-draftpick.git"

echo "==> [1/5] Memeriksa Node.js 20+ & PM2..."
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
if ! command -v pm2 >/dev/null 2>&1; then
  sudo npm install -g pm2
fi

echo "==> [2/5] Clone / Update repository KG2 Esports..."
sudo mkdir -p "$APP_DIR"
sudo chown -R "$USER:$USER" "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR" && git pull origin main
else
  git clone "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
fi

echo "==> [3/5] Install dependencies & Build production bundle..."
npm install
npm run build

echo "==> [4/5] Menjalankan server permanen dengan PM2..."
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save
pm2 startup | tail -n 1 || true

echo "==> [5/5] Memasang Cloudflare Tunnel (cloudflared)..."
if ! command -v cloudflared >/dev/null 2>&1; then
  curl -L --output /tmp/cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
  sudo dpkg -i /tmp/cloudflared.deb
  rm -f /tmp/cloudflared.deb
fi

echo ""
echo "=================================================================="
echo "  SELESAI! Server KG2 Esports aktif di http://127.0.0.1:3000"
echo "  Langkah terakhir (hubungkan ke esport.smkkg2.sch.id):"
echo "  1. Buka Cloudflare Zero Trust -> Networks -> Tunnels -> Create"
echo "  2. Salin perintah: sudo cloudflared service install <TOKEN_ANDA>"
echo "  3. Di Public Hostname, arahkan esport.smkkg2.sch.id -> http://127.0.0.1:3000"
echo "=================================================================="
