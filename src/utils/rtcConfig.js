export const DEFAULT_RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ]
};

let cachedPromise = null;

export async function getRtcConfig() {
  if (!cachedPromise) {
    cachedPromise = fetch('/api/rtc-config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.iceServers) && data.iceServers.length > 0) {
          return {
            iceServers: data.iceServers,
            hasTurn: Boolean(data.hasTurn)
          };
        }
        return { ...DEFAULT_RTC_CONFIG, hasTurn: false };
      })
      .catch(() => ({ ...DEFAULT_RTC_CONFIG, hasTurn: false }));
  }
  return cachedPromise;
}
