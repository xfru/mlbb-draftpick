/**
 * Lightweight, Zero-Dependency OBS WebSocket v5 Client (OBS Studio 28/29/30/31+)
 * Supports SHA-256 challenge/salt authentication via Web Crypto API,
 * Start/Stop Stream, Start/Stop Record, Live FPS/CPU/Drop Stats, and Scene Switching.
 */

async function sha256Base64(str) {
  const bytes = new TextEncoder().encode(str);
  const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
  const arr = new Uint8Array(hashBuf);
  let bin = '';
  for (let i = 0; i < arr.length; i++) {
    bin += String.fromCharCode(arr[i]);
  }
  return btoa(bin);
}

async function computeObsAuth(password, salt, challenge) {
  const secret = await sha256Base64(`${password}${salt}`);
  return sha256Base64(`${secret}${challenge}`);
}

export class ObsWebSocketClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.pending = new Map();
    this.reqCounter = 1;
    this.onStateChange = null;
  }

  connect(url = 'ws://127.0.0.1:4455', password = '') {
    this.disconnect();
    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (ok, val) => {
        if (settled) return;
        settled = true;
        if (ok) resolve(val);
        else reject(val);
      };

      let ws;
      try {
        ws = new WebSocket(url);
      } catch (err) {
        done(false, new Error('URL WebSocket OBS tidak valid.'));
        return;
      }
      this.ws = ws;

      const timeout = setTimeout(() => {
        if (!settled) {
          this.disconnect();
          done(false, new Error('Timeout menghubungkan ke OBS WebSocket. Pastikan OBS terbuka & WebSocket Server aktif di Tools → WebSocket Server Settings.'));
        }
      }, 5000);

      ws.onerror = () => {
        clearTimeout(timeout);
        done(false, new Error('Gagal terhubung ke OBS WebSocket (pastikan port 4455 aktif di OBS).'));
      };

      ws.onclose = () => {
        clearTimeout(timeout);
        const wasConnected = this.connected;
        this.connected = false;
        this.ws = null;
        this.pending.forEach((p) => p.reject(new Error('OBS terputus')));
        this.pending.clear();
        if (wasConnected) {
          this.onStateChange?.(false);
        }
        if (!settled) {
          done(false, new Error('Koneksi OBS ditutup (cek password WebSocket OBS).'));
        }
      };

      ws.onmessage = async (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }

        // OpCode 0: Hello
        if (msg.op === 0) {
          const auth = msg.d?.authentication;
          const identifyData = { rpcVersion: 1 };
          if (auth && auth.challenge && auth.salt) {
            if (!password) {
              clearTimeout(timeout);
              this.disconnect();
              done(false, new Error('OBS WebSocket memerlukan Password. Isi password dari menu Tools → WebSocket Server Settings di OBS.'));
              return;
            }
            try {
              identifyData.authentication = await computeObsAuth(password, auth.salt, auth.challenge);
            } catch {
              clearTimeout(timeout);
              this.disconnect();
              done(false, new Error('Gagal menghitung enkripsi password (Web Crypto tidak tersedia di HTTP non-localhost).'));
              return;
            }
          }
          ws.send(JSON.stringify({ op: 1, d: identifyData }));
          return;
        }

        // OpCode 2: Identified
        if (msg.op === 2) {
          clearTimeout(timeout);
          this.connected = true;
          this.onStateChange?.(true);
          done(true, { ok: true });
          return;
        }

        // OpCode 7: RequestResponse
        if (msg.op === 7 && msg.d?.requestId) {
          const req = this.pending.get(msg.d.requestId);
          if (req) {
            this.pending.delete(msg.d.requestId);
            if (msg.d.requestStatus?.result) {
              req.resolve(msg.d.responseData || {});
            } else {
              req.reject(new Error(msg.d.requestStatus?.comment || 'OBS request error'));
            }
          }
        }
      };
    });
  }

  disconnect() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    this.connected = false;
    this.pending.clear();
  }

  call(requestType, requestData = {}) {
    if (!this.ws || !this.connected) {
      return Promise.reject(new Error('OBS belum terhubung'));
    }
    const requestId = `kg2-${this.reqCounter++}`;
    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
      this.ws.send(
        JSON.stringify({
          op: 6,
          d: { requestType, requestId, requestData }
        })
      );
      setTimeout(() => {
        if (this.pending.has(requestId)) {
          this.pending.delete(requestId);
          reject(new Error(`Timeout: ${requestType}`));
        }
      }, 4000);
    });
  }
}
