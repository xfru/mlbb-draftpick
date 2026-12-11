/**
 * Enforces always-HD (never blurry) + ultra-low latency WebRTC sender parameters.
 * - degradationPreference: 'maintain-resolution' prevents Chrome/OBS from downscaling to blurry video
 * - High maxBitrate (3.5 Mbps for HD cameras, 6 Mbps for 1080p60 MLBB gameplay, 128 kbps for broadcast Opus audio)
 * - scaleResolutionDownBy: 1 + high networkPriority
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
  const videoMaxBitrate = isGameplay ? 6_000_000 : 3_500_000;
  const audioMaxBitrate = 128_000;

  for (const sender of pc.getSenders()) {
    if (!sender.track) continue;
    try {
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      if (sender.track.kind === 'video') {
        params.degradationPreference = 'maintain-resolution';
        params.encodings[0].maxBitrate = videoMaxBitrate;
        params.encodings[0].scaleResolutionDownBy = 1;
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
