export const DEFAULT_RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ]
};

let resolvedConfig = { ...DEFAULT_RTC_CONFIG, hasTurn: false };
let cachedPromise = null;

export function getRtcConfig() {
  if (!cachedPromise) {
    cachedPromise = fetch('/api/rtc-config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.iceServers) && data.iceServers.length > 0) {
          resolvedConfig = {
            iceServers: data.iceServers,
            hasTurn: Boolean(data.hasTurn)
          };
        }
        return resolvedConfig;
      })
      .catch(() => resolvedConfig);
  }
  return cachedPromise;
}

// Synchronous getter so RTCPeerConnection can be instantiated immediately with zero await race
export function getRtcConfigSync() {
  return resolvedConfig;
}

// Pre-warm immediately on app load
if (typeof window !== 'undefined') {
  getRtcConfig();
}
