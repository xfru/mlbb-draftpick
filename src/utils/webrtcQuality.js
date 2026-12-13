/**
 * Keep frame rate stable when two matches and several monitors share the same LAN.
 * The browser may reduce resolution when bandwidth is tight instead of freezing frames.
 */
export function applyTrackContentHints(stream, { isGameplay = false } = {}) {
  if (!stream) return;
  try {
    stream.getVideoTracks().forEach((t) => {
      if ('contentHint' in t) {
        t.contentHint = isGameplay ? 'motion' : 'detail';
      }
    });
    stream.getAudioTracks().forEach((t) => {
      if ('contentHint' in t) {
        t.contentHint = isGameplay ? 'music' : 'speech';
      }
    });
  } catch {}
}

export async function applyBroadcastSenderQuality(pc, { isGameplay = false } = {}) {
  if (!pc || typeof pc.getSenders !== 'function') return;
  const videoMaxBitrate = isGameplay ? 4_000_000 : 2_500_000;
  const audioMaxBitrate = 128_000;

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
