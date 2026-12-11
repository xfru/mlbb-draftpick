import { getRtcConfigSync } from './rtcConfig.js';

/**
 * Shared Per-Slot WebRTC Receiver Pool (1 RTCPeerConnection per slot per browser tab).
 * Prevents Preview + Program monitors in /admin from colliding over the same socket.id!
 */
const slotEntries = new Map(); // slot -> entry
let attachedSocket = null;
let globalListenersAttached = false;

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
  entry.remoteDescReady = false;
  entry.pendingIce = [];
  if (entry.pc) {
    try {
      entry.pc.close();
    } catch {}
    entry.pc = null;
  }
  if (clearStream && entry.stream) {
    entry.stream = null;
    notifySubscribers(entry);
  }
}

function requestWatch(entry) {
  if (!attachedSocket || !attachedSocket.connected || entry.subscribers.size === 0) return;
  attachedSocket.emit('cam:watch', { slot: entry.slot });
  if (entry.watchdogTimer) clearTimeout(entry.watchdogTimer);
  entry.watchdogTimer = setTimeout(() => {
    entry.watchdogTimer = null;
    if (entry.subscribers.size > 0 && !entry.stream && attachedSocket?.connected) {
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

function handleSenderAvailable({ slot }) {
  const entry = slotEntries.get(slot);
  if (!entry || entry.subscribers.size === 0) return;
  cleanupPeer(entry, true);
  requestWatch(entry);
}

async function handleOffer({ from, slot, sdp }) {
  const entry = slotEntries.get(slot);
  if (!entry || entry.subscribers.size === 0 || !from || !sdp) return;

  cleanupPeer(entry, false);
  const pc = new RTCPeerConnection(getRtcConfigSync());
  entry.pc = pc;

  const mediaStream = new MediaStream();

  pc.ontrack = (ev) => {
    const incomingStream = ev.streams?.[0];
    if (incomingStream) {
      incomingStream.getTracks().forEach((t) => {
        if (!mediaStream.getTracks().some((existing) => existing.id === t.id)) {
          mediaStream.addTrack(t);
        }
      });
    } else if (ev.track) {
      if (!mediaStream.getTracks().some((existing) => existing.id === ev.track.id)) {
        mediaStream.addTrack(ev.track);
      }
    }
    if (entry.watchdogTimer) {
      clearTimeout(entry.watchdogTimer);
      entry.watchdogTimer = null;
    }
    entry.stream = mediaStream;
    notifySubscribers(entry);
  };

  pc.onicecandidate = (ev) => {
    if (ev.candidate && attachedSocket) {
      attachedSocket.emit('cam:ice', { to: from, slot, candidate: ev.candidate });
    }
  };

  pc.onconnectionstatechange = () => {
    if (
      pc.connectionState === 'disconnected' ||
      pc.connectionState === 'failed' ||
      pc.connectionState === 'closed'
    ) {
      if (entry.pc === pc) {
        entry.stream = null;
        notifySubscribers(entry);
        if (pc.connectionState !== 'closed') {
          scheduleReconnect(entry);
        }
      }
    }
  };

  pc.oniceconnectionstatechange = () => {
    if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'disconnected') {
      if (entry.pc === pc) {
        scheduleReconnect(entry);
      }
    }
  };

  try {
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    entry.remoteDescReady = true;
    if (entry.pendingIce.length > 0) {
      const queued = entry.pendingIce;
      entry.pendingIce = [];
      for (const cand of queued) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {}
      }
    }
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    if (attachedSocket) {
      attachedSocket.emit('cam:answer', { to: from, slot, sdp: pc.localDescription });
    }
  } catch (err) {
    console.warn('WebRTC pool answer error:', err);
    scheduleReconnect(entry);
  }
}

async function handleIce({ slot, candidate }) {
  const entry = slotEntries.get(slot);
  if (!entry || !candidate) return;
  if (!entry.pc || !entry.remoteDescReady) {
    entry.pendingIce.push(candidate);
    return;
  }
  try {
    await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
  } catch {}
}

function handleReconnect() {
  slotEntries.forEach((entry) => {
    if (entry.subscribers.size > 0 && !entry.stream) {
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
      stream: null,
      remoteDescReady: false,
      pendingIce: [],
      retryTimer: null,
      watchdogTimer: null,
      subscribers: new Set()
    };
    slotEntries.set(slot, entry);
  }

  entry.subscribers.add(onStream);

  if (entry.stream) {
    // Instantly deliver existing live MediaStream to new monitor (e.g. Preview + Program!)
    onStream(entry.stream);
  } else if (!entry.pc) {
    requestWatch(entry);
  }

  return () => {
    entry.subscribers.delete(onStream);
    if (entry.subscribers.size === 0) {
      cleanupPeer(entry, true);
      slotEntries.delete(slot);
    }
  };
}
