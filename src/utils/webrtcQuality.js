/**
 * Broadcast-grade WebRTC Video & Audio Quality Helpers:
 * - Always uses `contentHint = 'motion'` for live cameras & gameplay so WebRTC never sacrifices FPS
 * - Lets WebRTC negotiate standard OBS-CEF-safe codecs natively (never forces H.264 on CEF)
 * - Adapts per-watcher maxBitrate cleanly when multiple monitors watch the same camera on Wi-Fi/LAN
 * - Enforces `degradationPreference = 'maintain-framerate'` so video stays fluid 30/60fps
 */
export function applyTrackContentHints(stream, { isGameplay = false } = {}) {
  if (!stream) return;
  try {
    stream.getVideoTracks().forEach((t) => {
      if ('contentHint' in t) {
        // 'motion' prioritizes smooth fluid FPS; 'detail' drops FPS to 5-10fps
        t.contentHint = 'motion';
      }
    });
    stream.getAudioTracks().forEach((t) => {
      if ('contentHint' in t) {
        t.contentHint = isGameplay ? 'music' : 'speech';
      }
    });
  } catch {}
}

export async function applyBroadcastSenderQuality(
  pc,
  { isGameplay = false, watcherCount = 1, maxFramerate = 30 } = {}
) {
  if (!pc || typeof pc.getSenders !== 'function') return;

  // Scale bitrate smoothly by watcher count so mobile Wi-Fi/CPU never saturates or stutters
  const watchers = Math.max(1, Number(watcherCount) || 1);
  const videoMaxBitrate = isGameplay
    ? watchers > 2
      ? 2_200_000
      : 3_500_000
    : watchers >= 3
      ? 950_000
      : watchers === 2
        ? 1_350_000
        : 1_800_000;
  const audioMaxBitrate = isGameplay ? 128_000 : 96_000;
  const fpsCap = Math.max(15, Math.min(60, Number(maxFramerate) || 30));

  for (const sender of pc.getSenders()) {
    if (!sender.track) continue;
    try {
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      if (sender.track.kind === 'video') {
        params.degradationPreference = 'maintain-framerate';
        params.encodings[0].maxBitrate = videoMaxBitrate;
        params.encodings[0].maxFramerate = fpsCap;
        params.encodings[0].priority = 'high';
        params.encodings[0].networkPriority = 'high';
      } else if (sender.track.kind === 'audio') {
        params.encodings[0].maxBitrate = audioMaxBitrate;
        params.encodings[0].priority = 'high';
        params.encodings[0].networkPriority = 'high';
      }
      await sender.setParameters(params);
    } catch {
      // Ignore unsupported parameter fields on older mobile browsers
    }
  }
}
