import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getAdminToken } from '../utils/adminAuth.js';

const DraftContext = createContext(null);

export function DraftProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [state, setState] = useState(null);
  const [heroes, setHeroes] = useState([]);
  const [savedTeams, setSavedTeams] = useState([]);
  const [tournament, setTournament] = useState(null);
  const [tournamentsList, setTournamentsList] = useState([]);
  const [activeTournamentId, setActiveTournamentId] = useState(null);
  const [publicTournamentsList, setPublicTournamentsList] = useState([]);
  const [liveSessions, setLiveSessions] = useState([]);
  const [broadcastProfileStatus, setBroadcastProfileStatus] = useState(null);
  const [overlayTarget, setOverlayTarget] = useState(null);
  const [overlayRevision, setOverlayRevision] = useState(0);
  const [landingConfig, setLandingConfig] = useState(null);
  const [customKeys, setCustomKeys] = useState([]);
  const [macros, setMacros] = useState([]);
  const [soundboard, setSoundboard] = useState([]);
  const [clockOffset, setClockOffset] = useState(0);
  const [camStatus, setCamStatus] = useState({ blue: false, red: false });
  const [ytChatFeed, setYtChatFeed] = useState([]);
  const [ytStatus, setYtStatus] = useState({ status: 'idle', message: 'Belum terhubung', videoId: '' });
  const socketRef = useRef(null);
  const lastFollowTargetRef = useRef(undefined);
  const selectedTournamentRef = useRef(new URLSearchParams(window.location.search).get('tournamentId') || null);
  const isCamPage = /^\/cam\/[^/]+$/.test(window.location.pathname);
  const followMainOverlay =
    (window.location.pathname === '/overlay' ||
      window.location.pathname === '/admin' ||
      window.location.pathname === '/draft-only' ||
      isCamPage) &&
    !new URLSearchParams(window.location.search).has('tournamentId') &&
    !new URLSearchParams(window.location.search).has('matchId');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tournamentId = params.get('tournamentId');
    const matchId = params.get('matchId');
    const s = io({
      transports: ['websocket', 'polling'],
      query: followMainOverlay ? { followOverlay: '1' } : tournamentId ? { tournamentId, ...(matchId ? { matchId } : {}) } : {},
      auth: (cb) => cb({ token: getAdminToken() })
    });
    socketRef.current = s;
    setSocket(s);

    s.on('connect', () => {
      setConnected(true);
      const token = getAdminToken();
      if (token) {
        s.emit('auth:authenticate', { token });
      }
    });
    s.on('disconnect', () => setConnected(false));

    s.on('state:update', (nextState) => {
      if (nextState?.serverTime) {
        setClockOffset(nextState.serverTime - Date.now());
      }
      setState(nextState);
    });

    s.on('heroes:update', (list) => {
      setHeroes(Array.isArray(list) ? list : []);
    });

    s.on('teams:update', (list) => {
      setSavedTeams(Array.isArray(list) ? list : []);
    });

    s.on('tournament:update', (data) => {
      if (data && (!selectedTournamentRef.current || data.id === selectedTournamentRef.current)) setTournament(data);
    });

    s.on('tournaments:list', (payload) => {
      if (payload && Array.isArray(payload.list)) {
        setTournamentsList(payload.list);
        if (selectedTournamentRef.current && !payload.list.some((item) => item.id === selectedTournamentRef.current)) {
          selectedTournamentRef.current = null;
        }
        setActiveTournamentId(selectedTournamentRef.current || payload.activeTournamentId || null);
      }
    });

    s.on('tournaments:publicList', (list) => {
      if (Array.isArray(list)) setPublicTournamentsList(list);
    });
    s.on('live:sessions', (list) => {
      if (Array.isArray(list)) setLiveSessions(list);
    });
    s.on('overlay:target', (target) => {
      const next = target?.tournamentId && target?.matchId ? target : null;
      setOverlayTarget((prev) => prev?.tournamentId === next?.tournamentId && prev?.matchId === next?.matchId ? prev : next);
      if (followMainOverlay) {
        selectedTournamentRef.current = next?.tournamentId || null;
        const targetKey = next ? `${next.tournamentId}:${next.matchId}` : '';
        // Server migrates /admin, /draft-only, and /overlay in-place without disconnecting;
        // only /cam/:slot reconnects so the camera sender re-registers its WebRTC scope cleanly.
        if (isCamPage && lastFollowTargetRef.current !== undefined && lastFollowTargetRef.current !== targetKey) {
          setOverlayRevision((revision) => revision + 1);
        }
        lastFollowTargetRef.current = targetKey;
      }
    });
    s.on('broadcast-profile:status', (status) => {
      if (status && (!tournamentId || status.tournamentId === tournamentId)) setBroadcastProfileStatus(status);
    });

    s.on('landing:update', (cfg) => {
      if (cfg && typeof cfg === 'object') setLandingConfig(cfg);
    });

    s.on('customKeys:update', (list) => {
      if (Array.isArray(list)) setCustomKeys(list);
    });

    s.on('macros:update', (list) => {
      if (Array.isArray(list)) setMacros(list);
    });

    s.on('soundboard:update', (list) => {
      if (Array.isArray(list)) setSoundboard(list);
    });

    s.on('cam:status', (status) => {
      if (status) setCamStatus(status);
    });

    s.on('yt:chatFeed', (feed) => {
      if (Array.isArray(feed)) setYtChatFeed(feed);
    });

    s.on('yt:status', (st) => {
      if (st && typeof st === 'object') setYtStatus(st);
    });

    // Initial HTTP fallback fetch for fast load
    fetch('/api/heroes')
      .then((r) => r.json())
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setHeroes(list);
      })
      .catch(() => {});

    fetch('/api/landing')
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg && typeof cfg === 'object') setLandingConfig(cfg);
      })
      .catch(() => {});

    return () => {
      s.disconnect();
    };
  }, [followMainOverlay, overlayRevision]);

  const heroMap = useMemo(() => {
    const map = new Map();
    for (const h of heroes) {
      map.set(h.id, h);
    }
    return map;
  }, [heroes]);

  const emit = (event, payload, ack) => {
    if (!socket) return;
    if (typeof ack === 'function') {
      socket.emit(event, payload, ack);
    } else {
      socket.emit(event, payload);
    }
  };

  const authenticateSocket = useCallback((token) => {
    const s = socketRef.current;
    if (!s) return Promise.resolve({ ok: false });
    return new Promise((resolve) => {
      s.emit('auth:authenticate', { token: token || getAdminToken() }, (res) => {
        resolve(res || { ok: false });
      });
    });
  }, []);

  const logoutSocket = useCallback(() => {
    const s = socketRef.current;
    if (!s) return;
    s.emit('auth:logout');
  }, []);

  const selectTournament = useCallback((id) => {
    selectedTournamentRef.current = id || null;
    setActiveTournamentId(id || null);
  }, []);

  return (
    <DraftContext.Provider
      value={{
        socket,
        connected,
        state,
        heroes,
        heroMap,
        savedTeams,
        tournament,
        tournamentsList,
        activeTournamentId,
        publicTournamentsList,
        liveSessions,
        broadcastProfileStatus,
        overlayTarget,
        landingConfig,
        customKeys,
        macros,
        soundboard,
        clockOffset,
        camStatus,
        ytChatFeed,
        ytStatus,
        emit,
        authenticateSocket,
        logoutSocket,
        selectTournament
      }}
    >
      {children}
    </DraftContext.Provider>
  );
}

export function useDraft() {
  return useContext(DraftContext);
}

