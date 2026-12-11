/**
 * Zero-API-Key YouTube Live Chat Poller (Server-Side Only — 0% CPU impact on OBS!)
 * Extracts INNERTUBE_API_KEY + initial live chat continuation from any YouTube Live URL/ID
 * and polls youtubei/v1/live_chat/get_live_chat cleanly with automatic rate limiting.
 */

export function extractYouTubeVideoId(input = '') {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const m = raw.match(re);
    if (m && m[1]) return m[1];
  }
  return '';
}

function extractMessageText(runs = []) {
  if (!Array.isArray(runs)) return '';
  return runs
    .map((r) => {
      if (typeof r?.text === 'string') return r.text;
      if (r?.emoji?.shortcuts?.[0]) return r.emoji.shortcuts[0];
      if (r?.emoji?.emojiId) return r.emoji.emojiId;
      return '';
    })
    .join('')
    .trim();
}

export class YouTubeLiveChatPoller {
  constructor({ onMessages, onStatus }) {
    this.onMessages = onMessages;
    this.onStatus = onStatus;
    this.videoId = '';
    this.apiKey = '';
    this.continuation = '';
    this.running = false;
    this.timer = null;
    this.seenIds = new Set();
  }

  async start(urlOrId) {
    this.stop();
    const vid = extractYouTubeVideoId(urlOrId);
    if (!vid) {
      this.emitStatus('error', 'Link atau Video ID YouTube tidak valid.');
      return { ok: false, error: 'Link atau Video ID YouTube tidak valid.' };
    }

    this.videoId = vid;
    this.seenIds.clear();
    this.emitStatus('connecting', `Menghubungkan ke YouTube Live (${vid})...`);

    try {
      const watchRes = await fetch(`https://www.youtube.com/live_chat?is_popout=1&v=${vid}`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8'
        }
      });
      if (!watchRes.ok) {
        throw new Error(`HTTP ${watchRes.status} saat membuka YouTube Live Chat.`);
      }
      const html = await watchRes.text();

      const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
      const verMatch = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
      const contMatches = [...html.matchAll(/"continuation":"([^"]+)"/g)].map((m) => m[1]);
      // Index 1 on live_chat popout is "Live chat" (all messages); fallback to index 0 ("Top chat")
      const continuation = contMatches[1] || contMatches[0] || '';

      if (!keyMatch || !continuation) {
        throw new Error(
          'Live Chat tidak ditemukan. Pastikan video sedang LIVE (atau Premiere) dan fitur Live Chat aktif.'
        );
      }

      this.apiKey = keyMatch[1];
      this.clientVersion = verMatch?.[1] || '2.20260101.00.00';
      this.continuation = continuation;
      this.running = true;
      this.emitStatus('connected', `Terhubung ke Live Chat (${vid})`);
      this.scheduleNext(300);
      return { ok: true, videoId: vid };
    } catch (err) {
      const msg = err?.message || 'Gagal menghubungkan ke YouTube Live Chat.';
      this.emitStatus('error', msg);
      return { ok: false, error: msg };
    }
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.continuation = '';
    this.emitStatus('idle', 'Belum terhubung');
  }

  emitStatus(status, message) {
    this.onStatus?.({
      status,
      message,
      videoId: this.videoId
    });
  }

  scheduleNext(ms = 2500) {
    if (!this.running) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.pollOnce(), Math.max(1800, Math.min(8000, ms)));
  }

  async pollOnce() {
    if (!this.running || !this.apiKey || !this.continuation) return;

    try {
      const res = await fetch(
        `https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=${encodeURIComponent(this.apiKey)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: 'WEB',
                clientVersion: this.clientVersion || '2.20260101.00.00'
              }
            },
            continuation: this.continuation
          })
        }
      );

      if (!res.ok) {
        throw new Error(`YouTube Chat HTTP ${res.status}`);
      }

      const data = await res.json();
      const lc = data?.continuationContents?.liveChatContinuation;
      if (!lc) {
        this.scheduleNext(3500);
        return;
      }

      // Extract next continuation token + recommended timeout
      let nextDelay = 2500;
      const conts = lc.continuations || [];
      for (const c of conts) {
        const inv = c.invalidationContinuationData || c.timedContinuationData;
        if (inv?.continuation) {
          this.continuation = inv.continuation;
          if (inv.timeoutMs) nextDelay = Math.max(2000, Math.min(6000, Number(inv.timeoutMs)));
          break;
        }
      }

      // Extract chat messages
      const actions = lc.actions || [];
      const fresh = [];
      for (const act of actions) {
        const renderer = act?.addChatItemAction?.item?.liveChatTextMessageRenderer;
        if (!renderer || !renderer.id) continue;
        if (this.seenIds.has(renderer.id)) continue;
        this.seenIds.add(renderer.id);
        if (this.seenIds.size > 800) {
          const first = this.seenIds.values().next().value;
          this.seenIds.delete(first);
        }

        const text = extractMessageText(renderer.message?.runs);
        if (!text) continue;

        const author = renderer.authorName?.simpleText || 'Viewer';
        const authorId = renderer.authorExternalChannelId || author.toLowerCase();
        const avatar =
          renderer.authorPhoto?.thumbnails?.[renderer.authorPhoto.thumbnails.length - 1]?.url || '';

        fresh.push({
          id: renderer.id,
          author,
          authorId,
          avatar,
          text,
          timestamp: Date.now()
        });
      }

      if (fresh.length > 0) {
        this.onMessages?.(fresh);
      }

      this.scheduleNext(nextDelay);
    } catch (err) {
      if (!this.running) return;
      this.emitStatus('error', `Koneksi chat terganggu: ${err?.message || 'retry...'}`);
      this.scheduleNext(5000);
    }
  }
}
