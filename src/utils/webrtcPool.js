import { getRtcConfigSync } from './rtcConfig.js';

/**
 * Shared Per-Slot WebRTC Receiver Pool (1 RTCPeerConnection per slot per browser tab).
 * - Prevents Preview + Program + Intercom monitors from colliding over the same socket.id
 * - Guards against stale offers/closed peers overwriting newer connections
 * - Waits/re-notifies when the video track arrives so OBS/Chrome never freezes on audio-first track
 */
const slotEntries = new Map(); // slot -> entry
const localStreams = new Map(); // slot -> MediaStream published by THIS tab (for Monitor OBS self-view!)
let attachedSocket = null;
let globalListenersAttached = false;

export function setLocalPublishedStream(slot, stream) {
  if (!slot) return;
  if (stream) {
    localStreams.set(slot, stream);
  } else {
    localStreams.delete(slot);
  }
  const entry = slotEntries.get(slot);
  if (entry) {
    if (stream) {
      cleanupPeer(entry, false);
      entry.stream = stream;
      notifySubscribers(entry);
    } else {
      entry.stream = null;
      notifySubscribers(entry);
    }
  }
}

function detachSocketListeners() {
  if (!attachedSocket || !globalListenersAttached) return;
  attachedSocket.off('cam:sender-available', handleSenderAvailable);
  attachedSocket.off('cam:offer', handleOffer);
  attachedSocket.off('cam:ice', handleIce);
  attachedSocket.off('connect', handleReconnect);
  globalListenersAttached = false;
}

function attachSocketListeners(socket) {
  if (!socket) return;
  if (attachedSocket === socket && globalListenersAttached) return;
  if (attachedSocket && attachedSocket !== socket) {
    slotEntries.forEach((entry) => cleanupPeer(entry, true));
  }
  detachSocketListeners();
  attachedSocket = socket;
  socket.on('cam:sender-available', handleSenderAvailable);
  socket.on('cam:offer', handleOffer);
  socket.on('cam:ice', handleIce);
  socket.on('connect', handleReconnect);
  globalListenersAttached = true;
}

function notifySubscribers(entry) {
  entry.subscribers.forEach((cb) => {
    try {
      cb(entry.stream);
    } catch {}
  });
}

function cleanupPeer(entry, clearStream = true) {
  if (entry.retryTimer) {
    clearTimeout(entry.retryTimer);
    entry.retryTimer = null;
  }
  if (entry.watchdogTimer) {
    clearTimeout(entry.watchdogTimer);
    entry.watchdogTimer = null;
  }
  if (entry.idleCloseTimer) {
    clearTimeout(entry.idleCloseTimer);
    entry.idleCloseTimer = null;
  }
  if (entry.disconnectTimer) {
    clearTimeout(entry.disconnectTimer);
    entry.disconnectTimer = null;
  }
  if (entry.healthTimer) {
    clearInterval(entry.healthTimer);
    entry.healthTimer = null;
  }
  entry.lastFramesDecoded = -1;
  entry.stalledChecks = 0;
  entry.remoteDescReady = false;
  entry.pendingIce = [];
  entry.senderId = null;
  const oldPc = entry.pc;
  entry.pc = null;
  if (oldPc) {
    try {
      oldPc.onconnectionstatechange = null;
      oldPc.oniceconnectionstatechange = null;
      oldPc.ontrack = null;
      oldPc.onicecandidate = null;
      oldPc.close();
    } catch {}
  }
  if (clearStream && entry.stream) {
    entry.stream = null;
    notifySubscribers(entry);
  }
}

function hasLiveVideo(stream) {
  return Boolean(
    stream &&
      stream.getVideoTracks().some((t) => t.readyState === 'live')
  );
}

function requestWatch(entry) {
  if (!attachedSocket || entry.subscribers.size === 0) return;
  if (!attachedSocket.connected) {
    if (!entry.retryTimer) {
      entry.retryTimer = setTimeout(() => {
        entry.retryTimer = null;
        if (entry.subscribers.size > 0 && attachedSocket?.connected) {
          requestWatch(entry);
        }
      }, 700);
    }
    return;
  }
  attachedSocket.emit('cam:watch', { slot: entry.slot });
  if (entry.watchdogTimer) clearTimeout(entry.watchdogTimer);
  entry.watchdogTimer = setTimeout(() => {
    entry.watchdogTimer = null;
    // Retry watch ONLY if we still don't have a live video track
    if (entry.subscribers.size > 0 && !hasLiveVideo(entry.stream) && attachedSocket?.connected) {
      requestWatch(entry);
    }
  }, 2600);
}

function scheduleReconnect(entry) {
  if (entry.retryTimer || entry.subscribers.size === 0) return;
  entry.retryTimer = setTimeout(() => {
    entry.retryTimer = null;
    if (entry.subscribers.size > 0 && attachedSocket?.connected) {
      requestWatch(entry);
    }
  }, 1500);
}

function handleSenderAvailable({ slot, senderId } = {}) {
  const entry = slotEntries.get(slot);
  if (!entry || entry.subscribers.size === 0) return;
  // Never tear down an already healthy, live video stream from the exact same sender!
  if (
    senderId &&
    entry.senderId === senderId &&
    entry.pc?.connectionState === 'connected' &&
    hasLiveVideo(entry.stream)
  ) {
    return;
  }
  cleanupPeer(entry, true);
  requestWatch(entry);
}

async function handleOffer({ from, slot, sdp }) {
  const entry = slotEntries.get(slot);
  if (!entry || entry.subscribers.size === 0 || !from || !sdp) return;

  // ICE can arrive before the offer on a newly opened match. Keep only the
  // candidates from this sender while replacing a previous peer connection.
  const earlyIce = entry.pendingIce.filter((item) => item.from === from);
  cleanupPeer(entry, false);
  entry.pendingIce = earlyIce;
  const pc = new RTCPeerConnection(getRtcConfigSync());
  entry.pc = pc;
  entry.senderId = from;

  let boundStream = null;

  pc.ontrack = (ev) => {
    if (entry.pc !== pc) return;
    // Balanced low-latency jitter buffer (~80ms) for smooth 30/60fps playback over Wi-Fi/LAN!
    // Setting 0ms causes severe frame-drops & choppy stuttering on Wi-Fi networks.
    try {
      if (ev.receiver) {
        if ('playoutDelayHint' in ev.receiver) ev.receiver.playoutDelayHint = 0.08;
        if ('jitterBufferTarget' in ev.receiver) ev.receiver.jitterBufferTarget = 80;
      }
    } catch {}
    if (ev.streams && ev.streams[0]) {
      boundStream = ev.streams[0];
    } else {
      if (!boundStream) boundStream = new MediaStream();
      if (ev.track && !boundStream.getTracks().some((t) => t.id === ev.track.id)) {
        boundStream.addTrack(ev.track);
      }
    }

    if (boundStream.getVideoTracks().length > 0 && entry.watchdogTimer) {
      clearTimeout(entry.watchdogTimer);
      entry.watchdogTimer = null;
    }

    entry.stream = boundStream;
    notifySubscribers(entry);
  };

  pc.onicecandidate = (ev) => {
    if (entry.pc !== pc) return;
    if (ev.candidate && attachedSocket) {
      attachedSocket.emit('cam:ice', { to: from, slot, candidate: ev.candidate });
    }
  };

  pc.onconnectionstatechange = () => {
    if (entry.pc !== pc) return;
    if (pc.connectionState === 'connected') {
      if (entry.disconnectTimer) {
        clearTimeout(entry.disconnectTimer);
        entry.disconnectTimer = null;
      }
      entry.stalledChecks = 0;
      if (entry.stream) {
        notifySubscribers(entry);
      }
      // Start lightweight video stall watchdog (auto-recovers if stream freezes/goes black while connected)
      if (!entry.healthTimer) {
        entry.healthTimer = setInterval(async () => {
          if (entry.pc !== pc || entry.subscribers.size === 0) return;
          const vTrack = entry.stream?.getVideoTracks?.()[0];
          if (!vTrack || vTrack.readyState === 'ended') {
            cleanupPeer(entry, false);
            requestWatch(entry);
            return;
          }
          try {
            const stats = await pc.getStats();
            let frames = null;
            stats.forEach((rep) => {
              if (rep.type === 'inbound-rtp' && rep.kind === 'video') {
                frames = Number(rep.framesDecoded ?? rep.bytesReceived ?? 0);
              }
            });
            if (frames !== null) {
              if (entry.lastFramesDecoded >= 0 && frames <= entry.lastFramesDecoded) {
                entry.stalledChecks += 1;
                if (entry.stalledChecks >= 2) {
                  cleanupPeer(entry, false);
                  requestWatch(entry);
                }
              } else {
                entry.lastFramesDecoded = frames;
                entry.stalledChecks = 0;
              }
            }
          } catch {}
        }, 4000);
      }
      return;
    }

    if (pc.connectionState === 'disconnected') {
      // Grace period (3s): transient Wi-Fi blips recover without blanking the camera!
      if (!entry.disconnectTimer) {
        entry.disconnectTimer = setTimeout(() => {
          entry.disconnectTimer = null;
          if (entry.pc === pc && pc.connectionState !== 'connected' && entry.subscribers.size > 0) {
            cleanupPeer(entry, false);
            requestWatch(entry);
          }
        }, 3000);
      }
      return;
    }

    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
      if (entry.disconnectTimer) {
        clearTimeout(entry.disconnectTimer);
        entry.disconnectTimer = null;
      }
      if (pc.connectionState === 'failed') {
        cleanupPeer(entry, false);
        scheduleReconnect(entry);
      } else {
        entry.stream = null;
        notifySubscribers(entry);
      }
    }
  };

  pc.oniceconnectionstatechange = () => {
    if (entry.pc !== pc) return;
    if (pc.iceConnectionState === 'failed') {
      cleanupPeer(entry, false);
      scheduleReconnect(entry);
    }
  };

  try {
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    if (entry.pc !== pc) return;
    entry.remoteDescReady = true;
    if (entry.pendingIce.length > 0) {
      const queued = entry.pendingIce;
      entry.pendingIce = [];
      for (const { candidate: cand } of queued) {
        if (entry.pc !== pc) return;
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {}
      }
    }
    const answer = await pc.createAnswer();
    if (entry.pc !== pc) return;
    await pc.setLocalDescription(answer);
    if (entry.pc !== pc) return;
    if (attachedSocket) {
      attachedSocket.emit('cam:answer', { to: from, slot, sdp: pc.localDescription });
    }
  } catch (err) {
    if (entry.pc === pc) {
      console.warn('WebRTC pool answer error:', err);
      scheduleReconnect(entry);
    }
  }
}

async function handleIce({ from, slot, candidate }) {
  const entry = slotEntries.get(slot);
  if (!entry || !candidate) return;
  if (entry.senderId && from && entry.senderId !== from) return;
  if (!entry.pc || !entry.remoteDescReady) {
    entry.pendingIce.push({ from, candidate });
    return;
  }
  try {
    await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
  } catch {}
}

function handleReconnect() {
  slotEntries.forEach((entry) => {
    if (entry.subscribers.size > 0 && !hasLiveVideo(entry.stream)) {
      cleanupPeer(entry, true);
      requestWatch(entry);
    }
  });
}

export function subscribeCameraStream(socket, slot, onStream) {
  if (!socket || !slot) return () => {};
  attachSocketListeners(socket);

  let entry = slotEntries.get(slot);
  if (!entry) {
    entry = {
      slot,
      pc: null,
      senderId: null,
      stream: null,
      remoteDescReady: false,
      pendingIce: [],
      retryTimer: null,
      watchdogTimer: null,
      idleCloseTimer: null,
      disconnectTimer: null,
      healthTimer: null,
      lastFramesDecoded: -1,
      stalledChecks: 0,
      subscribers: new Set()
    };
    slotEntries.set(slot, entry);
  }

  // Cancel any pending idle close when switching scenes quickly!
  if (entry.idleCloseTimer) {
    clearTimeout(entry.idleCloseTimer);
    entry.idleCloseTimer = null;
  }

  entry.subscribers.add(onStream);

  // If THIS tab is the active sender for this slot, immediately return the local camera stream!
  if (localStreams.has(slot)) {
    entry.stream = localStreams.get(slot);
    onStream(entry.stream);
  } else if (hasLiveVideo(entry.stream) && entry.pc && entry.pc.connectionState !== 'closed' && entry.pc.connectionState !== 'failed') {
    onStream(entry.stream);
  } else {
    // Never hand out a dead/ended MediaStream — cleanly re-request watch!
    if (entry.stream && !hasLiveVideo(entry.stream)) {
      entry.stream = null;
    }
    const pcState = entry.pc?.connectionState;
    if (!entry.pc || pcState === 'failed' || pcState === 'closed' || pcState === 'disconnected') {
      cleanupPeer(entry, false);
      requestWatch(entry);
    } else if (entry.stream) {
      onStream(entry.stream);
    }
  }

  return () => {
    entry.subscribers.delete(onStream);
    if (entry.subscribers.size === 0) {
      if (localStreams.has(slot)) {
        slotEntries.delete(slot);
        return;
      }
      // Keep WebRTC warm for 15s on scene switch so returning to a camera scene is 0ms instant!
      // (Video element is already unmounted/detached, so ZERO audio leaks while off-screen.)
      entry.idleCloseTimer = setTimeout(() => {
        entry.idleCloseTimer = null;
        if (entry.subscribers.size === 0) {
          cleanupPeer(entry, true);
          slotEntries.delete(slot);
        }
      }, 15000);
    }
  };
}
